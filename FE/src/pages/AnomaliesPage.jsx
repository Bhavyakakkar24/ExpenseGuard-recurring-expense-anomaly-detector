import { useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { useExpenses } from "../context/ExpenseContext";
import { formatCurrency, formatDate } from "../utils/format";
import { computeAnomalyBreakdown } from "../utils/anomalyMath";

export default function AnomaliesPage() {
  const {
    transactions,
    anomalies,
    loading,
    settings,
    addExpense,
    runAnomalyDetection,
    changeAnomalyStatus,
  } = useExpenses();

  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("amount");
  const [syncing, setSyncing] = useState(false);
  const [addingDemo, setAddingDemo] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [alert, setAlert] = useState({ type: "", msg: "" });
  const [breakdownTarget, setBreakdownTarget] = useState(null);

  const normalizedAnomalies = useMemo(
    () =>
      anomalies.map((a) => ({
        ...a,
        id: a.id || a._id,
        risk: (a.severity || a.riskLevel || a.risk || "medium").toLowerCase(),
        riskLevel: (a.severity || a.riskLevel || a.risk || "medium").toUpperCase(),
        zScore: Number(a.score !== undefined ? a.score : a.zScore || 0),
        patternRatio: Number(a.patternRatio || a.ratio || 1),
        status: (a.status || "new").toLowerCase(),
      })),
    [anomalies]
  );

  const stats = useMemo(() => {
    const activeFlags = normalizedAnomalies.filter((a) => a.status !== "dismissed");
    const totalTxSpend = transactions.reduce((s, t) => s + Number(t.amount || 0), 0);
    const anomalySpend = activeFlags.reduce((s, a) => s + Number(a.amount || 0), 0);
    const highest = [...activeFlags].sort((a, b) => b.amount - a.amount)[0] || null;
    const peakZ = [...activeFlags].sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore))[0] || null;
    const riskPct = totalTxSpend
      ? Math.min(100, Math.round((anomalySpend / totalTxSpend) * 100))
      : 0;
    const spendShare = totalTxSpend ? Math.round((anomalySpend / totalTxSpend) * 100) : 0;

    let headline = "Spending looks healthy";
    let summary = "Your transactions stay close to your usual spending pattern.";
    if (activeFlags.some((f) => f.risk === "high")) {
      headline = "High-risk anomalies need attention";
      summary = `${activeFlags.length} unusual expense${activeFlags.length > 1 ? "s" : ""} crossed your statistical threshold.`;
    } else if (activeFlags.length > 0) {
      headline = "Medium spending deviations found";
      summary = `${activeFlags.length} expense${activeFlags.length > 1 ? "s" : ""} stood out compared with your history.`;
    }

    return {
      activeCount: activeFlags.length,
      highest,
      peakZ,
      anomalySpend,
      riskPct,
      spendShare,
      headline,
      summary,
    };
  }, [normalizedAnomalies, transactions]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = normalizedAnomalies.filter((t) => {
      const textOk =
        !q ||
        `${t.description || ""} ${t.category || ""}`.toLowerCase().includes(q);
      const riskOk = riskFilter === "all" || t.risk === riskFilter;
      const statusOk = statusFilter === "all" || t.status === statusFilter;
      return textOk && riskOk && statusOk;
    });

    if (sortBy === "amount") list.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));
    else if (sortBy === "zscore") {
      list.sort((a, b) => Math.abs(Number(b.zScore || 0)) - Math.abs(Number(a.zScore || 0)));
    } else {
      list.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    }
    return list;
  }, [normalizedAnomalies, search, riskFilter, statusFilter, sortBy]);

  async function handleDetectSync() {
    setSyncing(true);
    try {
      const synced = await runAnomalyDetection();
      setAlert({
        type: "success",
        msg: `Detection complete: ${synced.length} anomal${synced.length === 1 ? "y" : "ies"} persisted to MongoDB Atlas!`,
      });
    } catch (err) {
      setAlert({ type: "error", msg: err.message || "Failed to run anomaly detection." });
    } finally {
      setSyncing(false);
    }
  }

  async function handleDemoAlert() {
    setAddingDemo(true);
    try {
      await addExpense({
        date: new Date().toISOString().slice(0, 10),
        category: "Food",
        description: "Premium dining — demo alert",
        amount: 12500,
      });
      await runAnomalyDetection();
      setAlert({ type: "success", msg: "Demo alert created and saved to MongoDB Atlas!" });
    } catch (err) {
      setAlert({ type: "error", msg: err.message || "Could not add demo alert." });
    } finally {
      setAddingDemo(false);
    }
  }

  async function handleStatusMutation(id, status, label) {
    setBusyId(id);
    try {
      await changeAnomalyStatus(id, status);
      setAlert({ type: "success", msg: label });
    } catch (err) {
      setAlert({ type: "error", msg: err.message || "Failed to update status." });
    } finally {
      setBusyId("");
    }
  }

  const breakdown = breakdownTarget
    ? computeAnomalyBreakdown(breakdownTarget, transactions)
    : null;

  return (
    <AppLayout
      eyebrow="SMART RISK MONITOR"
      title="Anomaly Center"
      subtitle="Find unusual expenses before they become spending surprises."
      showDropdown={false}
    >
      <div className="anomaly-page">
        <section className="risk-hero">
          <div>
            <div className="eyebrow">CURRENT RISK STATUS</div>
            <h2>{loading ? "Checking your spending..." : stats.headline}</h2>
            <p>{stats.summary}</p>
          </div>
          <div className="risk-meter">
            <div className="label">
              <span>Portfolio risk</span>
              <strong>{stats.riskPct}%</strong>
            </div>
            <div className="meter">
              <span style={{ width: `${Math.max(4, stats.riskPct)}%` }} />
            </div>
          </div>
        </section>

        <section className="stats">
          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-title">Flagged Expenses</div>
              <div className="stat-icon">⚠</div>
            </div>
            <div className="stat-value">{stats.activeCount}</div>
            <div className="stat-change warning">
              {stats.activeCount ? "Review recommended" : "All clear"}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-title">Highest Flag</div>
              <div className="stat-icon">₹</div>
            </div>
            <div className="stat-value">
              {formatCurrency(stats.highest?.amount || 0, settings.currency)}
            </div>
            <div className="stat-change">
              {stats.highest?.description || "No unusual expense"}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-title">Peak Z-Score</div>
              <div className="stat-icon">↑</div>
            </div>
            <div className="stat-value">
              {stats.peakZ ? Math.abs(stats.peakZ.zScore).toFixed(2) : "0.00"}
            </div>
            <div className="stat-change">
              {stats.peakZ
                ? `${stats.peakZ.riskLevel} deviation`
                : "Normal range"}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-title">Risk Spend</div>
              <div className="stat-icon">₹</div>
            </div>
            <div className="stat-value">
              {formatCurrency(stats.anomalySpend, settings.currency)}
            </div>
            <div className="stat-change">{stats.spendShare}% of total spending</div>
          </div>
        </section>

        <section className="card anomaly-section">
          <div className="card-header">
            <div>
              <h2>⚠ Detected anomalies</h2>
              <p>Filter the transactions that need your attention.</p>
            </div>
          </div>

          {alert.msg && (
            <div
              className={`anomaly-alert ${alert.type === "error" ? "alert-error" : "alert-success"}`}
              role="alert"
            >
              <span>{alert.msg}</span>
              <button
                type="button"
                className="alert-close"
                onClick={() => setAlert({ type: "", msg: "" })}
              >
                &times;
              </button>
            </div>
          )}

          <div className="anomaly-controls">
            <input
              placeholder="Search description or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="anomaly-severity-group" role="group" aria-label="Filter by risk severity">
              {["all", "high", "medium"].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`filter-btn${riskFilter === r ? " active" : ""}`}
                  onClick={() => setRiskFilter(r)}
                >
                  {r === "all" ? "All" : r === "high" ? "High" : "Medium"}
                </button>
              ))}
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="dismissed">Dismissed</option>
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="amount">Highest amount</option>
              <option value="zscore">Highest z-score</option>
              <option value="recent">Most recent</option>
            </select>
            <div className="anomaly-toolbar-actions">
              <button
                type="button"
                className="sync-anomalies-btn"
                disabled={syncing}
                onClick={handleDetectSync}
              >
                {syncing ? "⏳ Detecting…" : "⚡ Detect & Sync"}
              </button>
              <button
                type="button"
                className="demo-btn"
                disabled={addingDemo}
                onClick={handleDemoAlert}
              >
                {addingDemo ? "Adding…" : "＋ Add demo alert"}
              </button>
            </div>
          </div>

          <div className="detected-anomalies-list">
            {filtered.length === 0 ? (
              <div className="no-anomalies">
                <div className="no-anomalies-icon">✓</div>
                <h3>
                  {normalizedAnomalies.length === 0
                    ? "No anomalies detected"
                    : "No matching alerts"}
                </h3>
                <p>
                  {normalizedAnomalies.length === 0
                    ? "Your transactions are currently within a normal spending pattern."
                    : "Try another search, risk level, or review status filter."}
                </p>
              </div>
            ) : (
              filtered.map((t) => {
                const reason =
                  t.detectionReason ||
                  computeAnomalyBreakdown(t, transactions).reason;
                const isBusy = busyId === t.id;

                return (
                  <article key={t.id} className={`detected-anomaly-card ${t.risk}`}>
                    <div className="anomaly-card-header">
                      <div>
                        <h3>
                          {t.risk === "high" ? "🚨 High-risk" : "⚠ Medium-risk"} ·{" "}
                          {t.category}
                        </h3>
                        <p>{t.description || "Untitled expense"}</p>
                        <div className="anomaly-card-badges">
                          <span className={`risk-badge ${t.risk}`}>
                            {t.risk.toUpperCase()} RISK
                          </span>
                          <span className="anomaly-db-badge">MongoDB Atlas</span>
                          <span className={`status-badge ${t.status}`}>{t.status}</span>
                        </div>
                      </div>
                      <strong className="anomaly-card-amount">
                        {formatCurrency(t.amount, settings.currency)}
                      </strong>
                    </div>

                    <div className="anomaly-card-info">
                      <span>📅 {formatDate(t.date)}</span>
                      <span>Category: {t.category}</span>
                      <span className="z-score">Z-Score: {t.zScore.toFixed(2)}</span>
                      <span>Pattern ratio: {t.patternRatio.toFixed(2)}×</span>
                      <span>
                        Review Status:{" "}
                        <strong style={{ color: "#e2e8f0" }}>
                          {t.status.toUpperCase()}
                        </strong>
                      </span>
                    </div>

                    <div className="anomaly-reason">
                      <strong>Why was it flagged?</strong>
                      <p>{reason}</p>
                    </div>

                    <div className="anomaly-card-footer">
                      <button
                        type="button"
                        className="view-transaction-btn"
                        onClick={() => setBreakdownTarget(t)}
                      >
                        View calculation breakdown →
                      </button>
                      <div className="anomaly-actions">
                        {t.status !== "reviewed" && (
                          <button
                            type="button"
                            className="status-btn review-btn"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusMutation(
                                t.id,
                                "reviewed",
                                "Anomaly marked as 'reviewed' in MongoDB Atlas!"
                              )
                            }
                          >
                            ✓ Mark Reviewed
                          </button>
                        )}
                        {t.status !== "dismissed" && (
                          <button
                            type="button"
                            className="status-btn dismiss-btn"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusMutation(
                                t.id,
                                "dismissed",
                                "Anomaly dismissed in MongoDB Atlas! (Transaction preserved)"
                              )
                            }
                          >
                            ✕ Dismiss
                          </button>
                        )}
                        {t.status !== "new" && (
                          <button
                            type="button"
                            className="status-btn reopen-btn"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusMutation(
                                t.id,
                                "new",
                                "Anomaly reopened as 'new' in MongoDB Atlas!"
                              )
                            }
                          >
                            ↺ Reopen
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2>How ExpenseGuard decides</h2>
              <p>Statistical Z-score and category spending baseline criteria.</p>
            </div>
          </div>
          <div className="anomaly-explainer">
            <div className="detect-card">
              <div className="detect-num">1</div>
              <strong>Group by category</strong>
              <p>Transactions are grouped by spending category against your history.</p>
            </div>
            <div className="detect-card">
              <div className="detect-num">2</div>
              <strong>Calculate average</strong>
              <p>Mean (μ) and standard deviation (σ) establish the category baseline.</p>
            </div>
            <div className="detect-card">
              <div className="detect-num">3</div>
              <strong>Measure unusualness</strong>
              <p>Z-score = (X − μ) / σ and Pattern Ratio = X / μ quantify divergence.</p>
            </div>
            <div className="detect-card">
              <div className="detect-num">4</div>
              <strong>Assign risk</strong>
              <p>High (|Z| ≥ 2.6 or R ≥ 3.0) and Medium (|Z| ≥ 1.8 or R ≥ 1.6) alerts persist in MongoDB.</p>
            </div>
          </div>
        </section>
      </div>

      {breakdownTarget && breakdown && (
        <div
          className="transaction-modal show"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBreakdownTarget(null);
          }}
        >
          <div className="transaction-modal-content">
            <div className="modal-header">
              <div>
                <span className="modal-label">CALCULATION BREAKDOWN</span>
                <h2>{breakdownTarget.description || "Anomaly Detail"}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setBreakdownTarget(null)}
              >
                ×
              </button>
            </div>
            <pre className="fe-breakdown-pre">
              {[
                `Category:          ${breakdown.category}`,
                `Amount (X):        ${formatCurrency(breakdownTarget.amount, settings.currency)}`,
                `Date:              ${formatDate(breakdownTarget.date)}`,
                `Risk Level:        ${breakdown.riskLevel} RISK`,
                `Review State:      ${(breakdownTarget.status || "new").toUpperCase()}`,
                ``,
                `Category History:  ${breakdown.historyCount} transaction(s)`,
                `Category Mean (μ): ${formatCurrency(breakdown.categoryMean, settings.currency)}`,
                `Std Dev (σ):       ${formatCurrency(breakdown.stdDev, settings.currency)}`,
                `Deviation (X - μ): ${formatCurrency(breakdown.deviation, settings.currency)}`,
                `Z-Score:           ${breakdown.zScore.toFixed(2)}`,
                `Pattern Ratio:     ${breakdown.patternRatio.toFixed(2)}×`,
                ``,
                `Reason: ${breakdown.reason}`,
              ].join("\n")}
            </pre>
            <div className="modal-footer">
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setBreakdownTarget(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
