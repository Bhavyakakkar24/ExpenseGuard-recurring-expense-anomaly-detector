import { useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { useExpenses } from "../context/ExpenseContext";
import { ALLOWED_CATEGORIES, formatCurrency } from "../utils/format";

export default function BudgetsPage() {
  const { transactions, categories, settings, addCategory, editCategory } = useExpenses();

  const [selectedCategory, setSelectedCategory] = useState("Food");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState({ text: "", error: false });

  function showToast(text, error = false) {
    setToastMsg({ text, error });
    setTimeout(() => setToastMsg({ text: "", error: false }), 2600);
  }

  // Category budgets backed by CE2 Category.monthlyLimit
  const activeBudgets = useMemo(() => {
    return categories
      .filter((c) => Number(c.monthlyLimit || 0) > 0)
      .map((c) => {
        const spent = transactions
          .filter((t) => (t.category || "").toLowerCase() === (c.name || "").toLowerCase())
          .reduce((sum, t) => sum + Number(t.amount || 0), 0);
        const limit = Number(c.monthlyLimit);
        const pct = Math.min(100, limit ? (spent / limit) * 100 : 0);
        return { id: c.id || c._id, name: c.name, limit, spent, pct };
      });
  }, [categories, transactions]);

  async function handleSaveBudget(e) {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      return showToast("Enter a valid positive budget amount.", true);
    }

    setSaving(true);
    try {
      const existing = categories.find(
        (c) => (c.name || "").toLowerCase() === selectedCategory.toLowerCase()
      );
      if (existing) {
        await editCategory(existing.id || existing._id, { monthlyLimit: num });
      } else {
        await addCategory({ name: selectedCategory, monthlyLimit: num });
      }
      setAmount("");
      showToast(`Monthly limit saved for ${selectedCategory} via CE2 Categories API.`);
    } catch (err) {
      showToast(err.message || "Failed to save budget.", true);
    } finally {
      setSaving(false);
    }
  }

  async function handleClearBudget(budget) {
    try {
      await editCategory(budget.id, { monthlyLimit: 0 });
      showToast(`Removed monthly limit for ${budget.name}.`);
    } catch (err) {
      showToast(err.message || "Failed to remove budget.", true);
    }
  }

  const categoryChoices = useMemo(() => {
    const set = new Set(ALLOWED_CATEGORIES);
    categories.forEach((c) => set.add(c.name));
    return Array.from(set);
  }, [categories]);

  return (
    <AppLayout
      eyebrow="SPENDING LIMITS"
      title="Budgets"
      subtitle="Set monthly category limits and monitor spending against them."
      showDropdown={false}
    >
      <div className="fe-status-banner info">
        <span>
          ℹ CE2 provides per-category <code>monthlyLimit</code> persistence via{" "}
          <code>/api/categories</code> (no separate <code>/api/budgets</code> endpoint
          exists). Category limits below are stored directly in MongoDB Atlas.
        </span>
      </div>

      <section className="card" style={{ marginBottom: "16px" }}>
        <div className="card-header">
          <div>
            <h2>Create or update a category budget</h2>
            <p>Persisted to each category&apos;s monthlyLimit in MongoDB Atlas.</p>
          </div>
        </div>
        <form onSubmit={handleSaveBudget}>
          <div className="settings-form-grid">
            <div className="settings-field">
              <label>CATEGORY</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categoryChoices.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="settings-field">
              <label>MONTHLY LIMIT</label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="settings-actions">
            <button
              type="submit"
              className="add-btn"
              disabled={saving}
              style={{ width: "auto", padding: "10px 16px" }}
            >
              {saving ? "Saving…" : "＋ Save budget"}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Budget health</h2>
            <p>Current MongoDB spending compared with your category limits.</p>
          </div>
        </div>

        {activeBudgets.length === 0 ? (
          <div className="empty-state">
            <strong>No budgets yet</strong>
            <p>Create your first category budget above.</p>
          </div>
        ) : (
          activeBudgets.map((b) => {
            const color =
              b.pct >= 100 ? "#fb7185" : b.pct >= 80 ? "#f6b84a" : "#27d3bd";
            return (
              <div key={b.id} className="settings-row">
                <div style={{ flex: 1 }}>
                  <div className="settings-row-title">{b.name}</div>
                  <div className="settings-row-sub">
                    {formatCurrency(b.spent, settings.currency)} spent of{" "}
                    {formatCurrency(b.limit, settings.currency)}
                  </div>
                  <div className="progress" style={{ marginTop: "8px" }}>
                    <div
                      className="progress-bar"
                      style={{ width: `${b.pct}%`, background: `${color}` }}
                    />
                  </div>
                </div>
                <div className="settings-control">
                  <strong style={{ color }}>{b.pct.toFixed(0)}%</strong>
                  <button
                    type="button"
                    className="btn-danger"
                    style={{ padding: "7px 10px" }}
                    title="Clear budget limit"
                    onClick={() => handleClearBudget(b)}
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      {toastMsg.text && (
        <div className={`fe-toast${toastMsg.error ? " error" : ""}`}>
          {toastMsg.text}
        </div>
      )}
    </AppLayout>
  );
}
