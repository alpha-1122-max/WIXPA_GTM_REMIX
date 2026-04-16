// app/routes/auth.google.callback.jsx
import { redirect } from "@remix-run/node";
import { getSession, commitSession } from "../services/session.server";
import db from "../db.server";

export const loader = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    
    // Session se data nikalein
    const session = await getSession(request.headers.get("Cookie"));
    const savedState = session.get("oauthState");
    const shop = session.get("shop");
    
    // Security check - state match karein
    if (state !== savedState || !shop) {
      throw new Error("Security verification failed");
    }
    
    // Google se token exchange karein (authenticator ki bajaye direct API call)
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${process.env.HOST}/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    
    const tokenData = await tokenResponse.json();
    
    if (!tokenResponse.ok) {
      throw new Error(`Token error: ${tokenData.error}`);
    }
    
    // Token database mein save karein (GoogleToken table mein)
    await db.googleToken.upsert({
      where: { shop },
      update: {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      },
      create: {
        shop,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
      },
    });
    
    // Session mein bhi token save karein immediate use ke liye
    session.set("googleAccessToken", tokenData.access_token);
    
    // Cleanup: OAuth state remove karein
    session.unset("oauthState");
    
    return redirect("/app", {
      headers: { "Set-Cookie": await commitSession(session) }
    });
    
  } catch (error) {
    console.error("🔥 OAuth Callback Error:", error.message);
    return redirect("/app?error=auth_failed");
  }
};