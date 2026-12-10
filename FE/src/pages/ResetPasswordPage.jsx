import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function extractResetParams(searchParams) {
  let mode = searchParams.get("mode") || "";
  let oobCode = searchParams.get("oobCode") || "";

  // Handle wrapped continueUrl query if Firebase redirects without forwarding top-level oobCode
  if (!oobCode) {
    const continueUrl = searchParams.get("continueUrl");
    if (continueUrl) {
      try {
        const parsed = new URL(continueUrl);
        mode = mode || parsed.searchParams.get("mode") || "";
        oobCode = parsed.searchParams.get("oobCode") || "";
      } catch {
        // Ignore malformed continueUrl
      }
    }
  }

  return { mode, oobCode: oobCode.trim() };
}

export default function ResetPasswordPage() {
  const {
    isFirebaseConfigured,
    missingEnvKeys,
    verifyPasswordReset,
    confirmPasswordResetAction,
  } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { mode, oobCode } = extractResetParams(searchParams);

  const [verifying, setVerifying] = useState(true);
  const [linkValid, setLinkValid] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const verifyPromiseRef = useRef({ code: "", promise: null });
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function checkCode() {
      if (!isFirebaseConfigured) {
        setVerifying(false);
        setLinkValid(false);
        setStatusMsg({
          type: "error",
          text: "Firebase Web configuration is incomplete. Cannot verify reset link.",
        });
        return;
      }

      if (mode && mode !== "resetPassword") {
        setVerifying(false);
        setLinkValid(false);
        setStatusMsg({
          type: "error",
          text: "This link is not a password reset request.",
        });
        return;
      }

      if (!oobCode) {
        setVerifying(false);
        setLinkValid(false);
        setStatusMsg({
          type: "error",
          text: "Password reset link is missing a verification code or is invalid. Please request a new reset email.",
        });
        return;
      }

      if (
        verifyPromiseRef.current.code !== oobCode ||
        !verifyPromiseRef.current.promise
      ) {
        verifyPromiseRef.current = {
          code: oobCode,
          promise: verifyPasswordReset(oobCode),
        };
      }

      setVerifying(true);
      setStatusMsg({ type: "", text: "" });

      const res = await verifyPromiseRef.current.promise;
      if (!active) return;

      setVerifying(false);
      if (res.success) {
        setLinkValid(true);
        setAccountEmail(res.email || "");
      } else {
        setLinkValid(false);
        setStatusMsg({
          type: "error",
          text:
            res.error ||
            "This password reset link is invalid or has expired. Please request a new reset email.",
        });
      }
    }

    checkCode();

    return () => {
      active = false;
    };
  }, [isFirebaseConfigured, mode, oobCode, verifyPasswordReset]);

  async function handleResetSubmit(e) {
    e.preventDefault();
    if (busy || completed || !linkValid) return;

    if (newPassword.length < 6) {
      setStatusMsg({
        type: "error",
        text: "New password must be at least 6 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMsg({
        type: "error",
        text: "Passwords do not match. Please re-enter both fields.",
      });
      return;
    }

    setBusy(true);
    setStatusMsg({ type: "", text: "" });

    const res = await confirmPasswordResetAction(oobCode, newPassword);
    setBusy(false);

    if (res.success) {
      setCompleted(true);
      setNewPassword("");
      setConfirmPassword("");
      setStatusMsg({
        type: "success",
        text: "Password updated successfully! Redirecting you to Sign In...",
      });
      redirectTimerRef.current = setTimeout(() => {
        navigate("/signin", { replace: true });
      }, 1500);
    } else {
      if (
        res.code === "auth/expired-action-code" ||
        res.code === "auth/invalid-action-code"
      ) {
        setLinkValid(false);
      }
      setStatusMsg({ type: "error", text: res.error });
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-brand">
        <div className="auth-logo">
          Expense<span>Guard</span>
        </div>

        <h1>
          Reset your
          <br />
          password.
        </h1>
        <p>
          Choose a strong new password to regain secure access to your
          ExpenseGuard account.
        </p>

        <div className="brand-feature">
          <span>✓</span>
          Verified via Firebase Auth
        </div>
        <div className="brand-feature">
          <span>✓</span>
          Encrypted credential update
        </div>
        <div className="brand-feature">
          <span>✓</span>
          Instant access to your dashboard
        </div>
      </div>

      <div className="auth-card-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="mobile-logo">
              Expense<span>Guard</span>
            </div>
            <h2>Set New Password</h2>
            <p>
              {verifying
                ? "Verifying your password reset link..."
                : completed
                  ? "Your password has been changed."
                  : linkValid && accountEmail
                    ? `Updating password for ${accountEmail}`
                    : "Verify your reset link to continue."}
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div
              className="firebase-config-notice"
              style={{ display: "block" }}
            >
              <strong>Firebase Configuration Required</strong>
              Set {missingEnvKeys.join(", ")} in <code>FE/.env</code> to enable
              Firebase Authentication.
            </div>
          )}

          {verifying && (
            <div className="auth-message" style={{ color: "var(--muted, #91a6bf)" }}>
              Checking link validity...
            </div>
          )}

          {!verifying && linkValid && !completed && (
            <form onSubmit={handleResetSubmit}>
              <div className="auth-form-group">
                <label htmlFor="resetNewPassword">New Password</label>
                <div className="password-input-wrapper">
                  <input
                    id="resetNewPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter new password (min 6 characters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>

              <div className="auth-form-group">
                <label htmlFor="resetConfirmPassword">Confirm New Password</label>
                <input
                  id="resetConfirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="auth-btn"
                disabled={busy || !isFirebaseConfigured}
              >
                {busy ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          )}

          {statusMsg.text && (
            <div className={`auth-message ${statusMsg.type}`}>
              {statusMsg.text}
            </div>
          )}

          {!verifying && (!linkValid || completed) && (
            <div style={{ marginTop: "18px" }}>
              <Link
                to="/signin"
                className="auth-btn"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textDecoration: "none",
                }}
              >
                {completed ? "Continue to Sign In" : "Back to Sign In"}
              </Link>
            </div>
          )}

          <div className="auth-switch">
            Remembered your password? <Link to="/signin">Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
