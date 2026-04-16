(()=>{
  const o = "WebPixel::Render";
  const r = e => shopify.extend(o, e);
  
  r(({ analytics: e, browser: i, init: s, settings: n }) => {
    console.log("✅ GTM Pixel loaded with settings:", n);
    
    const gtmId = n?.gtmId || n?.accountID || 'GTM-DEFAULT';
    
    window.dataLayer = window.dataLayer || [];
    
    // Load GTM
    (function(w,d,s,l,i){
      w[l]=w[l]||[];
      w[l].push({'gtm.start': new Date().getTime(), event:'gtm.js'});
      var f=d.getElementsByTagName(s)[0],
      j=d.createElement(s),
      dl=l!='dataLayer'?'&l='+l:'';
      j.async=true;
      j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
      f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer', gtmId);
    
    console.log("✅ GTM loaded with ID:", gtmId);
    
    // 🔥 CRITICAL: Subscribe to page_viewed event to get clean URLs
    e.subscribe("page_viewed", (event) => {
      const cleanUrl = event.context?.window?.location?.href || window.location.href;
      const cleanTitle = event.context?.document?.title || document.title;
      
      window.dataLayer.push({
        'event': 'page_viewed',
        'page_location': cleanUrl,
        'page_title': cleanTitle,
      });
      
      console.log("✅ Clean page_viewed pushed:", cleanUrl);
    });
    
    // ADD TO CART EVENT (with clean URL override)
    e.subscribe("product_added_to_cart", (event) => {
      console.log("🛒 Add to cart detected");
      const cartLine = event.data?.cartLine;
      if (!cartLine) return;
      
      const cleanUrl = event.context?.window?.location?.href || window.location.href;
      
      window.dataLayer.push({
        event: "add_to_cart",
        page_location: cleanUrl,  // Override with clean URL
        ecommerce: {
          currency: cartLine.merchandise?.price?.currencyCode || 'USD',
          value: parseFloat(cartLine.cost?.totalAmount?.amount || 0),
          items: [{
            item_id: cartLine.merchandise?.product?.id.toString(),
            item_name: cartLine.merchandise?.product?.title,
            price: parseFloat(cartLine.merchandise?.price?.amount || 0),
            quantity: cartLine.quantity
          }]
        }
      });
      console.log("✅ add_to_cart event pushed with clean URL");
    });
    
    // PURCHASE EVENT (with clean URL override)
    e.subscribe("checkout_completed", (event) => {
      console.log("💰 Purchase detected");
      const checkout = event.data?.checkout;
      if (!checkout) return;
      
      const cleanUrl = event.context?.window?.location?.href || window.location.href;
      
      window.dataLayer.push({
        event: "purchase",
        page_location: cleanUrl,  // Override with clean URL
        ecommerce: {
          transaction_id: checkout.order?.id?.toString() || checkout.id,
          value: parseFloat(checkout.totalPrice?.amount || 0),
          tax: parseFloat(checkout.totalTax?.amount || 0),
          shipping: parseFloat(checkout.shippingLine?.price?.amount || 0),
          currency: checkout.currencyCode,
          items: checkout.lineItems?.map(item => ({
            item_id: item.variant?.product?.id.toString(),
            item_name: item.title,
            price: parseFloat(item.variant?.price?.amount || 0),
            quantity: item.quantity
          })) || []
        }
      });
      console.log("✅ purchase event pushed with clean URL");
    });
    
    console.log("✅ GTM Pixel ready with URL override!");
  });
})();