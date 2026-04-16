// 1️⃣ Meta (Facebook) Tags
export async function createMetaPixelTags(
  accessToken,
  accountId,
  containerId,
  workspaceId,
  pixelId,
  triggers
) {

  const metaBaseCode = `
  <script>
  !function(f,b,e,v,n,t,s){
  if(f.fbq)return;
  n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];
  t=b.createElement(e);
  t.async=!0;
  t.src=v;
  s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s);
  }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');

  fbq('init', '${pixelId}');
  fbq('track', 'PageView');
  </script>
  `;

  await createCustomHtmlTag(
    accessToken,
    accountId,
    containerId,
    workspaceId,
    "Meta Pixel - Base",
    metaBaseCode
  );


  const purchaseCode = `
  <script>
  fbq('track', 'Purchase', {
    value: {{DLV - Value}},
    currency: '{{DLV - Currency}}'
  });
  </script>
  `;

  await createCustomHtmlTag(
    accessToken,
    accountId,
    containerId,
    workspaceId,
    "Meta Pixel - Purchase",
    purchaseCode,
    triggers.purchase
  );
}



// 2️⃣ TikTok Tags
export async function createTikTokPixelTags(
  accessToken,
  accountId,
  containerId,
  workspaceId,
  pixelId,
  triggers
) {

  const ttBaseCode = `
  <script>
  !function (w, d, t) {
    w.TTP = w.TTP || [];
    w.TTP.push({ pixelCode: '${pixelId}' });

    var s = d.createElement('script');
    s.async = true;
    s.src = 'https://analytics.tiktok.com/i18n/pixel/events.js';

    var firstScript = d.getElementsByTagName('script')[0];
    firstScript.parentNode.insertBefore(s, firstScript);
  }(window, document, 'script');
  </script>
  `;

  await createCustomHtmlTag(
    accessToken,
    accountId,
    containerId,
    workspaceId,
    "TikTok Pixel - Base",
    ttBaseCode
  );


  const ttPurchaseCode = `
  <script>
  ttq.track('CompletePayment', {
    value: {{DLV - Value}},
    currency: '{{DLV - Currency}}'
  });
  </script>
  `;

  await createCustomHtmlTag(
    accessToken,
    accountId,
    containerId,
    workspaceId,
    "TikTok Pixel - Purchase",
    ttPurchaseCode,
    triggers.purchase
  );
}



// 3️⃣ Helper function
async function createCustomHtmlTag(
  accessToken,
  accountId,
  containerId,
  workspaceId,
  name,
  html,
  triggerId = null
) {

  const body = {
    name: name,
    type: "html",
    parameter: [
      {
        type: "template",
        key: "html",
        value: html
      }
    ]
  };

  // firingTriggerId must be array
  if (triggerId) {
    body.firingTriggerId = [triggerId];
  }


  const url = `https://tagmanager.googleapis.com/tagmanager/v2/accounts/${accountId}/containers/${containerId}/workspaces/${workspaceId}/tags`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = await res.json();
  return data;
}