import { getSession } from "../services/session.server";
import { useLoaderData } from "@remix-run/react";
import { json, redirect } from "@remix-run/node";
import { getGtmAccounts } from "../services/gtm.server"; // ✅ ADD

// Loader function → server side
export const loader = async ({ request }) => {
  const session = await getSession(request.headers.get("Cookie"));

  // 🔹 EXISTING LOGIC (unchanged)
  const user = session.get("user");

  if (!user) {
    return redirect("/auth/google");
  }

  // 🔹 EXISTING (debug)
  console.log("Access Token (old debug):", user?.token);

  // =================================================
  // 🔥 SOLUTION ADD (NEW – existing logic untouched)
  // =================================================

  const googleAccessToken = session.get("googleAccessToken");

  let gtmConnected = false;

  if (googleAccessToken) {
    try {
      const gtmAccounts = await getGtmAccounts(googleAccessToken);
      gtmConnected = Array.isArray(gtmAccounts?.account) && gtmAccounts.account.length > 0;
    } catch (e) {
      console.error("❌ GTM API Error:", e);
    }
  }

  // 🔹 Loader response EXTENDED (not replaced)
  return json({
    user,          // existing frontend safe
    gtmConnected,  // ✅ REAL GTM STATUS
  });
};

// Frontend component
export default function AppIndex() {
  const { user, gtmConnected } = useLoaderData();

  return (
    <div style={{ padding: "20px", fontFamily: "Arial" }}>
      <h1>Welcome, {user.name}!</h1>
      <p>Email: {user.email}</p>

      <img
        src={user.avatar}
        alt="Profile"
        style={{ borderRadius: "50%", width: "100px", height: "100px" }}
      />

      <hr />

      {/* 🔥 REAL GTM STATUS (solution added) */}
      <h2>
        GTM Status:{" "}
        {gtmConnected ? (
          <span style={{ color: "green" }}>Connected ✅</span>
        ) : (
          <span style={{ color: "red" }}>Not Connected ❌</span>
        )}
      </h2>

      <p style={{ fontSize: "12px", color: "gray" }}>
        Status is based on real GTM API response, not just Google login.
      </p>
    </div>
  );
}
