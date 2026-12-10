import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useExpenses } from "../context/ExpenseContext";
import {
  clearAdminSession,
  hasStoredAdminPasscode,
  isAdminSessionActive,
  verifyOrCreateAdminPasscode,
} from "../utils/format";

export default function AdminPage() {
  const { user } = useAuth();
  const { transactions, anomalies, toggleTheme } = useExpenses();
  const navigate = useNavigate();

  const [authorized, setAuthorized] = useState(() => isAdminSessionActive());
  const [passcode, setPasscode] = useState("");
  const [passError, setPassError] = useState("");

  useEffect(() => {
    document.body.classList.add("admin-body");
    return () => document.body.classList.remove("admin-body");
  }, []);

  async function handleUnlock(e) {
    e.preventDefault();
    setPassError("");
    try {
      const res = await verifyOrCreateAdminPasscode(passcode);
      if (res.ok) {
        setAuthorized(true);
        setPasscode("");
      } else {
        setPassError(res.error || "Access Denied.");
      }
    } catch (err) {
      setPassError(err.message || "Unable to verify passcode.");
    }
  }

  if (!authorized) {
    return (
      <div className="fe-auth-loading" style={{ padding: "24px" }}>
        <div className="auth-card" style={{ maxWidth: "420px", width: "100%" }}>
          <div className="auth-header">
            <h2>Admin Portal Access</h2>
            <p>
              {hasStoredAdminPasscode()
                ? "Enter your local Admin Passcode to unlock this view."
                : "Create a local Admin Passcode (minimum 8 characters)."}
            </p>
          </div>
          <form onSubmit={handleUnlock}>
            <div className="auth-form-group">
              <label htmlFor="adminPassInput">Admin Passcode</label>
              <input
                id="adminPassInput"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                required
              />
            </div>
            {passError && <div className="auth-message error">{passError}</div>}
            <button type="submit" className="auth-btn">
              Unlock Admin View
            </button>
          </form>
          <div className="auth-switch" style={{ marginTop: "14px" }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate("/signin")}
            >
              ← Back to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <header className="admin-header-bar">
        <div className="admin-brand-title">
          <h1>
            <span className="app-name">
              Expense<span>Guard</span>
            </span>
          </h1>
          <span className="admin-badge">Admin Session Active (Client Gate)</span>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-header-btn"
            onClick={toggleTheme}
          >
            <span>🌓 Theme</span>
          </button>
          <button
            type="button"
            className="admin-header-btn logout"
            onClick={() => {
              clearAdminSession();
              navigate("/signin");
            }}
          >
            <span>🚪 Sign Out</span>
          </button>
        </div>
      </header>

      <div className="fe-status-banner info">
        <span>
          ℹ Security Note: CE2 does not expose cross-user admin API endpoints;
          this Admin view uses a local PBKDF2 passcode gate and displays only
          the currently authenticated user&apos;s session telemetry.
        </span>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Authenticated User</span>
            <div className="admin-stat-icon">👤</div>
          </div>
          <div className="admin-stat-val" style={{ fontSize: "18px" }}>
            {user ? user.name : "Not signed in"}
          </div>
          <div className="admin-stat-sub">
            <code>{user ? user.email : "Sign in for CE2 session"}</code>
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">User Transactions</span>
            <div className="admin-stat-icon">📊</div>
          </div>
          <div className="admin-stat-val">{transactions.length}</div>
          <div className="admin-stat-sub">
            <code>GET /api/transactions</code>
          </div>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Detected Anomalies</span>
            <div className="admin-stat-icon">⚠️</div>
          </div>
          <div className="admin-stat-val">{anomalies.length}</div>
          <div className="admin-stat-sub">
            <code>GET /api/anomalies</code>
          </div>
        </div>
      </div>
    </div>
  );
}
