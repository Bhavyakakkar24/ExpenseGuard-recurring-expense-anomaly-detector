import { useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import {
  TransactionDetailModal,
  TransactionFormModal,
} from "../components/TransactionModals";
import { useExpenses } from "../context/ExpenseContext";
import {
  ALLOWED_CATEGORIES,
  formatCurrency,
  formatDate,
  parseTransactionsCsv,
} from "../utils/format";

export default function TransactionsPage() {
  const {
    transactions,
    loading,
    settings,
    addExpense,
    editExpense,
    removeExpense,
    importExpensesBatch,
  } = useExpenses();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [riskFilter, setRiskFilter] = useState("all");
  const [formState, setFormState] = useState({ open: false, mode: "add", tx: null });
  const [detailTx, setDetailTx] = useState(null);
  const [toastMsg, setToastMsg] = useState({ text: "", error: false });

  function showToast(text, error = false) {
    setToastMsg({ text, error });
    setTimeout(() => setToastMsg({ text: "", error: false }), 2800);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return transactions.filter((t) => {
      const textOk =
        !q ||
        String(t.description || "").toLowerCase().includes(q) ||
        String(t.category || "").toLowerCase().includes(q);
      const catOk =
        categoryFilter === "All Categories" || t.category === categoryFilter;
      const isAnom = Boolean(t.anomalyMetadata?.isAnomaly);
      const riskOk =
        riskFilter === "all" ||
        (riskFilter === "anomaly" && isAnom) ||
        (riskFilter === "normal" && !isAnom);
      return textOk && catOk && riskOk;
    });
  }, [transactions, search, categoryFilter, riskFilter]);

  const totalSpend = useMemo(
    () => filtered.reduce((s, t) => s + Number(t.amount || 0), 0),
    [filtered]
  );
  const highestSpend = useMemo(
    () =>
      filtered.length
        ? Math.max(...filtered.map((t) => Number(t.amount || 0)))
        : 0,
    [filtered]
  );
  const anomalyTotal = useMemo(
    () => filtered.filter((t) => t.anomalyMetadata?.isAnomaly).length,
    [filtered]
  );

  async function handleSaveForm(payload) {
    if (formState.mode === "edit" && formState.tx) {
      await editExpense(formState.tx.id || formState.tx._id, payload);
      showToast("Transaction updated!");
    } else {
      await addExpense(payload);
      showToast("Transaction added to database!");
    }
  }

  async function handleDeleteRow(tx) {
    if (settings.confirmDelete && !window.confirm("Delete this transaction?")) return;
    try {
      await removeExpense(tx.id || tx._id);
      showToast("Transaction deleted.");
    } catch (err) {
      showToast(err.message || "Failed to delete transaction.", true);
    }
  }

  async function handleCsvUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const items = parseTransactionsCsv(await file.text());
      if (!items.length) return showToast("No valid rows found in CSV.", true);
      const res = await importExpensesBatch(items);
      showToast(`Imported ${res.count || items.length} transactions!`);
    } catch (err) {
      showToast(err.message || "Batch import failed.", true);
    }
  }

  return (
    <AppLayout
      title="Transactions"
      subtitle="View and manage all your expenses."
      headerActions={
        <div className="fe-inline-actions">
          <label className="view-btn" style={{ cursor: "pointer" }}>
            📄 Import CSV
            <input type="file" accept=".csv,text/csv" hidden onChange={handleCsvUpload} />
          </label>
          <button
            type="button"
            className="add-btn"
            style={{ width: "auto", padding: "10px 16px" }}
            onClick={() => setFormState({ open: true, mode: "add", tx: null })}
          >
            + Add Transaction
          </button>
        </div>
      }
    >
      <section className="stats">
        <div className="stat-card">
          <div className="stat-title">Showing Transactions</div>
          <div className="stat-value">{loading ? "…" : filtered.length}</div>
          <div className="stat-change">Out of {transactions.length} total</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Filtered Spend</div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(totalSpend, settings.currency)}
          </div>
          <div className="stat-change">Sum of matching expenses</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Highest Expense</div>
          <div className="stat-value">
            {loading ? "…" : formatCurrency(highestSpend, settings.currency)}
          </div>
          <div className="stat-change">Peak single item</div>
        </div>
        <div className="stat-card">
          <div className="stat-title">Flagged Anomalies</div>
          <div className="stat-value">{loading ? "…" : anomalyTotal}</div>
          <div className="stat-change warning">Requires review</div>
        </div>
      </section>

      <section className="transactions-card">
        <div className="transactions-controls" style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
          <div className="search-box" style={{ flex: "1 1 240px" }}>
            <input
              type="text"
              placeholder="Search description or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="filter-select"
            style={{ width: "auto", minWidth: "170px" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All Categories">All Categories</option>
            {ALLOWED_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="filter-select"
            style={{ width: "auto", minWidth: "150px" }}
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
          >
            <option value="all">All Risk Levels</option>
            <option value="anomaly">Anomalies Only</option>
            <option value="normal">Normal Only</option>
          </select>
          {(search || categoryFilter !== "All Categories" || riskFilter !== "all") && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSearch("");
                setCategoryFilter("All Categories");
                setRiskFilter("all");
              }}
            >
              Reset
            </button>
          )}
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
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#7892b0" }}>
                    {loading ? "Loading transactions..." : "No matching transactions found."}
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const meta = tx.anomalyMetadata || {};
                  const isAnom = Boolean(meta.isAnomaly);
                  const risk = (meta.riskLevel || "Normal").toUpperCase();
                  return (
                    <tr key={tx.id || tx._id}>
                      <td>{formatDate(tx.date)}</td>
                      <td>{tx.description}</td>
                      <td>{tx.category}</td>
                      <td>{formatCurrency(tx.amount, settings.currency)}</td>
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
                      <td>
                        <div className="fe-inline-actions">
                          <button
                            type="button"
                            className="view-btn"
                            onClick={() => setDetailTx(tx)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="view-btn edit-btn"
                            onClick={() =>
                              setFormState({ open: true, mode: "edit", tx })
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="delete-btn table-delete-btn"
                            onClick={() => handleDeleteRow(tx)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <TransactionFormModal
        open={formState.open}
        mode={formState.mode}
        initialTransaction={formState.tx}
        defaultCategory={settings.defaultCategory}
        currency={settings.currency}
        onClose={() => setFormState({ open: false, mode: "add", tx: null })}
        onSave={handleSaveForm}
      />

      <TransactionDetailModal
        transaction={detailTx}
        allTransactions={transactions}
        currency={settings.currency}
        confirmDelete={settings.confirmDelete}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => setFormState({ open: true, mode: "edit", tx })}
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
