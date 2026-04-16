import { redirect } from "@remix-run/node";
import { getSession, commitSession } from "../services/session.server";

export const loader = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop");
    
    if (!shop) {
      throw new Error("Shop parameter is required");
    }
    
    // Secure random state generate karein
    const state = Math.random().toString(36).substring(7) + 
                  Math.random().toString(36).substring(7);
    
    // Session mein state aur shop save karein
    const session = await getSession(request.headers.get("Cookie"));
    session.set("oauthState", state);
    session.set("shop", shop);
    
    // Google OAuth URL banayein
    const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    
    // Required parameters
    googleAuthUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID);
    googleAuthUrl.searchParams.set("redirect_uri", `${process.env.HOST}/auth/google/callback`);
    googleAuthUrl.searchParams.set("response_type", "code");
    googleAuthUrl.searchParams.set("state", state);
    
    // Scopes - GTM permissions
    googleAuthUrl.searchParams.set("scope", [
      "https://www.googleapis.com/auth/tagmanager.edit.containers",
      "https://www.googleapis.com/auth/tagmanager.publish",
      "https://www.googleapis.com/auth/tagmanager.readonly",
      "https://www.googleapis.com/auth/tagmanager.manage.accounts"
    ].join(" "));
    
    // Additional parameters for refresh token
    googleAuthUrl.searchParams.set("access_type", "offline");
    googleAuthUrl.searchParams.set("prompt", "consent");
    
    // Optional: include_directories for better UX
    googleAuthUrl.searchParams.set("include_granted_scopes", "true");
    
    console.log(`🔗 OAuth Redirect for shop: ${shop}`);
    console.log(`🔗 Redirecting to: ${googleAuthUrl.toString().split('&')[0]}...`);
    
    // Google ki taraf redirect karein
    return redirect(googleAuthUrl.toString(), {
      headers: { 
        "Set-Cookie": await commitSession(session),
        "Cache-Control": "no-cache, no-store, must-revalidate"
      }
    });
    
  } catch (error) {
    console.error("🔥 OAuth Init Error:", error.message);
    
    // Error handle karein - dashboard pe redirect karein
    const session = await getSession(request.headers.get("Cookie"));
    const shop = session.get("shop") || "unknown";
    
    return redirect(`/app?error=oauth_init_failed&shop=${encodeURIComponent(shop)}`, {
      headers: { "Set-Cookie": await commitSession(session) }
    });
  }
};

// Optional: Agar POST request bhi support karna ho to
export const action = async ({ request }) => {
  const formData = await request.formData();
  const shop = formData.get("shop");
  
  if (!shop) {
    return redirect("/app?error=missing_shop");
  }
  
  return redirect(`/auth/google?shop=${encodeURIComponent(shop)}`);
};