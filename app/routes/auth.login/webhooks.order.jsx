import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {
  const { topic, shop, payload } = await authenticate.webhook(request);
  
  if (topic === "orders/create") {
    console.log("✅ Order mil gaya!");
    
    // GA4 KO DIRECT DATA BHEJ (ye sandbox ko bypass karega)
    await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=G-V853LBV44L&api_secret=YOUR_SECRET`, {
      method: "POST",
      body: JSON.stringify({
        client_id: payload.id,
        events: [{
          name: 'purchase',
          params: {
            transaction_id: payload.id,
            value: payload.total_price,
            currency: payload.currency
          }
        }]
      })
    });
    
    console.log("✅ GA4 ko data bhej diya!");
  }
  
  return new Response("OK");
};