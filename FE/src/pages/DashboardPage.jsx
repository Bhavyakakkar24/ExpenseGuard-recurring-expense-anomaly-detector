import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { TransactionDetailModal } from "../components/TransactionModals";
import { useExpenses } from "../context/ExpenseContext";
import {
  ALLOWED_CATEGORIES,
  formatCurrency,
  formatDate,
  getCurrencySymbol,
  parseTransactionsCsv,
} from "../utils/format";

export default function DashboardPage() {
  const {
    transactions,
    anomalies,
    loading,
    settings,
    addExpense,
    removeExpense,
    importExpensesBatch,
  } = useExpenses();

  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState(settings.defaultCategory || "Food");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState({ text: "", error: false });
  const [selectedTx, setSelectedTx] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  function showToast(text, error = false) {
    setToastMsg({ text, error });
    setTimeout(() => setToastMsg({ text: "", error: false }), 2800);
  }

  const totalSpending = useMemo(
    () => transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions]
  );

  const avgExpense = transactions.length ? totalSpending / transactions.length : 0;

  const categoryTotals = useMemo(() => {
    const map = {};
    transactions.forEach((t) => {
      const cat = t.category || "Other";
      map[cat] = (map[cat] || 0) + Number(t.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  const activeAnomalies = useMemo(() => {
    const persistedMap = new Map(
      anomalies.map((a) => [String(a.transactionId || a.id), a])
    );
    return transactions.filter((t) => {
      const id = String(t.id || t._id);
      const a = persistedMap.get(id);
      if (a) return a.status !== "dismissed";
      return Boolean(t.anomalyMetadata?.isAnomaly);
    });
  }, [transactions, anomalies]);

  async function handleAddSubmit(e) {
    e.preventDefault();
    const parsedAmt = Number(amount);
    if (!date || !description.trim() || !Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      return showToast("Enter a valid date, description, and positive amount.", true);
    }

    setSubmitting(true);
    try {
      await addExpense({
        date,
        category,
        description: description.trim(),
        amount: Number(parsedAmt.toFixed(2)),
      });
      setDescription("");
      setAmount("");
      showToast("Expense saved to MongoDB Atlas!");
    } catch (err) {
      showToast(err.message || "Failed to add expense.", true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCsvFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const items = parseTransactionsCsv(text);
      if (items.length === 0) {
        return showToast("No valid rows found in CSV file.", true);
      }
      const res = await importExpensesBatch(items);
      showToast(`Imported ${res.count || items.length} transactions!`);
    } catch (err) {
      showToast(err.message || "CSV import failed.", true);
    }
  }

  const recentTransactions = transactions.slice(0, 10);

  return (
    <AppLayout
      title="Expense Dashboard"
      subtitle="Monitor your spending and detect unusual expenses."
    >
      <section className="stats">
        <div className="stat-card">
          <div className="stat-top">
            <div className="statpr-title">Total Spending</div>
            <div className="stat-icon">{getCurrencySymbol(settings.currency)}</div>
          </div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(totalSpending, settings.currency)}
          </div>
          <div className="stat-change">Your total recorded expenses</div>
        </div>

        <Link to="/transactions" className="stat-card stat-card-link">
          <div className="stat-top">
            <div className="stat-title">Transactions</div>
            <div className="stat-icon">#</div>
          </div>
          <div className="stat-value">{loading ? "…" : transactions.length}</div>
          <div className="stat-change">Total recorded transactions</div>
        </Link>

        <Link to="/anomalies" className="stat-card stat-card-link">
          <div className="stat-top">
            <div className="stat-title">Anomalies Detected</div>
            <div className="stat-icon">⚠</div>
          </div>
          <div className="stat-value">{loading ? "…" : activeAnomalies.length}</div>
          <div className="stat-change warning">
            {activeAnomalies.length > 0
              ? `${activeAnomalies.length} unusual expense${activeAnomalies.length > 1 ? "s" : ""}`
              : "No anomalies detected"}
          </div>
        </Link>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-title">Average Expense</div>
            <div className="stat-icon">{getCurrencySymbol(settings.currency)}</div>
          </div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(avgExpense, settings.currency)}
          </div>
          <div className="stat-change">Per transaction</div>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2>Add Transaction</h2>
              <p>Enter a new expense manually.</p>
            </div>
          </div>

          <form onSubmit={handleAddSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                >
                  {ALLOWED_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Description</label>
              <input
                type="text"
                placeholder="e.g. Zomato, Uber, Netflix"
                value={description}
                maxLength={200}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Amount</label>
              <div className="amount-input">
                <span className="rupee">{getCurrencySymbol(settings.currency)}</span>
                <input
                  type="number"
                  placeholder="Enter amount"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="add-btn" disabled={submitting}>
              {submitting ? "Saving..." : "+ Add Expense"}
            </button>
          </form>

          <div
            className={`upload-box${dragOver ? " dragover" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleCsvFile(e.dataTransfer?.files?.[0]);
            }}
          >
            <div className="upload-icon">📄</div>
            <p>Import transactions from CSV</p>
            <p>
              <label htmlFor="dashboardCsvFile" className="csv-label">
                Choose CSV file
              </label>{" "}
              or drag and drop
            </p>
            <input
              id="dashboardCsvFile"
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                handleCsvFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <Link to="/categories" className="card category-card-link">
          <div className="card-header">
            <div>
              <h2>Spending by Category</h2>
              <p>Your current spending distribution.</p>
            </div>
          </div>

          {categoryTotals.length === 0 ? (
            <div className="no-anomalies-message">
              No category spending yet. Add an expense to see breakdown.
            </div>
          ) : (
            categoryTotals.slice(0, 6).map(([cat, amt]) => {
              const pct = totalSpending ? (amt / totalSpending) * 100 : 0;
              return (
                <div key={cat} className="category">
                  <div className="category-top">
                    <span className="category-name">{cat}</span>
                    <span className="category-amount">
                      {formatCurrency(amt, settings.currency)} · {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="progress">
                    <div className="progress-bar" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </Link>
      </section>

      <section className="card anomaly-section">
        <div className="card-header">
          <div>
            <h2>⚠ Anomaly Alerts</h2>
            <p>
              Transactions that differ significantly from your normal spending.
            </p>
          </div>
          <Link to="/anomalies" className="view-btn">
            Open Anomaly Center →
          </Link>
        </div>

        {activeAnomalies.length === 0 ? (
          <div className="no-anomalies-message">
            ✓ All transactions look normal right now.
          </div>
        ) : (
          activeAnomalies.slice(0, 4).map((t) => {
            const meta = t.anomalyMetadata || {};
            const risk = (meta.riskLevel || "Medium").toUpperCase();
            return (
              <div
                key={t.id || t._id}
                className="anomaly-box"
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedTx(t)}
              >
                <div className="anomaly-top">
                  <span className="anomaly-title">
                    {risk === "HIGH" ? "🚨" : "⚠"} {t.description} ({t.category})
                  </span>
                  <span className="anomaly-amount">
                    {formatCurrency(t.amount, settings.currency)}
                  </span>
                </div>
                <div className="anomaly-info">
                  <span>{formatDate(t.date)}</span>
                  <span>
                    Z-Score: {Number(meta.zScore || 0).toFixed(2)} · Ratio:{" "}
                    {Number(meta.patternRatio || 1).toFixed(2)}×
                  </span>
                </div>
              </div>
            );
          })
        )}
      </section>

      <section className="transactions-card">
        <div className="card-header">
          <div>
            <h2>Recent Transactions</h2>
            <p>Your latest recorded expenses.</p>
          </div>
          <Link to="/transactions" className="view-btn">
            View All →
          </Link>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>DATE</th>
                <th>DESCRIPTION</th>
                <th>CATEGORY</th>
                <th>AMOUNT</th>
                <th>Z-SCORE</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "28px", color: "#7892b0" }}>
                    {loading ? "Loading transactions..." : "No transactions recorded yet."}
                  </td>
                </tr>
              ) : (
                recentTransactions.map((t) => {
                  const meta = t.anomalyMetadata || {};
                  const isAnom = Boolean(meta.isAnomaly);
                  const risk = (meta.riskLevel || "Normal").toUpperCase();
                  return (
                    <tr
                      key={t.id || t._id}
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedTx(t)}
                    >
                      <td>{formatDate(t.date)}</td>
                      <td>{t.description}</td>
                      <td>{t.category}</td>
                      <td>{formatCurrency(t.amount, settings.currency)}</td>
                      <td>{Number(meta.zScore || 0).toFixed(2)}</td>
                      <td>
                        <span
                          className={
                            isAnom
                              ? risk === "HIGH"
                                ? "status-anomaly"
                                : "status-badge medium"
                              : "status-normal"
                          }
                        >
                          {isAnom ? `${risk} RISK` : "Normal"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <TransactionDetailModal
        transaction={selectedTx}
        allTransactions={transactions}
        currency={settings.currency}
        confirmDelete={settings.confirmDelete}
        onClose={() => setSelectedTx(null)}
        onDelete={removeExpense}
      />

      {toastMsg.text && (
        <div className={`fe-toast${toastMsg.error ? " error" : ""}`}>
          {toastMsg.text}
        </div>
      )}
    </AppLayout>
  );
}
