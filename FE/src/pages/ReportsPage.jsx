import { useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { useExpenses } from "../context/ExpenseContext";
import { formatCurrency, formatDate } from "../utils/format";

export default function ReportsPage() {
  const { transactions, loading, settings } = useExpenses();
  const [toast, setToast] = useState("");

  const stats = useMemo(() => {
    const amounts = transactions.map((t) => Number(t.amount) || 0);
    const total = amounts.reduce((s, n) => s + n, 0);
    const avg = amounts.length ? total / amounts.length : 0;
    const high = amounts.length ? Math.max(...amounts) : 0;

    const byCat = {};
    const byMonth = {};
    transactions.forEach((t) => {
      const cat = t.category || "Other";
      byCat[cat] = (byCat[cat] || 0) + Number(t.amount || 0);
      const monthKey = (t.date || "").slice(0, 7) || "Unknown";
      byMonth[monthKey] = (byMonth[monthKey] || 0) + Number(t.amount || 0);
    });

    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const months = Object.entries(byMonth).sort().reverse();
    const topTransactions = [...transactions]
      .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
      .slice(0, 5);

    return { total, avg, high, cats, months, topTransactions };
  }, [transactions]);

  function handleExport() {
    const lines = [
      "ExpenseGuard Report",
      `Generated,${new Date().toISOString()}`,
      `Total Spending,${formatCurrency(stats.total, settings.currency)}`,
      `Average,${formatCurrency(stats.avg, settings.currency)}`,
      `Top Category,${stats.cats[0]?.[0] || "—"}`,
      `Highest Expense,${formatCurrency(stats.high, settings.currency)}`,
      "",
      "Category Breakdown:",
      ...stats.cats.map(
        ([c, v]) => `  ${c}: ${formatCurrency(v, settings.currency)}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenseguard-report.txt";
    a.click();
    URL.revokeObjectURL(url);
    setToast("Report exported");
    setTimeout(() => setToast(""), 2400);
  }

  return (
    <AppLayout
      eyebrow="SPENDING INTELLIGENCE"
      title="Reports"
      subtitle="Turn your saved transactions into a quick financial summary."
      showDropdown={false}
      headerActions={
        <button
          type="button"
          className="add-btn"
          style={{ width: "auto", padding: "10px 15px" }}
          onClick={handleExport}
        >
          ↓ Export report
        </button>
      }
    >
      <section className="stats">
        <div className="stat-card">
          <div className="stat-title">TOTAL SPENDING</div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(stats.total, settings.currency)}
          </div>
          <div className="stat-change">All recorded expenses</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">AVERAGE</div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(stats.avg, settings.currency)}
          </div>
          <div className="stat-change">Per transaction</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">TOP CATEGORY</div>
          <div className="stat-value">{stats.cats[0]?.[0] || "—"}</div>
          <div className="stat-change">Highest share</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">HIGH VALUE</div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(stats.high, settings.currency)}
          </div>
          <div className="stat-change">Largest transaction</div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Category performance</h2>
              <p>Where your money is going.</p>
            </div>
          </div>
          {stats.cats.length === 0 ? (
            <div className="empty-state">No transactions yet.</div>
          ) : (
            stats.cats.map(([c, v]) => {
              const pct = stats.total ? (v / stats.total) * 100 : 0;
              return (
                <div key={c} className="category">
                  <div className="category-top">
                    <span className="category-name">{c}</span>
                    <span className="category-amount">
                      {formatCurrency(v, settings.currency)} · {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="progress">
                    <div className="progress-bar" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2>Top transactions</h2>
              <p>Your five largest expenses.</p>
            </div>
          </div>
          {stats.topTransactions.length === 0 ? (
            <div className="empty-state">No transactions yet.</div>
          ) : (
            stats.topTransactions.map((t, i) => (
              <div key={t.id || t._id || i} className="security-item">
                <div className="security-icon">{i + 1}</div>
                <div>
                  <strong>{t.description || "Expense"}</strong>
                  <span>
                    {t.category} · {formatDate(t.date)}
                  </span>
                </div>
                <strong style={{ marginLeft: "auto" }}>
                  {formatCurrency(t.amount, settings.currency)}
                </strong>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Monthly summary</h2>
            <p>Spending aggregated by calendar month.</p>
          </div>
        </div>
        {stats.months.length === 0 ? (
          <div className="empty-state">Add a transaction to generate a report.</div>
        ) : (
          stats.months.map(([m, v]) => (
            <div key={m} className="settings-row">
              <div>
                <div className="settings-row-title">{m}</div>
                <div className="settings-row-sub">Recorded spending for this month</div>
              </div>
              <strong>{formatCurrency(v, settings.currency)}</strong>
            </div>
          ))
        )}
      </section>

      {toast && <div className="fe-toast">{toast}</div>}
    </AppLayout>
  );
}
