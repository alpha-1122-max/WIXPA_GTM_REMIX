import express from "express";
import dotenv from "dotenv";

dotenv.config(); // Load .env file

const app = express();

// Google OAuth callback route
app.get("/auth/google/callback", async (req, res) => {
  console.log("Callback hit"); // Route hit check
  const code = req.query.code;
  console.log("Code received:", code); // Authorization code check

  if (!code) {
    return res.send("Authorization code missing!");
  }

  try {
    // Prepare token request
    const params = new URLSearchParams();
    params.append("code", code);
    params.append("client_id", process.env.GOOGLE_CLIENT_ID);
    params.append("client_secret", process.env.GOOGLE_CLIENT_SECRET);
    params.append("redirect_uri", process.env.GOOGLE_REDIRECT_URI);
    params.append("grant_type", "authorization_code");

    // POST request to Google token endpoint
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await response.json();

    console.log("Google Token Response:", data); // Access token print

    res.send("Access token received! Check server console.");
  } catch (error) {
    console.error("Error exchanging code for token:", error);
    res.status(500).send("Error exchanging code for token");
  }
});

// Optional: Login route to start OAuth flow
app.get("/login", (req, res) => {
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}` +
                  `&redirect_uri=${process.env.GOOGLE_REDIRECT_URI}` +
                  `&response_type=code` +
                  `&scope=https://www.googleapis.com/auth/tagmanager.readonly`;
  res.redirect(authUrl);
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
