import { useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { useAuth } from "../context/AuthContext";
import { useExpenses } from "../context/ExpenseContext";
import { CATEGORY_ICONS, formatCurrency } from "../utils/format";

const DONUT_PALETTE = [
  "#3f7ff4",
  "#32d9c1",
  "#9b7cff",
  "#f6a623",
  "#ef6b9b",
  "#35b7ff",
  "#8fd14f",
  "#7c8ca5",
];

export default function CategoriesPage() {
  const { user } = useAuth();
  const {
    transactions,
    categories,
    loading,
    settings,
    addCategory,
    editCategory,
    removeCategory,
    syncCategoriesFromTx,
  } = useExpenses();

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("amount");
  const [alert, setAlert] = useState({ type: "", msg: "" });
  const [syncing, setSyncing] = useState(false);

  const [catModal, setCatModal] = useState({
    open: false,
    id: "",
    name: "",
    icon: "",
    color: "#3f7ff4",
    monthlyLimit: "",
    description: "",
  });
  const [savingCat, setSavingCat] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingCat, setDeletingCat] = useState(false);

  function showAlert(msg, type = "success") {
    setAlert({ type, msg });
  }

  const entries = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      const key = (c.name || "").toLowerCase().trim();
      if (!key) return;
      map[key] = {
        id: c.id || c._id,
        name: c.name.trim(),
        icon: c.icon || CATEGORY_ICONS[c.name.trim()] || "✨",
        color: c.color || "#3f7ff4",
        description: c.description || "",
        monthlyLimit: typeof c.monthlyLimit === "number" ? c.monthlyLimit : 0,
        total: 0,
        count: 0,
        items: [],
        isPersisted: true,
      };
    });

    transactions.forEach((t) => {
      const name = (t.category || "Other").trim();
      const key = name.toLowerCase();
      if (!map[key]) {
        map[key] = {
          id: null,
          name,
          icon: CATEGORY_ICONS[name] || "✨",
          color: "#3f7ff4",
          description: "",
          monthlyLimit: 0,
          total: 0,
          count: 0,
          items: [],
          isPersisted: false,
        };
      }
      map[key].total += Number(t.amount || 0);
      map[key].count += 1;
      map[key].items.push(t);
    });

    return Object.values(map);
  }, [categories, transactions]);

  const grandTotal = useMemo(
    () => entries.reduce((sum, e) => sum + e.total, 0),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = entries.filter((e) => e.name.toLowerCase().includes(q));
    if (sortBy === "amount") list.sort((a, b) => b.total - a.total);
    else if (sortBy === "count") list.sort((a, b) => b.count - a.count);
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [entries, search, sortBy]);

  const topEntry = useMemo(() => {
    const active = entries.filter((e) => e.total > 0);
    return active.sort((a, b) => b.total - a.total)[0] || null;
  }, [entries]);

  const donutGradient = useMemo(() => {
    const active = entries
      .filter((e) => e.total > 0)
      .sort((a, b) => b.total - a.total);
    if (!grandTotal || active.length === 0) return "#142a4b";
    let acc = 0;
    const stops = active.map((e, idx) => {
      const start = (acc / grandTotal) * 100;
      acc += e.total;
      const end = (acc / grandTotal) * 100;
      const color = e.color || DONUT_PALETTE[idx % DONUT_PALETTE.length];
      return `${color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
    });
    return `conic-gradient(${stops.join(", ")})`;
  }, [entries, grandTotal]);

  async function handleSync() {
    setSyncing(true);
    try {
      const res = await syncCategoriesFromTx();
      const count = res?.initializedCount || 0;
      showAlert(
        `Sync completed: ${count} new category document${count === 1 ? "" : "s"} created in MongoDB Atlas.`,
        "success"
      );
    } catch (err) {
      showAlert(err.message || "Failed to sync categories.", "error");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSaveCategory(e) {
    e.preventDefault();
    if (!catModal.name.trim()) {
      return showAlert("Category name is required.", "error");
    }
    setSavingCat(true);
    try {
      const payload = {
        name: catModal.name.trim(),
        icon: catModal.icon.trim() || undefined,
        color: catModal.color || undefined,
        monthlyLimit: catModal.monthlyLimit !== "" ? Number(catModal.monthlyLimit) : 0,
        description: catModal.description.trim(),
      };
      if (catModal.id) {
        await editCategory(catModal.id, payload);
        showAlert(`Category '${payload.name}' updated in MongoDB Atlas.`, "success");
      } else {
        await addCategory(payload);
        showAlert(`Category '${payload.name}' created in MongoDB Atlas.`, "success");
      }
      setCatModal({
        open: false,
        id: "",
        name: "",
        icon: "",
        color: "#3f7ff4",
        monthlyLimit: "",
        description: "",
      });
    } catch (err) {
      showAlert(err.message || "Failed to save category.", "error");
    } finally {
      setSavingCat(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeletingCat(true);
    try {
      await removeCategory(deleteTarget.id);
      showAlert(
        "Category deleted from MongoDB Atlas. Associated transactions are preserved.",
        "success"
      );
      setDeleteTarget(null);
    } catch (err) {
      showAlert(err.message || "Failed to delete category.", "error");
    } finally {
      setDeletingCat(false);
    }
  }

  return (
    <AppLayout
      eyebrow="SPENDING BREAKDOWN"
      title="Categories"
      subtitle={`Track where ${user?.name || "your"} money goes by spending area.`}
      showDropdown={false}
    >
      <section className="category-summary">
        <div className="mini-stat">
          <div className="label">Total Spending</div>
          <div className="value">
            {loading ? "…" : formatCurrency(grandTotal, settings.currency)}
          </div>
          <div className="hint">Across all categories</div>
        </div>
        <div className="mini-stat">
          <div className="label">Top Category</div>
          <div className="value">{topEntry ? topEntry.name : "—"}</div>
          <div className="hint">
            {topEntry
              ? `${formatCurrency(topEntry.total, settings.currency)} spent`
              : "No data yet"}
          </div>
        </div>
        <div className="mini-stat">
          <div className="label">Categories Used</div>
          <div className="value">{entries.length}</div>
          <div className="hint">Active spending areas</div>
        </div>
        <div className="mini-stat">
          <div className="label">Average / Category</div>
          <div className="value">
            {formatCurrency(
              entries.length ? grandTotal / entries.length : 0,
              settings.currency
            )}
          </div>
          <div className="hint">Balanced view</div>
        </div>
      </section>

      <div className="category-toolbar">
        <input
          placeholder="Search category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="amount">Highest spending</option>
          <option value="count">Most transactions</option>
          <option value="name">A–Z</option>
        </select>
        <button
          type="button"
          className="btn-add-cat"
          onClick={() =>
            setCatModal({
              open: true,
              id: "",
              name: "",
              icon: "",
              color: "#3f7ff4",
              monthlyLimit: "",
              description: "",
            })
          }
        >
          <span>+</span> Add Category
        </button>
        <button
          type="button"
          className="btn-sync-cat"
          disabled={syncing}
          onClick={handleSync}
        >
          <span>{syncing ? "⏳" : "⚡"}</span>{" "}
          {syncing ? "Syncing…" : "Sync from Transactions"}
        </button>
      </div>

      {alert.msg && (
        <div
          className={`category-alert ${alert.type === "error" ? "alert-error" : "alert-success"}`}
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

      <section className="category-grid">
        {filtered.length === 0 ? (
          <div className="card empty-state" style={{ gridColumn: "1 / -1" }}>
            <div className="empty-icon">📊</div>
            <h3>{entries.length === 0 ? "No categories found" : "No matching category"}</h3>
            <p>
              {entries.length === 0
                ? "Click '+ Add Category' to create a persistent category, or 'Sync from Transactions' to import existing categories."
                : "Try another search term."}
            </p>
          </div>
        ) : (
          filtered.map((e) => {
            const pct = grandTotal ? (e.total / grandTotal) * 100 : 0;
            const topTx = [...e.items].sort((a, b) => b.amount - a.amount)[0];
            const descText = topTx?.description || e.description || "No description";
            const limitPct =
              e.monthlyLimit > 0 ? Math.min(100, (e.total / e.monthlyLimit) * 100) : 0;
            const limitColor =
              limitPct >= 100 ? "#ef4444" : limitPct > 80 ? "#f59e0b" : "#10b981";

            return (
              <article key={e.name} className="category-tile">
                <div className="tile-top">
                  <div
                    className="category-icon"
                    style={{
                      background: e.color ? `${e.color}22` : "#142e53",
                      borderColor: e.color || "#274d7c",
                    }}
                  >
                    {e.icon}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      className={`category-db-badge ${e.isPersisted ? "db-saved" : "db-implicit"}`}
                    >
                      {e.isPersisted ? "MongoDB Atlas" : "Transaction Only"}
                    </span>
                    <span className="category-percent">{pct.toFixed(1)}%</span>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: "12px",
                    gap: "8px",
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: "17px", color: "#f0f6ff" }}>{e.name}</h3>
                  {e.isPersisted ? (
                    <div className="category-tile-actions">
                      <button
                        type="button"
                        className="tile-action-btn edit-cat-btn"
                        onClick={() =>
                          setCatModal({
                            open: true,
                            id: e.id,
                            name: e.name,
                            icon: e.icon,
                            color: e.color || "#3f7ff4",
                            monthlyLimit: e.monthlyLimit || "",
                            description: e.description || "",
                          })
                        }
                      >
                        ✏️ Edit
                      </button>
                      <button
                        type="button"
                        className="tile-action-btn delete delete-cat-btn"
                        onClick={() => setDeleteTarget(e)}
                      >
                        🗑️
                      </button>
                    </div>
                  ) : (
                    <div className="category-tile-actions">
                      <button
                        type="button"
                        className="tile-action-btn save-implicit-btn"
                        onClick={async () => {
                          try {
                            await addCategory({ name: e.name, icon: e.icon });
                            showAlert(`Saved '${e.name}' to MongoDB Atlas.`, "success");
                          } catch (err) {
                            showAlert(err.message || "Failed to save category.", "error");
                          }
                        }}
                      >
                        💾 Save to DB
                      </button>
                    </div>
                  )}
                </div>

                <div className="category-count" style={{ marginTop: "4px" }}>
                  {e.count} transaction{e.count === 1 ? "" : "s"}
                </div>
                <div
                  className="category-total"
                  style={{ color: e.color || "#ffffff" }}
                >
                  {formatCurrency(e.total, settings.currency)}
                </div>

                <div className="category-progress">
                  <span
                    style={{
                      width: `${Math.max(3, pct)}%`,
                      background: `linear-gradient(90deg, ${e.color || "#477ff3"}, #32d9c1)`,
                    }}
                  />
                </div>

                {e.monthlyLimit > 0 && (
                  <div
                    className="category-limit-info"
                    style={{ marginTop: "10px", fontSize: "11px" }}
                  >
                    <span style={{ color: "#94a3b8" }}>
                      Limit: <strong>{formatCurrency(e.monthlyLimit, settings.currency)}</strong>
                    </span>
                    <span style={{ color: limitColor, fontWeight: 700 }}>
                      {limitPct.toFixed(0)}% used
                    </span>
                  </div>
                )}

                <div
                  className="category-desc"
                  style={{
                    marginTop: "10px",
                    padding: "6px 10px",
                    background: "rgba(255,255,255,0.04)",
                    borderRadius: "6px",
                    border: "1px solid rgba(255,255,255,0.08)",
                    fontSize: "12px",
                    color: "#94a3b8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                >
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      maxWidth: "75%",
                      color: "#e2e8f0",
                      fontWeight: 500,
                    }}
                  >
                    📝 {descText}
                  </span>
                  <span style={{ fontSize: "10px", color: "#64748b" }}>
                    {topTx ? "Top Expense" : "Detail"}
                  </span>
                </div>

                <div className="category-foot" style={{ marginTop: "8px" }}>
                  <span>Highest Expense Amount</span>
                  <strong>
                    {topTx ? formatCurrency(topTx.amount, settings.currency) : formatCurrency(0, settings.currency)}
                  </strong>
                </div>
              </article>
            );
          })
        )}
      </section>

      <section className="category-bottom">
        <div className="distribution-card">
          <div className="card-header">
            <div>
              <h2>Spending distribution</h2>
              <p>Share of your total spending by category.</p>
            </div>
          </div>
          <div className="distribution-row">
            <div className="donut" style={{ background: donutGradient }}>
              <div className="donut-hole">
                <strong>{formatCurrency(grandTotal, settings.currency)}</strong>
                <span>Total</span>
              </div>
            </div>
            <div className="legend">
              {entries.filter((e) => e.total > 0).length === 0 ? (
                <div className="empty-state">No spending data yet.</div>
              ) : (
                entries
                  .filter((e) => e.total > 0)
                  .sort((a, b) => b.total - a.total)
                  .map((e, idx) => (
                    <div key={e.name} className="legend-item">
                      <span
                        className="legend-dot"
                        style={{
                          background: e.color || DONUT_PALETTE[idx % DONUT_PALETTE.length],
                        }}
                      />
                      <span>{e.name}</span>
                      <strong>
                        {grandTotal ? ((e.total / grandTotal) * 100).toFixed(1) : 0}%
                      </strong>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        <div className="insight-card">
          <div className="card-header">
            <div>
              <h2>Category insights</h2>
              <p>Quick facts from your saved transactions.</p>
            </div>
          </div>
          <div className="insight-list">
            {entries.length === 0 ? (
              <div className="insight-item">
                <strong>Start tracking</strong>
                <p>Add expenses or create categories to generate insights automatically.</p>
              </div>
            ) : !topEntry ? (
              <div className="insight-item">
                <strong>📂 {entries.length} Categories Defined</strong>
                <p>
                  You have defined {entries.length} persistent categories in MongoDB Atlas.
                </p>
              </div>
            ) : (
              <>
                <div className="insight-item">
                  <strong>🏆 {topEntry.name} leads your spending</strong>
                  <p>
                    {formatCurrency(topEntry.total, settings.currency)} is{" "}
                    {((topEntry.total / grandTotal) * 100).toFixed(1)}% of your recorded
                    spending.
                  </p>
                </div>
                <div className="insight-item">
                  <strong>📦 {categories.length} Saved in MongoDB Atlas</strong>
                  <p>
                    Categories automatically synchronize whenever you add or edit
                    transactions.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {catModal.open && (
        <div
          className="transaction-modal show"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCatModal((s) => ({ ...s, open: false }));
          }}
        >
          <div className="transaction-modal-content">
            <div className="modal-header">
              <div>
                <span className="modal-label">MONGODB ATLAS CATEGORY</span>
                <h2>{catModal.id ? "Edit Category" : "Add Category"}</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setCatModal((s) => ({ ...s, open: false }))}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label>Category Name *</label>
                <input
                  type="text"
                  maxLength={60}
                  value={catModal.name}
                  onChange={(e) => setCatModal((s) => ({ ...s, name: e.target.value }))}
                  required
                />
              </div>
              <div style={{ display: "flex", gap: "12px" }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Icon / Emoji</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="e.g. ✈️"
                    value={catModal.icon}
                    onChange={(e) => setCatModal((s) => ({ ...s, icon: e.target.value }))}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Color</label>
                  <input
                    type="color"
                    value={catModal.color}
                    style={{ height: "42px", padding: "2px", width: "100%" }}
                    onChange={(e) => setCatModal((s) => ({ ...s, color: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Monthly Spending Limit (Optional)</label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={catModal.monthlyLimit}
                  onChange={(e) =>
                    setCatModal((s) => ({ ...s, monthlyLimit: e.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label>Description (Optional)</label>
                <input
                  type="text"
                  maxLength={200}
                  value={catModal.description}
                  onChange={(e) =>
                    setCatModal((s) => ({ ...s, description: e.target.value }))
                  }
                />
              </div>
              <div className="modal-buttons">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setCatModal((s) => ({ ...s, open: false }))}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-add-cat" disabled={savingCat}>
                  {savingCat ? "Saving…" : catModal.id ? "Update Category" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="transaction-modal show"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div className="transaction-modal-content">
            <div className="modal-header">
              <div>
                <span className="modal-label" style={{ color: "#ef4444" }}>
                  MONGODB ATLAS REMOVAL
                </span>
                <h2>Delete Category</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setDeleteTarget(null)}
              >
                &times;
              </button>
            </div>
            <p style={{ color: "#e2e8f0", fontSize: "14px", marginBottom: "12px" }}>
              Are you sure you want to delete &quot;{deleteTarget.name}&quot; from MongoDB Atlas?
            </p>
            <div
              style={{
                background: "rgba(59, 130, 246, 0.12)",
                border: "1px solid rgba(59, 130, 246, 0.3)",
                borderRadius: "10px",
                padding: "12px",
                fontSize: "12px",
                color: "#93c5fd",
                lineHeight: 1.5,
              }}
            >
              🛡️ Deleting this category removes only its category definition; all
              associated transactions remain preserved safely.
            </div>
            <div className="modal-buttons" style={{ marginTop: "18px" }}>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCat}
                style={{
                  background: "#ef4444",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "10px",
                  color: "#ffffff",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
                onClick={handleConfirmDelete}
              >
                {deletingCat ? "Deleting…" : "Delete Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
