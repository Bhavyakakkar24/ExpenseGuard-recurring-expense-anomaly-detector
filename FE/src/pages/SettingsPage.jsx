import { useState } from "react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useExpenses } from "../context/ExpenseContext";
import { api } from "../services/api";
import {
  ALLOWED_CATEGORIES,
  formatCurrency,
  getUserInitials,
  parseTransactionsCsv,
} from "../utils/format";

function Switch({ checked, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch${checked ? " on" : ""}`}
      onClick={onToggle}
    />
  );
}

export default function SettingsPage() {
  const { user, updateDisplayName } = useAuth();
  const {
    transactions,
    settings,
    updateSetting,
    toggleTheme,
    importExpensesBatch,
  } = useExpenses();

  const [activePanel, setActivePanel] = useState("account");
  const [nameInput, setNameInput] = useState(user?.name || "");
  const [currencyInput, setCurrencyInput] = useState(settings.currency);
  const [toast, setToast] = useState({ text: "", error: false });
  const [healthResult, setHealthResult] = useState(null);
  const [labOutput, setLabOutput] = useState("");

  function showToast(text, error = false) {
    setToast({ text, error });
    setTimeout(() => setToast({ text: "", error: false }), 2500);
  }

  async function handleSaveAccount() {
    try {
      if (nameInput.trim() && nameInput.trim() !== user?.name) {
        await updateDisplayName(nameInput.trim());
      }
      updateSetting("currency", currencyInput);
      showToast("Account & currency preferences saved.");
    } catch (err) {
      showToast(err.message || "Failed to update account profile.", true);
    }
  }

  async function handleImportCsv(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const items = parseTransactionsCsv(await file.text());
      if (!items.length) return showToast("No valid rows in CSV.", true);
      const res = await importExpensesBatch(items);
      showToast(`Imported ${res.count || items.length} transactions to MongoDB!`);
    } catch (err) {
      showToast(err.message || "CSV import failed.", true);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(transactions, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenseguard-transactions.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported transactions JSON.");
  }

  async function handleCheckHealth() {
    try {
      const res = await api.checkHealth();
      setHealthResult(res);
    } catch (err) {
      setHealthResult({ status: "error", error: err.message });
    }
  }

  function handleRunStatisticalLab() {
    const amounts = transactions.map((t) => Number(t.amount) || 0);
    const total = amounts.reduce((s, v) => s + v, 0);
    const average = amounts.length ? total / amounts.length : 0;
    const highest = amounts.length ? Math.max(...amounts) : 0;
    const flagged = transactions.filter((t) => t.anomalyMetadata?.isAnomaly).length;
    const categories = [...new Set(transactions.map((t) => t.category))].sort();
    setLabOutput(
      `Processed ${amounts.length} MongoDB records · Total ${formatCurrency(total, settings.currency)} · Flagged ${flagged} anomalies · Categories (${categories.length}): ${categories.join(", ") || "None"} · Avg ${formatCurrency(average, settings.currency)} · Peak ${formatCurrency(highest, settings.currency)}`
    );
  }

  const previewName = settings.showName ? user?.name || "My Account" : "User (Hidden)";
  const previewEmail = settings.showEmail
    ? user?.email || "Not signed in"
    : "••••@••••.com (Hidden)";
  const previewInitials = settings.showName
    ? getUserInitials(user?.name || "EG")
    : "EG";

  return (
    <AppLayout
      eyebrow="CONFIGURATION"
      title="Settings"
      subtitle="Manage preferences, notifications, security, and CE2 diagnostics."
      showDropdown={false}
    >
      <div className="settings-shell">
        <nav className="settings-nav">
          <div className="settings-nav-label">SETTINGS</div>
          {[
            ["account", "👤 Account"],
            ["preferences", "⚙ Preferences"],
            ["notifications", "🔔 Notifications"],
            ["security", "🛡 Security & Data"],
            ["evaluation", "⌘ Diagnostics Lab"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={activePanel === key ? "active" : ""}
              onClick={() => setActivePanel(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div>
          {activePanel === "account" && (
            <section className="settings-panel active">
              <div className="settings-section">
                <div className="settings-section-head">
                  <div>
                    <h2>Account profile</h2>
                    <p>
                      Display name is stored in Firebase Auth; currency is stored
                      locally in your browser.
                    </p>
                  </div>
                  <span className="settings-badge">PROFILE</span>
                </div>
                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label>FULL NAME</label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                    />
                  </div>
                  <div className="settings-field">
                    <label>EMAIL</label>
                    <input type="email" value={user?.email || ""} disabled />
                  </div>
                  <div className="settings-field">
                    <label>DEFAULT CURRENCY</label>
                    <select
                      value={currencyInput}
                      onChange={(e) => setCurrencyInput(e.target.value)}
                    >
                      <option value="INR">₹ INR — Indian Rupee</option>
                      <option value="USD">$ USD — US Dollar</option>
                      <option value="EUR">€ EUR — Euro</option>
                    </select>
                  </div>
                  <div className="settings-field">
                    <label>ROLE</label>
                    <input value="Personal Expense Manager" disabled />
                  </div>
                </div>
                <div className="settings-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setNameInput(user?.name || "");
                      setCurrencyInput(settings.currency);
                    }}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className="add-btn"
                    style={{ width: "auto", padding: "10px 17px" }}
                    onClick={handleSaveAccount}
                  >
                    Save profile
                  </button>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-head">
                  <div>
                    <h2>Profile visibility</h2>
                    <p>Choose what is displayed in your dashboard header.</p>
                  </div>
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Show your name in header</div>
                    <div className="settings-row-sub">
                      Displays your name beside the avatar.
                    </div>
                  </div>
                  <Switch
                    checked={settings.showName}
                    label="Show name"
                    onToggle={() => updateSetting("showName", !settings.showName)}
                  />
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Show account email</div>
                    <div className="settings-row-sub">
                      Displays your email inside the profile dropdown.
                    </div>
                  </div>
                  <Switch
                    checked={settings.showEmail}
                    label="Show email"
                    onToggle={() => updateSetting("showEmail", !settings.showEmail)}
                  />
                </div>

                <div
                  className="profile-visibility-preview"
                  style={{
                    marginTop: "15px",
                    padding: "14px 18px",
                    background: "var(--surface-2)",
                    border: "1px dashed var(--line)",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      background: "#2563eb",
                      color: "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: "bold",
                      fontSize: "14px",
                    }}
                  >
                    {previewInitials}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "14px" }}>
                      {previewName}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                      {previewEmail}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {activePanel === "preferences" && (
            <section className="settings-panel active">
              <div className="settings-section">
                <div className="settings-section-head">
                  <div>
                    <h2>Appearance &amp; behavior</h2>
                    <p>Local browser UI preferences.</p>
                  </div>
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Light theme</div>
                    <div className="settings-row-sub">
                      Switch between ExpenseGuard Dark Navy and Light mode.
                    </div>
                  </div>
                  <Switch
                    checked={settings.theme === "light"}
                    label="Light theme"
                    onToggle={toggleTheme}
                  />
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Compact mode</div>
                    <div className="settings-row-sub">Tighter card &amp; table spacing.</div>
                  </div>
                  <Switch
                    checked={settings.compactMode}
                    label="Compact mode"
                    onToggle={() =>
                      updateSetting("compactMode", !settings.compactMode)
                    }
                  />
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Reduce motion</div>
                    <div className="settings-row-sub">
                      Minimize transitions and hover animations.
                    </div>
                  </div>
                  <Switch
                    checked={settings.reduceMotion}
                    label="Reduce motion"
                    onToggle={() =>
                      updateSetting("reduceMotion", !settings.reduceMotion)
                    }
                  />
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Default transaction category</div>
                    <div className="settings-row-sub">
                      Pre-selected category in Add Transaction forms.
                    </div>
                  </div>
                  <select
                    className="filter-select"
                    style={{ width: "auto" }}
                    value={settings.defaultCategory}
                    onChange={(e) => updateSetting("defaultCategory", e.target.value)}
                  >
                    {ALLOWED_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          )}

          {activePanel === "notifications" && (
            <section className="settings-panel active">
              <div className="settings-section">
                <div className="settings-section-head">
                  <div>
                    <h2>Alert preferences</h2>
                    <p>Control how anomaly notices appear in the UI.</p>
                  </div>
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Show dashboard anomaly alerts</div>
                    <div className="settings-row-sub">
                      Displays the Anomaly Alerts section on the Dashboard.
                    </div>
                  </div>
                  <Switch
                    checked={settings.anomalyAlerts}
                    label="Anomaly alerts"
                    onToggle={() =>
                      updateSetting("anomalyAlerts", !settings.anomalyAlerts)
                    }
                  />
                </div>
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">Confirm before deleting</div>
                    <div className="settings-row-sub">
                      Prompt before permanently deleting a transaction.
                    </div>
                  </div>
                  <Switch
                    checked={settings.confirmDelete}
                    label="Confirm delete"
                    onToggle={() =>
                      updateSetting("confirmDelete", !settings.confirmDelete)
                    }
                  />
                </div>
              </div>
            </section>
          )}

          {activePanel === "security" && (
            <section className="settings-panel active">
              <div className="settings-section">
                <div className="settings-section-head">
                  <div>
                    <h2>Data import &amp; export</h2>
                    <p>Bulk import CSV into MongoDB or export your records as JSON.</p>
                  </div>
                </div>
                <div className="settings-actions" style={{ justifyContent: "flex-start" }}>
                  <label className="add-btn" style={{ width: "auto", padding: "10px 16px", cursor: "pointer" }}>
                    📄 Import CSV to MongoDB
                    <input type="file" accept=".csv,text/csv" hidden onChange={handleImportCsv} />
                  </label>
                  <button type="button" className="btn-secondary" onClick={handleExportJson}>
                    ↓ Export JSON ({transactions.length})
                  </button>
                </div>
              </div>
            </section>
          )}

          {activePanel === "evaluation" && (
            <section className="settings-panel active">
              <div className="settings-section">
                <div className="settings-section-head">
                  <div>
                    <h2>CE2 Backend &amp; Engine Diagnostics</h2>
                    <p>Verify live connectivity to Express, MongoDB Atlas, and Firebase Admin.</p>
                  </div>
                </div>
                <div className="settings-actions" style={{ justifyContent: "flex-start" }}>
                  <button
                    type="button"
                    className="add-btn"
                    style={{ width: "auto", padding: "10px 16px" }}
                    onClick={handleCheckHealth}
                  >
                    🩺 Check CE2 /api/health
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleRunStatisticalLab}
                  >
                    📐 Summarize Live Records
                  </button>
                </div>

                {healthResult && (
                  <pre className="fe-breakdown-pre">
                    {JSON.stringify(healthResult, null, 2)}
                  </pre>
                )}

                {labOutput && (
                  <div className="fe-status-banner info" style={{ marginTop: "14px" }}>
                    <span>{labOutput}</span>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {toast.text && (
        <div className={`fe-toast${toast.error ? " error" : ""}`}>{toast.text}</div>
      )}
    </AppLayout>
  );
}
