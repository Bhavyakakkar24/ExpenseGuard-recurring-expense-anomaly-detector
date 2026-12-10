import { useEffect, useState } from "react";
import {
  ALLOWED_CATEGORIES,
  formatCurrency,
  formatDate,
  getCurrencySymbol,
} from "../utils/format";
import { computeAnomalyBreakdown } from "../utils/anomalyMath";

export function TransactionFormModal({
  open,
  mode = "add",
  initialTransaction = null,
  defaultCategory = "Food",
  currency = "INR",
  onClose,
  onSave,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState(defaultCategory);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setFormError("");
    if (mode === "edit" && initialTransaction) {
      setDate(initialTransaction.date || today);
      setCategory(initialTransaction.category || defaultCategory);
      setDescription(initialTransaction.description || "");
      setAmount(String(initialTransaction.amount ?? ""));
    } else {
      setDate(today);
      setCategory(defaultCategory);
      setDescription("");
      setAmount("");
    }
  }, [open, mode, initialTransaction, defaultCategory, today]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const parsedAmt = Number(amount);
    if (!date) return setFormError("Please select a valid date.");
    if (!description.trim()) return setFormError("Description is required.");
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      return setFormError("Amount must be a positive number greater than 0.");
    }

    setSubmitting(true);
    setFormError("");
    try {
      await onSave({
        date,
        category,
        description: description.trim(),
        amount: Number(parsedAmt.toFixed(2)),
      });
      onClose();
    } catch (err) {
      setFormError(err.message || "Failed to save transaction.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="transaction-modal show"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="transaction-modal-content">
        <div className="modal-header">
          <div>
            <span className="modal-label">EXPENSEGUARD</span>
            <h2>{mode === "edit" ? "Edit Transaction" : "Add Transaction"}</h2>
            <p>
              {mode === "edit"
                ? "Update the selected expense details."
                : "Add a new expense to your account."}
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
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
              <span className="rupee">{getCurrencySymbol(currency)}</span>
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

          {formError && (
            <div className="auth-message error" style={{ marginBottom: "10px" }}>
              {formError}
            </div>
          )}

          <div className="modal-buttons">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="add-btn" disabled={submitting}>
              {submitting
                ? mode === "edit"
                  ? "Updating..."
                  : "Saving..."
                : mode === "edit"
                  ? "Save Changes"
                  : "Add Transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TransactionDetailModal({
  transaction,
  allTransactions = [],
  currency = "INR",
  confirmDelete = true,
  onClose,
  onEdit = null,
  onDelete,
}) {
  const [deleting, setDeleting] = useState(false);
  if (!transaction) return null;

  const breakdown = computeAnomalyBreakdown(transaction, allTransactions);
  const isAnom =
    Boolean(transaction.anomalyMetadata?.isAnomaly) ||
    breakdown.riskLevel === "HIGH" ||
    breakdown.riskLevel === "MEDIUM";

  async function handleDelete() {
    if (confirmDelete && !window.confirm("Delete this transaction?")) return;
    setDeleting(true);
    try {
      await onDelete(transaction.id || transaction._id);
      onClose();
    } catch (err) {
      window.alert(err.message || "Failed to delete transaction.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="transaction-modal show"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="transaction-modal-content">
        <div className="modal-header">
          <div>
            <span className="modal-label">TRANSACTION DETAILS</span>
            <h2>{transaction.description || "Transaction"}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="modal-amount-section">
          <span>Amount</span>
          <strong>{formatCurrency(transaction.amount, currency)}</strong>
        </div>

        <div className="modal-details">
          <div className="modal-detail">
            <span>Date</span>
            <strong>{formatDate(transaction.date)}</strong>
          </div>
          <div className="modal-detail">
            <span>Category</span>
            <strong>{transaction.category}</strong>
          </div>
          <div className="modal-detail">
            <span>Z-Score</span>
            <strong className="modal-zscore">{breakdown.zScore.toFixed(2)}</strong>
          </div>
          <div className="modal-detail">
            <span>Status</span>
            <strong className="modal-status">
              {isAnom ? `${breakdown.riskLevel} RISK` : "Normal"}
            </strong>
          </div>
        </div>

        <div className="modal-warning">
          <div className="modal-warning-icon">{isAnom ? "⚠" : "✓"}</div>
          <div>
            <strong>{isAnom ? "Why was this flagged?" : "Spending analysis"}</strong>
            <p>
              {isAnom
                ? breakdown.reason
                : "This transaction aligns with your normal category spending pattern."}
            </p>
          </div>
        </div>

        <div className="modal-footer">
          {onEdit && (
            <button
              type="button"
              className="view-btn"
              onClick={() => {
                onClose();
                onEdit(transaction);
              }}
            >
              ✏️ Edit Transaction
            </button>
          )}
          <button
            type="button"
            className="delete-btn modal-delete-btn"
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? "Deleting..." : "🗑 Delete Transaction"}
          </button>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
