import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import crypto from "crypto";

export const action = async ({ request }) => {
  // ✅ STEP 1: Shopify Webhook Authenticate
  const { topic, shop, payload: data } = await authenticate.webhook(request);

  if (!shop) return new Response("No shop found", { status: 400 });

  console.log(`📡 Server Tracking: ${topic} for ${shop}`);

  try {
    // ✅ STEP 2: Database check (Sirf Premium/Enabled users ke liye)
    const enabledTracking = await db.serverTracking.findMany({
      where: { shop, enabled: true }
    });

    if (enabledTracking.length === 0) return new Response("Skipped", { status: 200 });

    // ✅ STEP 3: Event Mapping & Deduplication ID
    let eventName = '';
    let eventData = {};
    // 🔥 Wixpa style: Order ID ya Checkout ID ko 'event_id' banana deduplication ke liye zaroori hai
    const eventId = data.id ? data.id.toString() : Date.now().toString();

    switch(topic) {
      case 'ORDERS_PAID':
      case 'ORDERS_CREATE':
        eventName = 'Purchase';
        eventData = formatOrderData(data);
        break;
      case 'CARTS_UPDATE':
        eventName = 'AddToCart';
        eventData = formatCartData(data);
        break;
      case 'CHECKOUTS_CREATE':
        eventName = 'InitiateCheckout';
        eventData = formatCheckoutData(data);
        break;
      default:
        return new Response("Topic ignored", { status: 200 });
    }

    // ✅ STEP 4: Forward to Platforms
    for (const tracking of enabledTracking) {
      await sendToPlatform(tracking.platform, tracking, eventName, eventData, eventId);
    }

    return new Response("Success", { status: 200 });

  } catch (error) {
    console.error("❌ Webhook error:", error);
    return new Response("Error", { status: 500 });
  }
};

// --------------------------------------------
// Helper Functions
// --------------------------------------------

function hashData(data) {
  if (!data) return null;
  return crypto.createHash('sha256').update(data.trim().toLowerCase()).digest('hex');
}

async function sendToPlatform(platform, config, eventName, eventData, eventId) {
  if (platform === 'ga4') await sendToGA4(config, eventName, eventData, eventId);
  if (platform === 'meta') await sendToMeta(config, eventName, eventData, eventId);
  if (platform === 'tiktok') await sendToTikTok(config, eventName, eventData, eventId);
}

// 📊 GA4 Real API Call (Measurement Protocol)
async function sendToGA4(config, eventName, eventData, eventId) {
  const { measurementId, apiSecret } = config;
  if(!measurementId || !apiSecret) return;

  const url = `https://www.google-analytics.com{measurementId}&api_secret=${apiSecret}`;
  await fetch(url, {
    method: "POST",
    body: JSON.stringify({
      client_id: eventId, // Deduplication key
      events: [{ name: eventName, params: eventData }]
    })
  });
}

// 🔵 Meta CAPI (Conversions API)
async function sendToMeta(config, eventName, eventData, eventId) {
  const { pixelId, accessToken } = config;
  if(!pixelId || !accessToken) return;

  const url = `https://graph.facebook.com{pixelId}/events?access_token=${accessToken}`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      data: [{
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_id: eventId, // 🔥 Zaroori: Browser wale event se match hona chahiye
        user_data: eventData.user_data,
        custom_data: {
            value: eventData.value,
            currency: eventData.currency,
            order_id: eventId
        }
      }]
    })
  });
}

// 🎵 TikTok Events API (Actual Implementation)
async function sendToTikTok(config, eventName, eventData, eventId) {
  const { pixelId, accessToken } = config;
  if(!pixelId || !accessToken) return;

  const url = `https://business-api.tiktok.com`;
  await fetch(url, {
    method: "POST",
    headers: { 
      "Access-Token": accessToken,
      "Content-Type": "application/json" 
    },
    body: JSON.stringify({
      pixel_code: pixelId,
      event: eventName,
      event_id: eventId,
      timestamp: new Date().toISOString(),
      context: {
        ad: { callback: "" },
        user: {
          email: eventData.user_data?.em,
          phone_number: eventData.user_data?.ph
        }
      },
      properties: {
        value: eventData.value,
        currency: eventData.currency,
        order_id: eventId
      }
    })
  });
}

// Data Formatters (Mapping Shopify to Global Standards)
function formatOrderData(order) {
  return {
    value: parseFloat(order.total_price || 0),
    currency: order.currency || 'USD',
    user_data: {
      em: order.email ? hashData(order.email) : null,
      ph: order.phone ? hashData(order.phone) : null
    }
  };
}
// Add formatCartData & formatCheckoutData here...
