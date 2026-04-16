// app/services/gtm.server.js - COMPLETE FINAL FIXED FILE WITH URL OVERRIDE
import prisma from "../db.server";
import { shopifyApi, Session } from "@shopify/shopify-api";
import { restResources } from "@shopify/shopify-api/rest/admin/2024-01";
import "@shopify/shopify-api/adapters/node";
import shopify from "../shopify.server";
import { createMetaPixelTags, createTikTokPixelTags } from "./gtm.pixel.server.js";


// ----------------------
// 1️⃣ GTM Accounts list
// ----------------------
export async function getGtmAccounts(accessToken) {
  try {
    const res = await fetch(
      "https://tagmanager.googleapis.com/tagmanager/v2/accounts",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    const data = await res.json();
    console.log("✅ GTM Accounts fetched");
    return res.ok ? data : { account: [] };
  } catch (error) {
    console.error("❌ getGtmAccounts error:", error.message);
    return { account: [] };
  }
}

// ----------------------
// 2️⃣ Containers list
// ----------------------
export async function getGtmContainers(accessToken, accountId) {
  try {
    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    const data = await res.json();
    console.log("✅ GTM Containers fetched");
    return data.container ? data : { container: data.gtmContainers || [] };
  } catch (error) {
    console.error("❌ getGtmContainers error:", error.message);
    return { container: [] };
  }
}

// ----------------------
// 3️⃣ Workspace list
// ----------------------
export async function getGtmWorkspaces(accessToken, accountId, containerId) {
  try {
    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    const data = await res.json();
    console.log("✅ GTM Workspaces fetched");
    return data;
  } catch (error) {
    console.error("❌ getGtmWorkspaces error:", error.message);
    return { workspace: [] };
  }
}

// ----------------------
// 4️⃣ Create Container
// ----------------------
export async function createGtmContainer(
  accessToken,
  accountId,
  containerName,
) {
  try {
    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: containerName, usageContext: ["web"] }),
      },
    );
    const data = await res.json();
    if (!res.ok)
      throw new Error(data.error?.message || "Container creation failed");
    console.log("✅ Container created:", containerName);
    return data;
  } catch (error) {
    console.error("❌ createGtmContainer error:", error.message);
    throw error;
  }
}

// ----------------------
// 🆕 Create Data Layer Variable
// ----------------------
async function createVariable(
  accessToken,
  accountId,
  containerId,
  workspaceId,
  name,
  key,
) {
  try {
    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/variables`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name,
          type: "v",
          parameter: [
            { type: "template", key: "name", value: key },
            { type: "integer", key: "dataLayerVersion", value: "2" },
          ],
        }),
      },
    );
    const data = await res.json();
    if (!res.ok)
      throw new Error(data.error?.message || "Variable creation failed");
    console.log(`✅ Variable created: ${name}`);
    return data;
  } catch (error) {
    console.error(`❌ createVariable error (${name}):`, error.message);
    throw error;
  }
}
// ----------------------
// 🆕 CREATE ITEMS VARIABLE
// ----------------------
async function createItemsVariable(
  accessToken,
  accountId,
  containerId,
  workspaceId,
) {
  try {
    console.log("📡 Creating ITEMS variable...");

    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/variables`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "items",
          type: "v",
          parameter: [
            { type: "template", key: "name", value: "items" },
            { type: "integer", key: "dataLayerVersion", value: "2" },
          ],
        }),
      },
    );

    const data = await res.json();
    console.log("✅ ITEMS variable created!");
    return data;
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}
// ⭐ AUTO GTM ID CORRECTION FUNCTION
async function getCorrectGtmId(accessToken, accountId, fallbackId) {
  try {
    console.log("🔍 Auto-correcting GTM ID...");
    
    // 1. Saare containers fetch karo
    const res = await fetch(`https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const data = await res.json();
    
    if (!data.container || !Array.isArray(data.container)) {
      console.warn("⚠️ No containers found");
      return fallbackId;
    }
    
    // 2. Tumhari app ki valid IDs
    const validIds = ["GTM-PGQ3ZM8R", "GTM-K2BD5WRH"]; // yahan apni dono IDs daal di
    
    for (const container of data.container) {
      if (validIds.includes(container.publicId)) {
        console.log(`✅ Auto-corrected to correct ID: ${container.publicId}`);
        return container.publicId;
      }
    }
    
    // 3. Agar koi valid na mile, pehla container le lo
    if (data.container.length > 0) {
      console.log(`⚠️ Using first available container: ${data.container[0].publicId}`);
      return data.container[0].publicId;
    }
    
    return fallbackId;
  } catch (error) {
    console.error("❌ Auto-correct error:", error.message);
    return fallbackId;
  }
}

// ----------------------
// ✅ Save GTM Container ID to Shopify Metafield
// app/services/gtm.server.js - COMPLETE FIXED VERSION
export async function saveGtmContainerId(shop, containerId, gtmPublicId) {
  try {
    // ✅ BEST PRACTICE - Shopify official method [citation:3]
    const { admin } = await shopify.unauthenticated.admin(shop);

    const shopQuery = await admin.graphql(`#graphql
      query { shop { id } }
    `);
    const shopData = await shopQuery.json();
    const shopGid = shopData.data.shop.id;

    const response = await admin.graphql(
      `#graphql
      mutation metafieldsSet($metafields: [MetafieldsSetInput!]!) {
        metafieldsSet(metafields: $metafields) {
          metafields { key value }
          userErrors { message }
        }
      }`,
      {
        variables: {
          metafields: [
            {
              namespace: "gtm_suite",
              key: "public_container_id",
              value: gtmPublicId,
              type: "single_line_text_field",
              ownerId: shopGid,
            },
          ],
        },
      },
    );

    console.log("✅✅✅ Metafield saved!");
    return response;
  } catch (error) {
    console.error("❌ Metafield failed:", error.message);
    return null;
  }
}

// ----------------------
// 5️⃣ Create Workspace + Setup Everything
// ----------------------
export async function createGtmWorkspace(
  accessToken,
  accountId,
  containerId,
  measurementId,
  shop,
   metaPixelId = null,
    tiktokPixelId = null
) {
  try {
    console.log("🚀 Starting workspace creation...");
    console.log("🔥 DEBUG - IDs in GTM Server:", { measurementId, metaPixelId, tiktokPixelId });

    console.log("🚀 Starting workspace creation...");

    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Shopify Auto Workspace" }),
      },
    );
    const data = await res.json();
    if (!res.ok || !data || !data.workspaceId)
      throw new Error("Workspace creation failed");

    const workspaceId = data.workspaceId;
    console.log("✅ Workspace created with ID:", workspaceId);

    await enableBuiltInVariables({
      accessToken,
      accountId,
      containerId,
      workspaceId,
    });

    await createVariable(
      accessToken,
      accountId,
      containerId,
      workspaceId,
      "DLV - Value",
      "ecommerce.value",
    );
    await createVariable(
      accessToken,
      accountId,
      containerId,
      workspaceId,
      "DLV - Currency",
      "ecommerce.currency",
    );
    await createVariable(
      accessToken,
      accountId,
      containerId,
      workspaceId,
      "DLV - Transaction ID",
      "ecommerce.transaction_id",
    );
    await createItemsVariable(accessToken, accountId, containerId, workspaceId);

    console.log("📡 Creating GA4 Config Tag...");
    const configTag = await createGA4ConfigTag(
      accessToken,
      accountId,
      containerId,
      workspaceId,
      measurementId,
    );

    if (!configTag || !configTag.tagId) {
      console.error("❌ Config Tag ID missing");
      throw new Error("GA4 Config Tag ID not found");
    }

    console.log("✅ GA4 Config Tag created with ID:", configTag.tagId);

    console.log("⏳ Waiting 3 seconds...");
    await new Promise((resolve) => setTimeout(resolve, 3000));
    console.log("✅ Wait complete");

    // Add to Cart Trigger
    console.log("📡 Creating Add to Cart Trigger...");
    const addToCartTrigger = await createAddToCartTrigger(
      accessToken,
      accountId,
      containerId,
      workspaceId,
    );
    if (addToCartTrigger?.triggerId) {
      console.log(
        "✅ Add to Cart Trigger created:",
        addToCartTrigger.triggerId,
      );
      console.log("📡 Creating GA4 Add to Cart Tag...");
      await createGA4Tag(
        accessToken,
        accountId,
        containerId,
        workspaceId,
        addToCartTrigger.triggerId,
        measurementId,
        "add_to_cart",
        configTag.tagId,
      );
    } else {
      console.error("❌ Add to Cart Trigger failed");
    }

    // Purchase Trigger
    console.log("📡 Creating Purchase Trigger...");
    const purchaseTrigger = await createPurchaseTrigger(
      accessToken,
      accountId,
      containerId,
      workspaceId,
    );
    if (purchaseTrigger?.triggerId) {
      console.log("✅ Purchase Trigger created:", purchaseTrigger.triggerId);
      console.log("📡 Creating GA4 Purchase Tag...");
      await createGA4Tag(
        accessToken,
        accountId,
        containerId,
        workspaceId,
        purchaseTrigger.triggerId,
        measurementId,
        "purchase",
        configTag.tagId,
      );
    } else {
      console.error("❌ Purchase Trigger failed");
    }
    if (metaPixelId) {
      console.log("🚀 Creating Meta Pixel Tags...");
      try {
        await createMetaPixelTags(accessToken, accountId, containerId, workspaceId, metaPixelId, {
          purchase: purchaseTrigger?.triggerId,
          addToCart: addToCartTrigger?.triggerId
        });
        console.log("✅ Meta Pixel Tags integrated successfully!");
      } catch (metaError) {
        console.error("⚠️ Meta Pixel Tag creation failed:", metaError.message);
      }
    }
     if (tiktokPixelId) { // Ensure tiktokPixelId is in function parameters
      console.log("🚀 Creating TikTok Pixel Tags...");
      try {
        await createTikTokPixelTags(accessToken, accountId, containerId, workspaceId, tiktokPixelId, {
          purchase: purchaseTrigger?.triggerId,
          addToCart: addToCartTrigger?.triggerId
        });
        console.log("✅ TikTok Pixel Tags integrated successfully!");
      } catch (ttError) {
        console.error("⚠️ TikTok Pixel Tag creation failed:", ttError.message);
      }
    }
      // 🔥 EXACT YAHAN DALEIN (Publish se pehle)
    if (metaPixelId && metaPixelId !== "null") {
      console.log("🚀 TRIGGERING META TAGS FOR:", metaPixelId);
      await createMetaPixelTags(accessToken, accountId, containerId, workspaceId, metaPixelId, {
        purchase: purchaseTrigger?.triggerId,
        addToCart: addToCartTrigger?.triggerId
      });
    }

    if (tiktokPixelId && tiktokPixelId !== "null") {
      console.log("🚀 TRIGGERING TIKTOK TAGS FOR:", tiktokPixelId);
      await createTikTokPixelTags(accessToken, accountId, containerId, workspaceId, tiktokPixelId, {
        purchase: purchaseTrigger?.triggerId,
        addToCart: addToCartTrigger?.triggerId
      });
    }

    console.log("📡 Publishing workspace...");
    await publishWorkspace(accessToken, accountId, containerId, workspaceId);

    console.log("📡 Publishing workspace...");
    await publishWorkspace(accessToken, accountId, containerId, workspaceId);

    // Fetch container public ID
    console.log("📡 Fetching container public ID...");
    let gtmPublicId = null;

    try {
      const containersRes = await fetch(
        `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      const containersData = await containersRes.json();

      if (containersData.container && Array.isArray(containersData.container)) {
        const container = containersData.container.find(
          (c) => String(c.containerId) === String(containerId),
        );
        gtmPublicId = container?.publicId;
      }
    } catch (listError) {
      console.warn("⚠️ Container list fetch failed:", listError.message);
    }

    if (!gtmPublicId) {
      try {
        const directRes = await fetch(
          `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        const directData = await directRes.json();
        gtmPublicId = directData.publicId;
      } catch (directError) {
        console.warn("⚠️ Direct fetch failed:", directError.message);
      }
    }

    if (!gtmPublicId) {
      gtmPublicId = `GTM-${containerId}`;
      console.warn("⚠️ Using fallback GTM ID:", gtmPublicId);
    }

    console.log("✅✅ FINAL GTM Public ID:", gtmPublicId);
    // ⭐⭐⭐ CONTAINER CREATION LOG SAVE KARO ⭐⭐⭐
try {
  await prisma.containerCreationLog.create({
    data: {
      shop: shop,
      containerId: containerId,
      accountId: accountId,
      name: `Shopify Auto GTM ${new Date().toISOString()}`,
      measurementId: measurementId,
      status: "created",
    },
  });
  console.log("✅ Container creation log saved!");
} catch (logError) {
  console.warn("⚠️ Log save failed:", logError.message);
}

    if (gtmPublicId) {
      await saveGtmContainerId(shop, containerId, gtmPublicId);
    }

    console.log("✅ Workspace setup complete!");

    return {
      workspaceId,
      workspaceName: data.name,
      workspacePath: data.path,
      containerId,
      gtmId: gtmPublicId,
    };
    
  } catch (error) {
    console.error("❌ createGtmWorkspace fatal error:", error.message);
    throw error;
  }


  
}

// ----------------------
// 6️⃣ Supported Variables
// ----------------------
const supportedTypes = [
  "PAGE_URL",
  "PAGE_HOSTNAME",
  "PAGE_PATH",
  "REFERRER",
  "EVENT",
  "CLICK_ELEMENT",
  "CLICK_CLASSES",
  "CLICK_ID",
  "CLICK_TARGET",
  "CLICK_URL",
  "CLICK_TEXT",
  "FORM_ELEMENT",
  "FORM_CLASSES",
  "FORM_ID",
  "FORM_TARGET",
  "FORM_URL",
  "FORM_TEXT",
  "RANDOM_NUMBER",
];

// ----------------------
// 7️⃣ Enable Built-in Variables
// ----------------------
export async function enableBuiltInVariables({
  accessToken,
  accountId,
  containerId,
  workspaceId,
}) {
  console.log("🚀 Enabling built-in variables...");
  for (const type of supportedTypes) {
    try {
      const res = await fetch(
        `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/built_in_variables?type=${type}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      const data = await res.json();
      if (!res.ok)
        console.error(
          `❌ Built-in Variable Error: ${type}`,
          data.error?.message,
        );
      else console.log(`✅ Built-in enabled: ${type}`);
    } catch (err) {
      console.error(`❌ Error on ${type}`);
    }
  }
}

// ----------------------
// 8️⃣ Add to Cart Trigger - FIXED: Correct customEventFilter format
// ----------------------
export async function createAddToCartTrigger(
  accessToken,
  accountId,
  containerId,
  workspaceId,
) {
  try {
    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/triggers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Shopify Add to Cart",
          type: "customEvent",
          customEventFilter: [
            {
              type: "equals",
              parameter: [
                { type: "template", key: "arg0", value: "{{_event}}" },
                { type: "template", key: "arg1", value: "add_to_cart" },
              ],
            },
          ],
        }),
      },
    );
    const data = await res.json();
    if (!res.ok) {
      console.error("❌ Add to Cart Trigger Error:", data.error?.message);
      return null;
    }
    console.log("✅ Add to Cart Trigger created:", data.triggerId);
    return data;
  } catch (error) {
    console.error("❌ createAddToCartTrigger exception:", error.message);
    return null;
  }
}

// ----------------------
// 9️⃣ Purchase Trigger - FIXED: Correct customEventFilter format
// ----------------------
export async function createPurchaseTrigger(
  accessToken,
  accountId,
  containerId,
  workspaceId,
) {
  try {
    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/triggers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Shopify Purchase Event",
          type: "customEvent",
          customEventFilter: [
            {
              type: "equals",
              parameter: [
                { type: "template", key: "arg0", value: "{{_event}}" },
                { type: "template", key: "arg1", value: "purchase" },
              ],
            },
          ],
        }),
      },
    );
    const data = await res.json();
    if (!res.ok) {
      console.error("❌ Purchase Trigger Error:", data.error?.message);
      return null;
    }
    console.log("✅ Purchase Trigger created:", data.triggerId);
    return data;
  } catch (error) {
    console.error("❌ createPurchaseTrigger exception:", error.message);
    return null;
  }
}

// ----------------------
// 🔟 CREATE GA4 Configuration Tag - FIXED: Type set to "googtag" with measurementId in parameter array
// ----------------------
async function createGA4ConfigTag(
  accessToken,
  accountId,
  containerId,
  workspaceId,
  measurementId,
) {
  try {
    console.log("📡 Sending Config Tag to GTM with ID:", measurementId);

    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/tags`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "GA4 Configuration",
          type: "googtag",
          parameter: [
            {
              type: "template",
              key: "tagId", // ✅ MUST BE "tagId" (not measurementId)
              value: measurementId,
            },
          ],
          // ✅ Add All Pages Trigger so it fires on the store
          firingTriggerId: ["2147479553"],
        }),
      },
    );

    const data = await res.json();
    if (!res.ok) {
      console.error(
        "❌ GTM API Error Details:",
        JSON.stringify(data.error, null, 2),
      );
      throw new Error(data.error?.message || "GA4 Config Tag creation failed");
    }

    console.log("✅ GA4 Config Tag created with ID:", data.tagId);
    return data;
  } catch (error) {
    console.error("❌ GA4 Config Tag Error:", error.message);
    throw error;
  }
}

// ----------------------
// 🔟 CREATE GA4 Event Tag - FIXED: Type changed to "ga4e" (GA4 Event) with proper structure
// ----------------------
export async function createGA4Tag(
  accessToken,
  accountId,
  containerId,
  workspaceId,
  triggerId,
  measurementId,
  eventName,
) {
  try {
    const url = `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/tags`;

    // ✅ PEHLE: requestBody banao
    const requestBody = {
      name: `GA4 - ${eventName} Event`,
      type: "gaawc",
      parameter: [
        { type: "template", key: "measurementId", value: measurementId },
        { type: "template", key: "eventName", value: eventName },
        {
          type: "list",
          key: "eventParameters",
          list: [
            {
              type: "map",
              map: [
                { type: "template", key: "name", value: "items" },
                { type: "template", key: "value", value: "{{items}}" },
              ],
            },
            {
              type: "map",
              map: [
                { type: "template", key: "name", value: "currency" },
                {
                  type: "template",
                  key: "value",
                  value: "{{DLV - Currency}}",
                },
              ],
            },
            {
              type: "map",
              map: [
                { type: "template", key: "name", value: "value" },
                { type: "template", key: "value", value: "{{DLV - Value}}" },
              ],
            },
          ],
        },
      ],
      firingTriggerId: [triggerId],
    };

    // ✅ FIR: Payload log karo (ab requestBody available hai)
    console.log("📡 Sending Payload:", JSON.stringify(requestBody, null, 2));

    // ✅ THEN: fetch call karo
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody), // ✅ body sahi se pass ho raha
    });

    const data = await res.json();

    // ✅ Response handle karo
    if (!res.ok) {
      console.error(
        `❌ Tag API Error (${eventName}):`,
        JSON.stringify(data.error, null, 2),
      );
      throw new Error(data.error?.message || "Tag creation failed");
    }

    console.log(`✅ GA4 ${eventName} Tag Created Successfully with items!`);
    console.log("📡 Response Data:", JSON.stringify(data, null, 2));

    return data;
  } catch (error) {
    console.error(`❌ createGA4Tag error (${eventName}):`, error.message);
    throw error;
  }
}

// ----------------------
// 1️⃣1️⃣ Publish Workspace - FIXED: Correct endpoint and payload for /create_version
// ----------------------
export async function publishWorkspace(
  accessToken,
  accountId,
  containerId,
  workspaceId,
) {
  try {
    console.log("📡 Publishing workspace...");

    const res = await fetch(
      `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}:create_version`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: `Version ${new Date().toISOString().split("T")[0]}`,
          notes: "Auto-published by Shopify App",
        }),
      },
    );

    const data = await res.json();

    if (!res.ok) {
      console.error("❌ Publishing failed:", data.error?.message);
      console.log("⚠️ Continuing despite publish error");
      return { workspaceId, status: "unpublished" };
    }

    console.log("✅ Workspace published successfully");
    return { ...data, workspaceId, status: "published" };
  } catch (error) {
    console.error("❌ Publishing error:", error.message);
    return { workspaceId, status: "error" };
  }
}