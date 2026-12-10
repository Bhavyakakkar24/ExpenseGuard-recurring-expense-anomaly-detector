import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useExpenses } from "../context/ExpenseContext";
import { formatCurrency, getUserInitials } from "../utils/format";

export default function ProfilePage() {
  const { user, updateDisplayName } = useAuth();
  const { transactions, settings } = useExpenses();

  const [displayName, setDisplayName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ text: "", error: false });

  useEffect(() => {
    setDisplayName(user?.name || "");
  }, [user?.name]);

  const totalSpend = transactions.reduce((s, t) => s + Number(t.amount || 0), 0);

  async function handleSave(e) {
    e.preventDefault();
    if (!displayName.trim()) {
      setToast({ text: "Display name cannot be empty.", error: true });
      return;
    }
    setSaving(true);
    try {
      await updateDisplayName(displayName.trim());
      setToast({ text: "Firebase profile updated successfully!", error: false });
    } catch (err) {
      setToast({ text: err.message || "Failed to update profile.", error: true });
    } finally {
      setSaving(false);
      setTimeout(() => setToast({ text: "", error: false }), 2500);
    }
  }

  return (
    <AppLayout
      eyebrow="ACCOUNT DETAILS"
      title="Your profile"
      subtitle="Manage your Firebase identity and view your ExpenseGuard summary."
      showDropdown={false}
    >
      <div className="profile-grid">
        <section className="card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              marginBottom: "18px",
            }}
          >
            <div className="profile-circle" style={{ width: "56px", height: "56px", fontSize: "18px" }}>
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name || "User"}
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                getUserInitials(user?.name || "")
              )}
            </div>
            <div>
              <h2 style={{ fontSize: "16px", margin: 0 }}>
                {user?.name || "My Account"}
              </h2>
              <p style={{ color: "var(--muted)", fontSize: "12px", marginTop: "3px" }}>
                {user?.email || "Not signed in"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="settings-field" style={{ marginBottom: "12px" }}>
              <label>FULL NAME (FIREBASE PROFILE)</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>
            <div className="settings-field" style={{ marginBottom: "16px" }}>
              <label>EMAIL (MANAGED BY FIREBASE AUTH)</label>
              <input type="email" value={user?.email || ""} disabled />
            </div>
            <button
              className="add-btn"
              type="submit"
              disabled={saving}
              style={{ width: "auto", padding: "10px 18px" }}
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2>Account statistics</h2>
              <p>Live records scoped to your Firebase UID.</p>
            </div>
          </div>
          <div className="setting-row">
            <div>
              <strong>Total transactions</strong>
              <p style={{ color: "var(--muted)", fontSize: "12px" }}>
                Persistent MongoDB records
              </p>
            </div>
            <strong>{transactions.length}</strong>
          </div>
          <div className="setting-row">
            <div>
              <strong>Total spending</strong>
              <p style={{ color: "var(--muted)", fontSize: "12px" }}>
                All recorded expenses
              </p>
            </div>
            <strong>{formatCurrency(totalSpend, settings.currency)}</strong>
          </div>
          <div className="setting-row">
            <div>
              <strong>Database &amp; Auth</strong>
              <p style={{ color: "var(--muted)", fontSize: "12px" }}>
                MongoDB Atlas · Firebase Auth
              </p>
            </div>
            <span
              className="status-badge"
              style={{ background: "#e9fbf3", color: "#15966a", padding: "6px 10px" }}
            >
              Active
            </span>
          </div>
        </section>
      </div>

      {toast.text && (
        <div className={`fe-toast${toast.error ? " error" : ""}`}>{toast.text}</div>
      )}
    </AppLayout>
  );
}
