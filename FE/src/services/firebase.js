import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const REQUIRED_ENV_KEYS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
];

function isPlaceholder(val) {
  if (!val) return true;
  const lower = String(val).trim().toLowerCase();
  return (
    !lower ||
    lower.includes("your_") ||
    lower.includes("your-") ||
    lower.includes("placeholder")
  );
}

export function getMissingFirebaseEnvKeys() {
  return REQUIRED_ENV_KEYS.filter((key) => isPlaceholder(import.meta.env[key]));
}

const missingKeys = getMissingFirebaseEnvKeys();
export const isFirebaseConfigured = missingKeys.length === 0;

let app = null;
let auth = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  setPersistence(auth, browserLocalPersistence).catch(() => {});
}

export function formatFirebaseAuthError(error) {
  const code = error?.code || "";
  if (code === "auth/popup-closed-by-user") return "Sign-in popup was closed before completion.";
  if (code === "auth/popup-blocked") {
    return "Sign-in popup was blocked by the browser. Allow popups for this site and try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "This domain is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Email/Password sign-in or password reset is disabled in Firebase Console -> Authentication -> Sign-in method.";
  }
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Invalid email or password.";
  }
  if (code === "auth/email-already-in-use") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "auth/weak-password") {
    return "Password is too weak. Use at least 6 characters (12+ recommended).";
  }
  if (code === "auth/invalid-email") {
    return "Please enter a valid email address.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (code === "auth/expired-action-code") {
    return "This password reset link has expired. Please request a new reset email.";
  }
  if (code === "auth/invalid-action-code") {
    return "This password reset link is invalid or has already been used. Please request a new reset email.";
  }
  if (code === "auth/unauthorized-continue-uri" || code === "auth/invalid-continue-uri") {
    return "This reset redirect domain is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.";
  }
  if (code === "auth/user-disabled") {
    return "This account has been disabled.";
  }
  return error?.message || "Authentication failed. Please try again.";
}

export async function loginWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error("Firebase Web configuration is missing. Check FE/.env.");
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function loginWithEmail(email, password) {
  if (!auth) {
    throw new Error("Firebase Web configuration is missing. Check FE/.env.");
  }
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function registerWithEmail(name, email, password) {
  if (!auth) {
    throw new Error("Firebase Web configuration is missing. Check FE/.env.");
  }
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name && name.trim()) {
    await updateProfile(result.user, { displayName: name.trim() });
  }
  return result.user;
}

export async function sendPasswordReset(email) {
  if (!auth) {
    throw new Error("Firebase client configuration is incomplete.");
  }
  const normalizedEmail = String(email || "").trim();
  if (!normalizedEmail) {
    throw new Error("Please enter your email address first.");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    await sendPasswordResetEmail(auth, normalizedEmail, {
      url: `${window.location.origin}/reset-password`,
      handleCodeInApp: false,
    });
    return;
  }
  await sendPasswordResetEmail(auth, normalizedEmail);
}

export async function verifyResetCode(oobCode) {
  if (!auth) {
    throw new Error("Firebase client configuration is incomplete.");
  }
  const code = String(oobCode || "").trim();
  if (!code) {
    const missingErr = new Error("Missing password reset code.");
    missingErr.code = "auth/invalid-action-code";
    throw missingErr;
  }
  return await verifyPasswordResetCode(auth, code);
}

export async function completePasswordReset(oobCode, newPassword) {
  if (!auth) {
    throw new Error("Firebase client configuration is incomplete.");
  }
  const code = String(oobCode || "").trim();
  if (!code) {
    const missingErr = new Error("Missing password reset code.");
    missingErr.code = "auth/invalid-action-code";
    throw missingErr;
  }
  await confirmPasswordReset(auth, code, newPassword);
}

export async function updateFirebaseDisplayName(name) {
  if (!auth?.currentUser) {
    throw new Error("No authenticated user session.");
  }
  await updateProfile(auth.currentUser, { displayName: name.trim() });
  return auth.currentUser;
}

export async function logoutFirebase() {
  if (!auth) return;
  await signOut(auth);
}

export async function getFreshIdToken(forceRefresh = false) {
  if (!auth?.currentUser) return null;
  return await auth.currentUser.getIdToken(forceRefresh);
}

export function subscribeAuthState(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
