import { json } from "@remix-run/node";
import { getSession, commitSession } from "../services/session.server";
import { getGtmAccounts } from "../services/gtm.server";
import { useLoaderData, useRevalidator } from "@remix-run/react";
import db from "../db.server";
import { 
  Button, Page, Layout, Card, Text, BlockStack, Box, 
  InlineStack, Banner, TextField, Grid, RadioButton, Checkbox,
  Badge, Modal
} from "@shopify/polaris";
import { useState, useEffect } from "react";
import { CodeIcon, ClipboardIcon } from '@shopify/polaris-icons';

/* =======================
   SERVER SIDE LOADER
======================= */
export const loader = async ({ request }) => {
  const appId = process.env.SHOPIFY_APP_ID || "your-app-id";
  try {
    const session = await getSession(request.headers.get("Cookie"));
    let shop = session.get("shop");

    if (!shop) {
      const url = new URL(request.url);
      const finalShop = url.searchParams.get("shop");
      if (finalShop) {
        session.set("shop", finalShop);
        shop = finalShop;
      }
    }

    let accessToken = session.get("googleAccessToken");
    if (!accessToken && shop) {
      const tokenRecord = await db.googleToken.findUnique({ where: { shop } });
      accessToken = tokenRecord?.accessToken;
      if (accessToken) session.set("googleAccessToken", accessToken);
    }

    const accountsData = accessToken ? await getGtmAccounts(accessToken) : null;
    const accounts = accountsData || { account: [] };
    const accountId = accounts?.account?.[0]?.accountId;

    const headers = {};
    if (accessToken && accessToken !== session.get("googleAccessToken")) {
      headers["Set-Cookie"] = await commitSession(session);
    }

    return json({ accounts, isConnected: !!accessToken, shop, accountId, appId }, { headers });
  } catch (e) {
    console.error("Loader error:", e);
    return json({ accounts: { account: [] }, isConnected: false, shop: null, appId });
  }
};

/* =======================
   MAIN DASHBOARD COMPONENT
======================= */
export default function Index() {
  const { accounts, isConnected, shop, accountId, appId } = useLoaderData();
  const revalidator = useRevalidator();

  // GA4 State
  const [measurementId, setMeasurementId] = useState("");
  
  // ✅ NEW: Meta & TikTok Pixel States
  const [showMetaConfig, setShowMetaConfig] = useState(false);
  const [showTikTokConfig, setShowTikTokConfig] = useState(false);
  const [metaPixelId, setMetaPixelId] = useState("");
  const [tiktokPixelId, setTiktokPixelId] = useState("");
  const [isPremium, setIsPremium] = useState(false); // Will be set from backend later
  
  const [apiSecretKey, setApiSecretKey] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);
  const [consentMode, setConsentMode] = useState("Flexible");

  const [viewCategory, setViewCategory] = useState(true);
  const [viewItem, setViewItem] = useState(true);
  const [search, setSearch] = useState(true);
  const [addToCart, setAddToCart] = useState(true);
  const [beginCheckout, setBeginCheckout] = useState(true);
  const [purchase, setPurchase] = useState(true);

  // UI State for Setup Guide
  const [showSetupGuide, setShowSetupGuide] = useState(true);
  const [isSliding, setIsSliding] = useState(false);

  useEffect(() => {
    const enabled = localStorage.getItem('theme_extension_enabled');
    if (enabled === 'true') {
      setShowSetupGuide(false);
    } else {
      const timer = setTimeout(() => {
        setIsSliding(true);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, []);

  const closeSetupGuide = () => {
    setIsSliding(false);
    setTimeout(() => {
      setShowSetupGuide(false);
    }, 500);
  };

  const handleEnableExtension = () => {
    localStorage.setItem('theme_extension_enabled', 'true');
    const shopHandle = shop.replace('.myshopify.com','');
    window.open(`https://admin.shopify.com/store/${shopHandle}/themes/current/editor?context=apps`, "_blank");
    closeSetupGuide();
  };

  /* =======================
     MULTI-CHANNEL CLICK HANDLERS
  ======================== */
  const handleMetaClick = () => {
    if (isPremium) {
      setShowMetaConfig(!showMetaConfig);
    } else {
      // Show upgrade prompt
      alert("This is a premium feature. Please upgrade your plan to access Meta Pixel tracking.");
    }
  };

  const handleTikTokClick = () => {
    if (isPremium) {
      setShowTikTokConfig(!showTikTokConfig);
    } else {
      // Show upgrade prompt
      alert("This is a premium feature. Please upgrade your plan to access TikTok Pixel tracking.");
    }
  };

  const handleSaveMetaPixel = () => {
    // Save to state/local storage
    console.log("Meta Pixel ID saved:", metaPixelId);
    setShowMetaConfig(false);
    // You can show a success toast/banner here
    alert("Meta Pixel configuration saved successfully!");
  };

  const handleSaveTikTokPixel = () => {
    // Save to state/local storage
    console.log("TikTok Pixel ID saved:", tiktokPixelId);
    setShowTikTokConfig(false);
    // You can show a success toast/banner here
    alert("TikTok Pixel configuration saved successfully!");
  };

  /* =======================
     GTM CONTAINER SETUP LOGIC
  ======================== */
  const handleCreateContainer = async () => {
    const finalAccountId = accountId || accounts?.account?.[0]?.accountId;
    if (!finalAccountId) {
      alert("GTM Account not found.");
      return;
    }
    
    // ✅ Validate GA4 ID (Required)
    if (!measurementId || !/^G-\w+$/.test(measurementId)) {
      alert("Please enter a valid GA4 Measurement ID.");
      return;
    }

    // ✅ Optional: Basic validation for Meta Pixel ID if provided
    if (metaPixelId && !metaPixelId.match(/^\d+$/)) {
      alert("Meta Pixel ID should contain only numbers.");
      return;
    }

    setIsCreating(true);
    try {
      console.log("🚀 Starting Multi-Channel Setup:", {
        ga: measurementId,
        meta: metaPixelId || 'Not provided',
        tiktok: tiktokPixelId || 'Not provided'
      });

      // ✅ UPDATED: Send all three IDs to backend
      const response = await fetch("/api-gtm-create-container", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          accountId: finalAccountId,
          name: `Shopify Auto GTM ${Date.now()}`,
          measurementId,
          metaPixelId: metaPixelId || null,  // Send null if empty
          tiktokPixelId: tiktokPixelId || null, // Send null if empty
          shop
        }),
      });
      
      const dataRes = await response.json();
      if (!response.ok) {
        alert(dataRes?.error || "Setup failed.");
        return;
      }
      
      alert(`✅ Multi-Channel Setup Complete!\n\n` +
            `GA4: ${measurementId}\n` +
            `Meta: ${metaPixelId || 'Not configured'}\n` +
            `TikTok: ${tiktokPixelId || 'Not configured'}`);
      
      revalidator.revalidate();
    } catch (err) {
      alert("Network error: " + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  /* =======================
     PIXEL CODE GENERATION with Shopify-style Consent
  ======================== */
  const handleGeneratePixel = () => {
    if (!measurementId) {
      alert("❌ Measurement ID required");
      return;
    }

    const code = `(function() {
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=${measurementId}';
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());

  // ✅ Shopify-style Consent Integration
  function initGA4() {
    window.gtag('config', '${measurementId}');

    function getClickIds() {
      var params = new URLSearchParams(window.location.search);
      return {
        gclid: params.get('gclid'), fbclid: params.get('fbclid'), ttclid: params.get('ttclid'),
        msclkid: params.get('msclkid'), pinclid: params.get('pinclid'), twclid: params.get('twclid'),
        sclid: params.get('sclid')
      };
    }

    if(${viewItem}) analytics.subscribe("product_viewed", (event) => { try { var c=getClickIds(); if(event?.data?.product) { var p=event.data.product; window.gtag('event','view_item',{currency:p.price?.currencyCode||'USD',value:parseFloat(p.price?.amount||0),items:[{item_id:p.id||'unknown',item_name:p.title||'Unknown',price:parseFloat(p.price?.amount||0)}],...c}); } } catch(e){console.log(e);} });
    if(${addToCart}) analytics.subscribe("product_added_to_cart", (event) => { try { var c=getClickIds(); var l=event?.data?.cartLine; var v=l?.merchandise||l?.variant||event?.data?.merchandise; if(!v) return; var q=l?.quantity||event?.data?.quantity||1; var p=v.price?.amount?parseFloat(v.price.amount):0; window.gtag('event','add_to_cart',{currency:v.price?.currencyCode||'USD',value:p*q,items:[{item_id:v.product?.id||v.id||'unknown',item_name:v.product?.title||v.title||'Unknown',price:p,quantity:q}],...c}); } catch(e){console.log(e);} });
    if(${beginCheckout}) analytics.subscribe("checkout_started", (event)=>{ try{ var c=getClickIds(); var co=event?.data?.checkout; if(!co) return; var items=(co.lineItems||[]).map(i=>({item_id:i.variant?.product?.id||'unknown',item_name:i.title||'Unknown',quantity:i.quantity||1,price:parseFloat(i.variant?.price?.amount||0)})); window.gtag('event','begin_checkout',{currency:co.currencyCode||'USD',value:parseFloat(co.totalPrice?.amount||0),items:items,...c}); }catch(e){console.log(e);} });
    if(${purchase}) analytics.subscribe("checkout_completed", (event)=>{ try{ var c=getClickIds(); var co=event?.data?.checkout; if(!co?.order)return; var o=co.order; var items=(co.lineItems||[]).map((i,idx)=>({item_id:i.variant?.id||'unknown',item_name:i.title||'Unknown',index:idx,price:parseFloat(i.finalLinePrice?.amount||i.variant?.price?.amount||0),quantity:i.quantity||1})); window.gtag('event','purchase',{value:parseFloat(co.totalPrice?.amount||0),currency:co.currencyCode||'USD',transaction_id:o.id||'unknown',items:items,...c}); }catch(e){console.log(e);} });
  }

  if(window.Shopify && window.Shopify.customerPrivacy) {
    document.addEventListener('visitorConsentCollected', function(event) {
      if(event.detail.analyticsAllowed) {
        window.gtag('consent', 'update', { 'analytics_storage': 'granted' });
        initGA4();
      } else if('${consentMode}'==='Strict') {
        window.gtag('consent','update',{'analytics_storage':'denied'});
      } else {
        initGA4();
      }
    });
  } else {
    // fallback if Shopify privacy API not available
    if('${consentMode}'==='Strict') {
      window.gtag('consent','default',{'analytics_storage':'denied'});
    } else {
      window.gtag('consent','default',{'analytics_storage':'granted'});
      initGA4();
    }
  }

  sessionStorage.setItem('custom_GA4', '${measurementId}');
})();`;

    setGeneratedCode(code);
    setCopySuccess(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedCode).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 3000);
    });
  };

  return (
    <Page title="GTM Tracking Dashboard" subtitle="Multi-Channel GA4, Meta & TikTok Setup for Shopify">
      <Layout>

        {/* ============================
            SECTION 1: SETUP GUIDE POPUP
        ============================= */}
        {showSetupGuide && (
          <Layout.Section>
            <Box
              style={{
                transform: isSliding ? 'translateY(0)' : 'translateY(-100%)',
                opacity: isSliding ? 1 : 0,
                transition: 'transform 0.5s ease-in-out, opacity 0.5s ease-in-out',
                overflow: 'hidden'
              }}
            >
              <Card padding="400">
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="center">
                    <Text variant="headingMd" as="h2">📋 Setup Guide: Enable Theme App Extension</Text>
                    <Button variant="plain" onClick={closeSetupGuide} tone="subdued">✕</Button>
                  </InlineStack>
                  <Text variant="bodyMd" as="p" tone="subdued">
                    To start tracking, you need to enable the Theme App Extension in your Shopify theme.
                  </Text>
                  <Box background="bg-surface-secondary" padding="300" borderRadius="200">
                    <BlockStack gap="200">
                      <Text variant="bodySm" as="p" fontWeight="medium">Steps to complete:</Text>
                      <Text variant="bodySm" as="p" tone="subdued">1. Click the "Enable Extension" button below</Text>
                      <Text variant="bodySm" as="p" tone="subdued">2. In the theme editor, find the app block section</Text>
                      <Text variant="bodySm" as="p" tone="subdued">3. Add the GTM tracking block to your theme</Text>
                      <Text variant="bodySm" as="p" tone="subdued">4. Save the changes</Text>
                    </BlockStack>
                  </Box>
                  <Button primary onClick={handleEnableExtension}>Enable Theme App Extension</Button>
                </BlockStack>
              </Card>
            </Box>
          </Layout.Section>
        )}

        {/* ============================
            SECTION 2: BASIC SETUP & PIXEL GENERATOR
        ============================= */}
        <Layout.Section>
          <Card padding="400">
            <BlockStack gap="400">
              <Text variant="headingLg" as="h2">Basic Setup & Pixel Generator</Text>
              <Grid>
                <Grid.Cell columnSpan={{ xs: 12, sm: 12, md: 6 }}>
                  <BlockStack gap="300">
                    <TextField
                      label="GA4 Measurement ID"
                      value={measurementId}
                      onChange={setMeasurementId}
                      placeholder="G-XXXXXXXXXX"
                      autoComplete="off"
                    />
                    <TextField
                      label="API Secret Key"
                      value={apiSecretKey}
                      onChange={setApiSecretKey}
                      placeholder="Enter API Secret"
                      autoComplete="off"
                    />
                    <InlineStack gap="200">
                      <Button primary icon={CodeIcon} onClick={handleGeneratePixel}>Generate Code</Button>
                      <Button onClick={() => window.open('https://analytics.google.com', '_blank')}>Go To Analytics</Button>
                    </InlineStack>
                  </BlockStack>
                </Grid.Cell>
                <Grid.Cell columnSpan={{ xs: 12, sm: 12, md: 6 }}>
                  <BlockStack gap="300">
                    <Text variant="headingMd" as="h3">Customer Events Preview</Text>
                    {generatedCode ? (
                      <BlockStack gap="200">
                        <Box
                          background="bg-surface-secondary"
                          padding="400"
                          borderRadius="200"
                          style={{ maxHeight: '250px', overflowY: 'auto' }}
                        >
                          <pre style={{whiteSpace:'pre-wrap',wordWrap:'break-word',fontSize:'11px',fontFamily:'monospace',margin:0,color:'#333'}}>{generatedCode}</pre>
                        </Box>
                        <Button icon={ClipboardIcon} onClick={copyToClipboard}>
                          {copySuccess ? "Copied!" : "Copy Code"}
                        </Button>
                      </BlockStack>
                    ) : (
                      <Box
                        background="bg-surface-secondary"
                        padding="400"
                        borderRadius="200"
                        style={{ minHeight: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Text tone="subdued" alignment="center">Click "Generate Code" to create pixel here.</Text>
                      </Box>
                    )}
                    <Box
                      style={{
                        borderTop: '1px solid var(--p-color-border-subdued)',
                        paddingTop: '12px'
                      }}
                    >
                      <Button
                        variant="plain"
                        onClick={() => window.open(`https://${shop}/admin/settings/customer_events`, "_blank")}
                        tone="subdued"
                      >
                        Go to Customer Events Tab →
                      </Button>
                    </Box>
                  </BlockStack>
                </Grid.Cell>
              </Grid>
            </BlockStack>
          </Card>
        </Layout.Section>

        {/* ============================
            SECTION 3: META PIXEL CARD (Compact)
        ============================= */}
        <Layout.Section>
          <Card padding="300">
            <Box
              style={{ cursor: 'pointer' }}
              onClick={handleMetaClick}
            >
              <InlineStack gap="400" blockAlign="center" align="space-between">
                <InlineStack gap="300" blockAlign="center">
                  <Box
                    background="bg-surface-secondary"
                    padding="200"
                    borderRadius="200"
                    style={{ minWidth: '44px', minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text variant="headingLg" as="span">📘</Text>
                  </Box>
                  <BlockStack gap="100">
                    <Text variant="headingSm" as="h3" fontWeight="bold">Meta Pixel</Text>
                    <Text variant="bodySm" as="p" tone="subdued">Track Facebook & Instagram conversions</Text>
                  </BlockStack>
                </InlineStack>
                <Badge tone={isPremium ? "info" : "critical"}>
                  {isPremium ? "Configure →" : "Premium"}
                </Badge>
              </InlineStack>
            </Box>
          </Card>
        </Layout.Section>

        {/* ============================
            SECTION 4: TIKTOK PIXEL CARD (Compact)
        ============================= */}
        <Layout.Section>
          <Card padding="300">
            <Box
              style={{ cursor: 'pointer' }}
              onClick={handleTikTokClick}
            >
              <InlineStack gap="400" blockAlign="center" align="space-between">
                <InlineStack gap="300" blockAlign="center">
                  <Box
                    background="bg-surface-secondary"
                    padding="200"
                    borderRadius="200"
                    style={{ minWidth: '44px', minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text variant="headingLg" as="span">🎵</Text>
                  </Box>
                  <BlockStack gap="100">
                    <Text variant="headingSm" as="h3" fontWeight="bold">TikTok Pixel</Text>
                    <Text variant="bodySm" as="p" tone="subdued">Track TikTok ads & audience insights</Text>
                  </BlockStack>
                </InlineStack>
                <Badge tone={isPremium ? "info" : "critical"}>
                  {isPremium ? "Configure →" : "Premium"}
                </Badge>
              </InlineStack>
            </Box>
          </Card>
        </Layout.Section>

        {/* ============================
            SECTION 5: EVENT TRACKING + CONSENT MODE (Two-Column)
        ============================= */}
        <Layout.Section>
          <Grid>
            <Grid.Cell columnSpan={{ xs: 12, sm: 12, md: 6 }}>
              <Card padding="400">
                <BlockStack gap="300">
                  <Text variant="headingMd" as="h3">Event Tracking Options</Text>
                  <Grid>
                    <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6 }}>
                      <BlockStack gap="300">
                        <Checkbox label="View Category" checked={viewCategory} onChange={setViewCategory}/>
                        <Checkbox label="View Item" checked={viewItem} onChange={setViewItem}/>
                        <Checkbox label="Search" checked={search} onChange={setSearch}/>
                      </BlockStack>
                    </Grid.Cell>
                    <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6 }}>
                      <BlockStack gap="300">
                        <Checkbox label="Add to Cart" checked={addToCart} onChange={setAddToCart}/>
                        <Checkbox label="Begin Checkout" checked={beginCheckout} onChange={setBeginCheckout}/>
                        <Checkbox label="Purchase" checked={purchase} onChange={setPurchase}/>
                      </BlockStack>
                    </Grid.Cell>
                  </Grid>
                </BlockStack>
              </Card>
            </Grid.Cell>
            <Grid.Cell columnSpan={{ xs: 12, sm: 12, md: 6 }}>
              <Card padding="400">
                <BlockStack gap="300">
                  <Text variant="headingMd" as="h3">Consent Mode</Text>
                  <RadioButton
                    label="Strict"
                    checked={consentMode === 'Strict'}
                    name="consent"
                    onChange={() => setConsentMode('Strict')}
                    helpText="Only track when visitor explicitly grants consent"
                  />
                  <RadioButton
                    label="Flexible"
                    checked={consentMode === 'Flexible'}
                    name="consent"
                    onChange={() => setConsentMode('Flexible')}
                    helpText="Track by default, honor explicit denials"
                  />
                </BlockStack>
              </Card>
            </Grid.Cell>
          </Grid>
        </Layout.Section>

        {/* ============================
            SECTION 6: RUN AUTO SETUP
        ============================= */}
        {isConnected ? (
          <Layout.Section>
            <BlockStack gap="200" align="center">
              <Button
                primary
                size="large"
                loading={isCreating}
                onClick={handleCreateContainer}
              >
                {isCreating ? "Setting up..." : "▶ Run Auto Setup"}
              </Button>
              <Text variant="bodySm" as="p" tone="subdued" alignment="center">
                This will automatically configure GA4, Meta, and TikTok tags in GTM
              </Text>
            </BlockStack>
          </Layout.Section>
        ) : (
          <Layout.Section>
            <Banner title="Connect Google Account" tone="critical">
              <Button url={`/auth/google?shop=${shop}`} variant="primary" target="_top">Connect Account</Button>
            </Banner>
          </Layout.Section>
        )}

        {/* ============================
            META PIXEL CONFIGURATION MODAL
        ============================= */}
        <Modal
          open={showMetaConfig}
          onClose={() => setShowMetaConfig(false)}
          title="🔵 Meta Pixel Configuration (Premium)"
          primaryAction={{
            content: 'Save Configuration',
            onAction: handleSaveMetaPixel,
          }}
          secondaryActions={[
            {
              content: 'Cancel',
              onAction: () => setShowMetaConfig(false),
            },
          ]}
        >
          <Modal.Section>
            <BlockStack gap="400">
              <TextField
                label="Meta Pixel ID"
                value={metaPixelId}
                onChange={setMetaPixelId}
                placeholder="123456789012345"
                autoComplete="off"
                helpText="Format: Numbers only (16 digits)"
              />

              <Box background="bg-surface-secondary" padding="300" borderRadius="200">
                <BlockStack gap="300">
                  <InlineStack gap="200">
                    <Text variant="headingSm" as="p">🔗 How to find your Meta Pixel ID:</Text>
                    <Button
                      variant="plain"
                      onClick={() => window.open('https://business.facebook.com', '_blank')}
                    >
                      https://business.facebook.com
                    </Button>
                  </InlineStack>

                  <BlockStack gap="200">
                    <Text variant="bodyMd" as="p">Steps to get ID:</Text>
                    <Text variant="bodySm" as="p">1. Login to Facebook Business</Text>
                    <Text variant="bodySm" as="p">2. Go to Events Manager</Text>
                    <Text variant="bodySm" as="p">3. Select your Data Source (Pixel)</Text>
                    <Text variant="bodySm" as="p">4. Copy Dataset ID from Settings tab</Text>
                  </BlockStack>
                </BlockStack>
              </Box>

              <Box background="bg-surface-info" padding="300" borderRadius="200">
                <InlineStack gap="200">
                  <Text variant="bodyMd" as="span">ℹ️</Text>
                  <Text variant="bodySm" as="p">When you save, we'll automatically configure Meta Pixel tags in GTM</Text>
                </InlineStack>
              </Box>
            </BlockStack>
          </Modal.Section>
        </Modal>

        {/* ============================
            TIKTOK PIXEL CONFIGURATION MODAL
        ============================= */}
        <Modal
          open={showTikTokConfig}
          onClose={() => setShowTikTokConfig(false)}
          title="🎵 TikTok Pixel Configuration (Premium)"
          primaryAction={{
            content: 'Save Configuration',
            onAction: handleSaveTikTokPixel,
          }}
          secondaryActions={[
            {
              content: 'Cancel',
              onAction: () => setShowTikTokConfig(false),
            },
          ]}
        >
          <Modal.Section>
            <BlockStack gap="400">
              <TextField
                label="TikTok Pixel ID"
                value={tiktokPixelId}
                onChange={setTiktokPixelId}
                placeholder="C6B6A8D9B2E4F1G3H5I7"
                autoComplete="off"
                helpText="Format: Alphanumeric (16-20 chars)"
              />

              <Box background="bg-surface-secondary" padding="300" borderRadius="200">
                <BlockStack gap="300">
                  <InlineStack gap="200">
                    <Text variant="headingSm" as="p">🔗 How to find your TikTok Pixel ID:</Text>
                    <Button
                      variant="plain"
                      onClick={() => window.open('https://ads.tiktok.com', '_blank')}
                    >
                      https://ads.tiktok.com
                    </Button>
                  </InlineStack>

                  <BlockStack gap="200">
                    <Text variant="bodyMd" as="p">Steps to get ID:</Text>
                    <Text variant="bodySm" as="p">1. Login to TikTok Ads Manager</Text>
                    <Text variant="bodySm" as="p">2. Go to "Tools" → "Events"</Text>
                    <Text variant="bodySm" as="p">3. Select "Data Sources" from sidebar</Text>
                    <Text variant="bodySm" as="p">4. Click your Pixel and copy ID</Text>
                  </BlockStack>
                </BlockStack>
              </Box>

              <Box background="bg-surface-info" padding="300" borderRadius="200">
                <InlineStack gap="200">
                  <Text variant="bodyMd" as="span">ℹ️</Text>
                  <Text variant="bodySm" as="p">When you save, we'll automatically configure TikTok Pixel tags in GTM</Text>
                </InlineStack>
              </Box>
            </BlockStack>
          </Modal.Section>
        </Modal>

      </Layout>
    </Page>
  );
}