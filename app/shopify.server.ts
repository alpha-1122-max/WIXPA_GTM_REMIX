import "@shopify/shopify-app-remix/adapters/node";
import { 
  BillingInterval, 
  LATEST_API_VERSION, 
  BillingReplacementBehavior 
} from "@shopify/shopify-api";
import { redirect } from "@remix-run/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-remix/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import prisma from "./db.server";

// ✅ Plan Names Export karein taake baqi files mein use ho saken
export const BASIC_PLAN = "Basic Plan";
export const PREMIUM_PLAN = "Premium Plan";

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: ApiVersion.January25,
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new PrismaSessionStorage(prisma),
  distribution: AppDistribution.AppStore,
  
  // 🔥 UPDATED BILLING CONFIGURATION (2 Plans + 10 Days Trial)
// shopify.server.ts mein billing section ko is tarah update karein:

  // shopify.server.ts
// app/shopify.server.ts mein billing section ko aise likhein:
billing: {
  [BASIC_PLAN]: {
    trialDays: 10,
    replacementBehavior: BillingReplacementBehavior.ApplyImmediately,
    lineItems: [
      {
        interval: BillingInterval.Every30Days,
        amount: 10.0,
        currencyCode: "USD",
      },
    ],
  },
  [PREMIUM_PLAN]: {
    trialDays: 10,
    replacementBehavior: BillingReplacementBehavior.ApplyImmediately,
    lineItems: [
      {
        interval: BillingInterval.Every30Days,
        amount: 28.0,
        currencyCode: "USD",
      },
    ],
  },
},




  // ✅ WEBHOOKS REGISTRATION
  webhooks: {
    ORDERS_PAID: {
      deliveryMethod: "http",
      callbackUrl: "/api/webhooks",
    },
    CARTS_UPDATE: {
      deliveryMethod: "http",
      callbackUrl: "/api/webhooks",
    },
    CHECKOUTS_CREATE: {
      deliveryMethod: "http",
      callbackUrl: "/api/webhooks",
    },
    APP_UNINSTALLED: {
      deliveryMethod: "http",
      callbackUrl: "/api/webhooks",
    },
  },

  future: {
    unstable_newEmbeddedAuthStrategy: true,
    removeRest: true,
    expiringOfflineAccessTokens: true,
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN
    ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
    : {}),
});

export default shopify;
export const apiVersion = ApiVersion.January25;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;

export async function afterAuth({ session }) {
  const { shop } = session;
  
  // 🔥 Auto redirect to Google OAuth
  return redirect(`/auth/google?shop=${shop}`);
}
