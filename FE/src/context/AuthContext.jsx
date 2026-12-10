import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  formatFirebaseAuthError,
  getFreshIdToken,
  getMissingFirebaseEnvKeys,
  isFirebaseConfigured,
  loginWithEmail,
  loginWithGoogle,
  logoutFirebase,
  registerWithEmail,
  sendPasswordReset,
  verifyResetCode,
  completePasswordReset,
  subscribeAuthState,
  updateFirebaseDisplayName,
} from "../services/firebase";
import { configureApiClient } from "../services/api";

const AuthContext = createContext(null);

function toSafeUser(fbUser) {
  if (!fbUser) return null;
  return {
    uid: fbUser.uid,
    name: fbUser.displayName || (fbUser.email ? fbUser.email.split("@")[0] : "My Account"),
    email: fbUser.email || "",
    photoURL: fbUser.photoURL || "",
    createdAt: fbUser.metadata?.creationTime
      ? new Date(fbUser.metadata.creationTime).toISOString().slice(0, 10)
      : "",
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const missingEnvKeys = useMemo(() => getMissingFirebaseEnvKeys(), []);

  useEffect(() => {
    configureApiClient({
      getToken: () => getFreshIdToken(false),
      onUnauthorized: () => {
        setAuthError("Your session expired or was rejected by the backend. Please sign in again.");
      },
    });

    const unsub = subscribeAuthState((fbUser) => {
      setUser(toSafeUser(fbUser));
      setAuthReady(true);
      if (fbUser) setAuthError("");
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError("");
    try {
      const fbUser = await loginWithGoogle();
      const safe = toSafeUser(fbUser);
      setUser(safe);
      return { success: true, user: safe };
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      setAuthError(message);
      return { success: false, error: message };
    }
  }, []);

  const signInWithEmail = useCallback(async (email, password) => {
    setAuthError("");
    try {
      const fbUser = await loginWithEmail(email, password);
      const safe = toSafeUser(fbUser);
      setUser(safe);
      return { success: true, user: safe };
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      setAuthError(message);
      return { success: false, error: message };
    }
  }, []);

  const signUpWithEmail = useCallback(async (name, email, password) => {
    setAuthError("");
    try {
      const fbUser = await registerWithEmail(name, email, password);
      const safe = toSafeUser(fbUser);
      setUser(safe);
      return { success: true, user: safe };
    } catch (err) {
      const message = formatFirebaseAuthError(err);
      setAuthError(message);
      return { success: false, error: message };
    }
  }, []);

  const resetPassword = useCallback(async (email) => {
    try {
      await sendPasswordReset(email);
      return { success: true };
    } catch (error) {
      return { success: false, error: formatFirebaseAuthError(error) };
    }
  }, []);

  const verifyPasswordReset = useCallback(async (oobCode) => {
    try {
      const email = await verifyResetCode(oobCode);
      return { success: true, email };
    } catch (error) {
      return {
        success: false,
        code: error?.code || "",
        error: formatFirebaseAuthError(error),
      };
    }
  }, []);

  const confirmPasswordResetAction = useCallback(async (oobCode, newPassword) => {
    try {
      await completePasswordReset(oobCode, newPassword);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        code: error?.code || "",
        error: formatFirebaseAuthError(error),
      };
    }
  }, []);

  const updateDisplayName = useCallback(async (displayName) => {
    const fbUser = await updateFirebaseDisplayName(displayName);
    const safe = toSafeUser(fbUser);
    setUser(safe);
    return safe;
  }, []);

  const logout = useCallback(async () => {
    await logoutFirebase();
    setUser(null);
    setAuthError("");
  }, []);

  const value = useMemo(
    () => ({
      user,
      authReady,
      authError,
      isFirebaseConfigured,
      missingEnvKeys,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      verifyPasswordReset,
      confirmPasswordResetAction,
      updateDisplayName,
      logout,
      getIdToken: () => getFreshIdToken(false),
    }),
    [
      user,
      authReady,
      authError,
      missingEnvKeys,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      verifyPasswordReset,
      confirmPasswordResetAction,
      updateDisplayName,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
