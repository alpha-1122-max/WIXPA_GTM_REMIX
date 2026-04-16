// (()=>{
//   const o = "WebPixel::Render";
//   const r = e => shopify.extend(o, e);
  
//   r(({ analytics: e, browser: i, init: s, settings: n }) => {
//     console.log("✅ GTM Pixel loaded with settings:", n);
    
//     // ============================================
//     // YEH ADD KARO - GTAG FUNCTION (ZAROORI)
//     // ============================================
//     window.dataLayer = window.dataLayer || [];
//     function gtag() { dataLayer.push(arguments); }
    
//     // GA4 Measurement ID - settings se lo
//     const gaId = n?.n?.accountID;;
//     if (gaId) {
//       gtag('js', new Date());
//       gtag('config', gaId);
//       console.log("✅ GA4 configured with ID:", gaId);
//     }
    
//     // ============================================
//     // PEHLE WALA SAARA CODE - BILKUL VESA HI
//     // ============================================
    
//     // Page Viewed Event
//     e.subscribe("page_viewed", (event) => {
//       const cleanUrl = event.context?.window?.location?.href || window.location.href;
      
//       // DataLayer push (GTM ke liye)
//       window.dataLayer.push({
//         'event': 'page_viewed',
//         'page_location': cleanUrl
//       });
      
//       // Direct GA4 event (Debug View ke liye)
//       gtag('event', 'page_view', {
//         page_location: cleanUrl
//       });
//     });
    
//     // ADD TO CART EVENT - FIXED WITH MULTIPLE NAMES
//     e.subscribe("product_added_to_cart", (event) => {
//       const cartLine = event.data?.cartLine;
//       if (!cartLine) return;
      
//       // Item prepare karo
//       const item = {
//         item_id: cartLine.merchandise?.product?.id?.toString() || 'unknown',
//         item_name: cartLine.merchandise?.product?.title || 'Unknown Product',
//         price: parseFloat(cartLine.merchandise?.price?.amount || 0),
//         quantity: cartLine.quantity || 1
//       };
      
//       const ecommerceData = {
//         currency: cartLine.merchandise?.price?.currencyCode || 'USD',
//         value: parseFloat(cartLine.cost?.totalAmount?.amount || 0),
//         items: [item]
//       };
      
//       // 👇 YEH PEHLE WALA CODE - BILKUL VESA HI
//       window.dataLayer.push({
//         event: "add_to_cart",
//         ecommerce: ecommerceData
//       });
      
//       // 👇 YEH BHI WESA HI - EXTRA EVENT NAMES
//       window.dataLayer.push({
//         event: "cart_add",
//         ecommerce: ecommerceData
//       });
      
//       window.dataLayer.push({
//         event: "Added_to_cart",
//         ecommerce: ecommerceData
//       });
      
//       // 👇 YEH NAYA HAI - DIRECT GA4 EVENT (DEBUG VIEW KE LIYE)
//       gtag('event', 'add_to_cart', ecommerceData);
      
//       console.log("✅ Add to cart event fired with gtag");
//     });
    
//     // Purchase Event
//     e.subscribe("checkout_completed", (event) => {
//       const checkout = event.data?.checkout;
//       if (!checkout) return;
      
//       const items = (checkout.lineItems || []).map(item => ({
//         item_id: item.variant?.product?.id?.toString() || 'unknown',
//         item_name: item.title || 'Unknown Product',
//         price: parseFloat(item.variant?.price?.amount || 0),
//         quantity: item.quantity || 1
//       }));
      
//       const ecommerceData = {
//         transaction_id: checkout.order?.id?.toString() || checkout.id,
//         value: parseFloat(checkout.totalPrice?.amount || 0),
//         currency: checkout.currencyCode || 'USD',
//         items: items
//       };
      
//       // DataLayer push (GTM ke liye)
//       window.dataLayer.push({
//         event: "purchase",
//         ecommerce: ecommerceData
//       });
      
//       // Direct GA4 event
//       gtag('event', 'purchase', ecommerceData);
      
//       console.log("✅ Purchase event fired");
//     });
    
//     console.log("✅ GTM Pixel ready with gtag support!");
//   });
// })();