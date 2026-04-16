import { json } from "@remix-run/node";
import db from "../db.server";

// ✅ AUTHENTICATION HATA DIYA TESTING KE LIYE
export const action = async ({ request }) => {
  // Hardcoded shop for testing
  const shop = "testing-blank-1.myshopify.com";
  
  const { action, platform, config } = await request.json();
  
  try {
    if (action === 'enable') {
      await db.serverTracking.upsert({
        where: { shop_platform: { shop, platform } },
        update: { ...config, enabled: true },
        create: { shop, platform, ...config, enabled: true }
      });
      return json({ success: true, message: `✅ ${platform} enabled` });
    }
    
    if (action === 'disable') {
      await db.serverTracking.update({
        where: { shop_platform: { shop, platform } },
        data: { enabled: false }
      });
      return json({ success: true, message: `🔴 ${platform} disabled` });
    }
    
    if (action === 'status') {
      const tracking = await db.serverTracking.findMany({
        where: { shop, enabled: true }
      });
      return json({ success: true, tracking: tracking.map(t => t.platform) });
    }
  } catch (error) {
    return json({ error: error.message }, { status: 500 });
  }
};

export const loader = async ({ request }) => {
  const shop = "testing-blank-1.myshopify.com";
  
  const tracking = await db.serverTracking.findMany({
    where: { shop, enabled: true }
  });
  
  return json({ tracking: tracking.map(t => t.platform) });
};