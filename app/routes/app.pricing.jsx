import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  Button,
  Box,
  InlineStack,
  Badge,
  List,
  Banner,
  Grid,
  Divider
} from "@shopify/polaris";
import { authenticate, BASIC_PLAN, PREMIUM_PLAN } from "../shopify.server";

/* =======================
   SERVER SIDE LOADER
======================= */
export const loader = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const shopFromUrl = url.searchParams.get("shop");

    if (!shopFromUrl) {
      return json({
        hasActivePlan: false,
        activePlanName: "Free",
        BASIC_PLAN_NAME: BASIC_PLAN,
        PREMIUM_PLAN_NAME: PREMIUM_PLAN,
        error: "Shop missing in URL"
      });
    }

    const { billing } = await authenticate.admin(request);

    const billingCheck = await billing.check({
      plans: [BASIC_PLAN, PREMIUM_PLAN],
      isTest: true,
    });

    const activeSubscription = billingCheck.appSubscriptions?.[0];

    return json({
      hasActivePlan: billingCheck.hasActivePayment,
      activePlanName: activeSubscription
        ? activeSubscription.name
        : "Free",
      BASIC_PLAN_NAME: BASIC_PLAN,
      PREMIUM_PLAN_NAME: PREMIUM_PLAN,
    });

  } catch (error) {
    console.error("❌ Pricing Loader Error:", error);

    return json({
      hasActivePlan: false,
      activePlanName: "Free",
      BASIC_PLAN_NAME: BASIC_PLAN,
      PREMIUM_PLAN_NAME: PREMIUM_PLAN,
      error: "Loader failed"
    });
  }
};

/* =======================
   SERVER SIDE ACTION
======================= */
export const action = async ({ request }) => {
  try {
    const { billing, session } = await authenticate.admin(request);

    if (!session?.shop) {
      throw new Error("Shop not found in session");
    }

    const { shop } = session;

    const formData = await request.formData();
    const planType = formData.get("plan");

    const selectedPlan =
      planType === "premium" ? PREMIUM_PLAN : BASIC_PLAN;

    const shopName = shop.replace(".myshopify.com", "");
    const appHandle = "remix-gtm-test";

    const returnUrl = `https://admin.shopify.com/store/${shopName}/apps/${appHandle}/app/pricing?shop=${shop}`;

    const confirmationUrl = await billing.request({
      plan: selectedPlan,
      isTest: true,
      returnUrl,
    });

    return json({ redirectUrl: confirmationUrl });

  } catch (error) {
    console.error("❌ FULL ERROR:", error);

    if (error instanceof Response) {
      const reauthUrl = error.headers.get(
        "X-Shopify-API-Request-Failure-Reauthorize-Url"
      );

      if (reauthUrl) {
        return json({ redirectUrl: reauthUrl });
      }
    }

    return json({
      error: "Billing failed",
    }, { status: 500 });
  }
};

/* =======================
   UI COMPONENT
======================= */
export default function Pricing() {
  const { activePlanName, BASIC_PLAN_NAME, PREMIUM_PLAN_NAME } =
    useLoaderData();

  const submit = useSubmit();
  const navigation = useNavigation();

  const isSubmitting = navigation.state === "submitting";

  const handleSelectPlan = (type) => {
    const formData = new FormData();
    formData.append("plan", type);
    submit(formData, { method: "post" });
  };

  return (
    <Page title="Pricing Plans">
      <Layout>

        <Layout.Section>
          <Banner status="info" title="10-Day Free Trial Included">
            <p>
              Try any plan for 10 days at no cost. You will only be charged after the trial ends.
            </p>
          </Banner>
        </Layout.Section>

        <Layout.Section>
          <Grid>

            {/* BASIC PLAN */}
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <Card>
                <BlockStack gap="400">
                  <Text variant="headingLg">Basic Plan (Client-Side)</Text>
                  <Text variant="heading2xl">$10 / month</Text>

                  <Divider />

                  <List>
                    <List.Item>Full GTM Client-Side Setup</List.Item>
                    <List.Item>Google Analytics 4 Tracking</List.Item>
                    <List.Item>No Server-Side / No CAPI</List.Item>
                  </List>

                  <Button
                    fullWidth
                    size="large"
                    loading={isSubmitting}
                    onClick={() => handleSelectPlan("basic")}
                    disabled={activePlanName === BASIC_PLAN_NAME}
                  >
                    {activePlanName === BASIC_PLAN_NAME
                      ? "Current Plan"
                      : "Start 10-Day Trial"}
                  </Button>
                </BlockStack>
              </Card>
            </Grid.Cell>

            {/* PREMIUM PLAN */}
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <Box style={{ border: "2px solid #008060", borderRadius: "8px" }}>
                <Card>
                  <BlockStack gap="400">

                    <InlineStack align="space-between">
                      <Text variant="headingLg">Premium (Hybrid)</Text>
                      <Badge status="success">Best Value</Badge>
                    </InlineStack>

                    <Text variant="heading2xl">$28 / month</Text>

                    <Divider />

                    <List>
                      <List.Item>Hybrid Tracking (Browser + Server)</List.Item>
                      <List.Item>Meta & TikTok API (CAPI)</List.Item>
                      <List.Item>99% Data Accuracy</List.Item>
                    </List>

                    <Button
                      primary
                      fullWidth
                      size="large"
                      loading={isSubmitting}
                      onClick={() => handleSelectPlan("premium")}
                      disabled={activePlanName === PREMIUM_PLAN_NAME}
                    >
                      {activePlanName === PREMIUM_PLAN_NAME
                        ? "Current Plan"
                        : "Start 10-Day Trial"}
                    </Button>

                  </BlockStack>
                </Card>
              </Box>
            </Grid.Cell>

          </Grid>
        </Layout.Section>

      </Layout>
    </Page>
  );
}