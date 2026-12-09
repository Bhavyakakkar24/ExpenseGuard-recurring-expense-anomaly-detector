const admin = require("firebase-admin");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

let firebaseInitialized = false;

function initializeFirebaseAdmin() {
  if (firebaseInitialized) return true;
  if (admin.apps.length > 0) {
    firebaseInitialized = true;
    return true;
  }

  try {
    // Option 1: File path from env or default server/config/serviceAccountKey.json
    const serviceAccountPath =
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      path.join(__dirname, "../config/serviceAccountKey.json");

    if (fs.existsSync(serviceAccountPath)) {
      const serviceAccount = JSON.parse(
        fs.readFileSync(serviceAccountPath, "utf8")
      );
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      firebaseInitialized = true;
      console.log("✓ Firebase Admin SDK initialized from service account file.");
      return true;
    }

    // Option 2: Inline JSON in environment variable
    if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      const serviceAccount = JSON.parse(
        process.env.FIREBASE_SERVICE_ACCOUNT_KEY
      );
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      firebaseInitialized = true;
      console.log("✓ Firebase Admin SDK initialized from env JSON.");
      return true;
    }

    // Option 3: Separate environment variables
    if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY &&
      !process.env.FIREBASE_PROJECT_ID.includes("your-firebase") &&
      !process.env.FIREBASE_PRIVATE_KEY.includes("YOUR_FIREBASE_PRIVATE_KEY")
    ) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
      });
      firebaseInitialized = true;
      console.log("✓ Firebase Admin SDK initialized from env credentials.");
      return true;
    }

    // Fallback: Default application credentials (GCP / Firebase environment)
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
      firebaseInitialized = true;
      console.log("✓ Firebase Admin SDK initialized via application default.");
      return true;
    }

    console.warn(
      "⚠ Warning: Firebase Admin credentials not found. Protected endpoints will reject tokens until configured in .env or server/config/serviceAccountKey.json."
    );
    return false;
  } catch (error) {
    console.error("Firebase Admin initialization error:", error.message);
    return false;
  }
}

// Call on load
initializeFirebaseAdmin();

/**
 * Determine whether mock test-token authentication is permitted.
 * Never permitted in production, never permitted without explicit test opt-in,
 * and never permitted when pointing at a cloud MongoDB Atlas cluster.
 */
function isTestAuthBypassEnabled() {
  if (process.env.NODE_ENV !== "test") return false;
  if (process.env.ALLOW_TEST_AUTH_BYPASS !== "true") return false;

  // Never allow test bypass if connected to a cloud MongoDB Atlas cluster
  const activeHost = (mongoose.connection?.host || "").toLowerCase();
  if (activeHost.endsWith(".mongodb.net")) return false;

  // If no DB connection is active yet, reject if a real (non-placeholder) Atlas URI is configured
  const mongoUri = process.env.MONGODB_URI || "";
  if (
    mongoose.connection?.readyState !== 1 &&
    mongoUri.startsWith("mongodb+srv://") &&
    !mongoUri.includes("<YOUR_DB_USER>") &&
    !mongoUri.includes("<YOUR_CLUSTER>")
  ) {
    return false;
  }

  return true;
}

/**
 * Verify a raw Firebase ID token (or authorized test token in isolated test mode).
 * Shared by standard HTTP middleware and the SSE stream endpoint.
 */
async function verifyRawToken(token) {
  const trimmed = typeof token === "string" ? token.trim() : "";

  if (!trimmed) {
    const err = new Error("Authentication required. Bearer token is empty.");
    err.status = 401;
    err.code = "auth/empty-token";
    throw err;
  }

  if (trimmed.startsWith("test-token-")) {
    if (!isTestAuthBypassEnabled()) {
      const err = new Error("Test authentication tokens are disabled outside isolated test runs.");
      err.status = 401;
      err.code = "auth/test-token-disabled";
      throw err;
    }

    const uid = trimmed.slice("test-token-".length).trim();
    if (!uid) {
      const err = new Error("Invalid test token UID.");
      err.status = 401;
      err.code = "auth/invalid-test-token";
      throw err;
    }

    return {
      uid,
      email: `${uid}@example.com`,
      name: `Test User ${uid}`,
      picture: "",
    };
  }

  if (!firebaseInitialized) {
    const initializedNow = initializeFirebaseAdmin();
    if (!initializedNow) {
      const err = new Error(
        "Firebase Admin SDK is not configured on the server. Please configure credentials in .env."
      );
      err.status = 401;
      err.code = "auth/not-configured";
      throw err;
    }
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(trimmed);
    return {
      uid: decodedToken.uid,
      email: decodedToken.email || "",
      name: decodedToken.name || decodedToken.display_name || "",
      picture: decodedToken.picture || "",
    };
  } catch (error) {
    console.error("Token verification failed:", error.code || error.message);
    const err = new Error("Invalid or expired authentication token. Please sign in again.");
    err.status = 401;
    err.code = error.code || "auth/invalid-token";
    throw err;
  }
}

/**
 * Express middleware to verify Firebase ID tokens
 */
async function verifyFirebaseToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "Authentication required. Missing or malformed Authorization header.",
    });
  }

  const token = authHeader.slice("Bearer ".length).trim();

  try {
    req.user = await verifyRawToken(token);
    return next();
  } catch (error) {
    return res.status(error.status || 401).json({
      success: false,
      error: error.message || "Invalid or expired authentication token.",
      ...(error.code ? { code: error.code } : {}),
    });
  }
}

module.exports = {
  verifyFirebaseToken,
  verifyRawToken,
  initializeFirebaseAdmin,
  isFirebaseInitialized: () => firebaseInitialized,
  isTestAuthBypassEnabled,
};
