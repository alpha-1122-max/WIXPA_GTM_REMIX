import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { createGtmContainer, createGtmWorkspace } from "../services/gtm.server";

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  
  try {
    console.log("🔍 API Action called - Multi-Channel Setup");

    const body = await request.json();
    
    // ✅ STEP 1: Extract all IDs including Meta and TikTok
    const { accountId, name, measurementId, metaPixelId, tiktokPixelId } = body; 
    const gaMeasurementId = measurementId;
    const shop = session.shop;

    if (!gaMeasurementId || !gaMeasurementId.startsWith('G-')) {
      return json({ error: "Valid GA4 Measurement ID (G-XXXXXXXX) required" }, { status: 400 });
    }

    const tokenRecord = await db.googleToken.findUnique({ where: { shop } });
    if (!tokenRecord?.accessToken) {
      return json({ error: "Google account not connected" }, { status: 401 });
    }

    // 1. Create GTM Container
    const container = await createGtmContainer(
      tokenRecord.accessToken,
      accountId,
      name || `Shopify-${shop}-${Date.now()}`
    );

    // 2. Create Workspace & Tags (Passing Meta and TikTok IDs)
    // ✅ Updated to include metaPixelId and tiktokPixelId
    const workspace = await createGtmWorkspace(
      tokenRecord.accessToken,
      accountId,
      container.containerId,
      gaMeasurementId, 
      shop,
      metaPixelId,
      tiktokPixelId
    );

    // 3. Save to Database
    await db.shopifyGtm.create({
      data: {
        shop,
        accountId,
        containerId: container.containerId,
        publicId: container.publicId,
        name: container.name,
        path: workspace.path || ""
      }
    });

  
     // 4. CLEANUP OLD PIXELS (Fixed for Shopify 2025)
    try {
      console.log("🧹 Checking for old pixels...");
      
      // ✅ FIX: 'webPixels' ki jagah 'webPixelConfigs' use karein
      const checkRes = await admin.graphql(`#graphql
        query {
          webPixelConfigs(first: 10) {
            edges {
              node { id }
            }
          }
        }
      `);
      
      const checkData = await checkRes.json();
      const pixels = checkData.data?.webPixelConfigs?.edges || [];

      for (const pixel of pixels) {
        await admin.graphql(`#graphql
          mutation webPixelDelete($id: ID!) { 
            webPixelDelete(id: $id) { 
              userErrors { message } 
            } 
          }`,
          { variables: { id: pixel.node.id } }
        );
        console.log("🧹 Purana Pixel Cleaned:", pixel.node.id);
      }
    } catch (e) { 
      console.warn("⚠️ Cleanup error (Skipping):", e.message); 
    }


    // 5. CREATE FRESH WEB PIXEL
    console.log("🚀 Creating Multi-Channel Web Pixel...");
    const pixelResponse = await admin.graphql(`#graphql
      mutation webPixelCreate($webPixel: WebPixelInput!) {
        webPixelCreate(webPixel: $webPixel) {
          webPixel { id }
          userErrors { field message }
        }
      }`, 
      {
        variables: {
          webPixel: {
            settings: JSON.stringify({ 
              gtmId: container.publicId, 
              gaMeasurementId: gaMeasurementId 
            }),
           
          }
        }
      }
    );

    return json({ 
      success: true, 
      gtmId: container.publicId,
      message: "GA4, Meta & TikTok Setup Successfully!" 
    });

  } catch (error) {
    console.error("❌ Fatal Error:", error);
    return json({ error: error.message }, { status: 500 });
  }
};
