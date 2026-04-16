import { createCookieSessionStorage } from "@remix-run/node";

// Session storage configuration
export const sessionStorage = createCookieSessionStorage({
  cookie: {
    name: "_google_auth_session",
    sameSite: "lax", // ✅ "none" se "lax" kiya - Shopify ke saath better compatibility
    path: "/",
    httpOnly: true,
    secrets: [process.env.SESSION_SECRET || "default_secret"],
    secure: process.env.NODE_ENV === "production", // ✅ Production mein hi secure true karein
    maxAge: 60 * 60 * 24 * 7, // ✅ 7 days expiry
  },
});

export const { getSession, commitSession, destroySession } = sessionStorage;

// ✅ Helper function: OAuth state generate aur save karein
export async function createOAuthSession(request, shop) {
  const session = await getSession(request.headers.get("Cookie"));
  const state = Math.random().toString(36).substring(7);
  
  session.set("oauthState", state);
  session.set("shop", shop);
  
  return {
    state,
    headers: {
      "Set-Cookie": await commitSession(session)
    }
  };
}

// ✅ Helper function: OAuth state verify karein
export async function verifyOAuthState(request, state) {
  const session = await getSession(request.headers.get("Cookie"));
  const savedState = session.get("oauthState");
  const shop = session.get("shop");
  
  return state === savedState && shop;
}

// ✅ Helper function: Token session mein save karein
export async function saveTokenToSession(request, accessToken) {
  const session = await getSession(request.headers.get("Cookie"));
  session.set("googleAccessToken", accessToken);
  
  return {
    headers: {
      "Set-Cookie": await commitSession(session)
    }
  };
}

// ✅ Helper function: Session se shop nikalein
export async function getShopFromSession(request) {
  const session = await getSession(request.headers.get("Cookie"));
  return session.get("shop");
}

// ✅ Helper function: Session se token nikalein
export async function getTokenFromSession(request) {
  const session = await getSession(request.headers.get("Cookie"));
  return session.get("googleAccessToken");
}