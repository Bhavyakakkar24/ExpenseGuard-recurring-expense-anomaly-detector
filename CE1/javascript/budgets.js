// ============================================================
// EXPENSEGUARD — BUDGETS JAVASCRIPT
// ============================================================

document.addEventListener("DOMContentLoaded", function () {
  const KEY = "expenseGuardBudgets";

  if (typeof rememberLastPage === "function") {
    rememberLastPage("budgets");
  }

  const getBudgets = () => JSON.parse(localStorage.getItem(KEY) || "{}");
  const saveBudgets = (data) => localStorage.setItem(KEY, JSON.stringify(data));

  let cachedApiCategories = [];
  let apiModeActive = false;

  async function syncFromApi() {
    if (
      window.ExpenseGuardAuth &&
      typeof window.ExpenseGuardAuth.waitForAuth === "function"
    ) {
      try {
        await window.ExpenseGuardAuth.waitForAuth();
      } catch (e) {}
    }

    const fbUser =
      window.ExpenseGuardAuth &&
      typeof window.ExpenseGuardAuth.getCurrentUser === "function" &&
      window.ExpenseGuardAuth.getCurrentUser();

    if (
      fbUser &&
      window.ExpenseGuardAPI &&
      typeof window.ExpenseGuardAPI.getCategories === "function"
    ) {
      try {
        cachedApiCategories = await window.ExpenseGuardAPI.getCategories();
        apiModeActive = true;
        return;
      } catch (err) {
        console.warn("Budgets API fetch failed, using localStorage fallback:", err.message);
      }
    }
    apiModeActive = false;
  }

  async function renderBudgets() {
    const tx = typeof getTransactions === "function" ? getTransactions() : [];
    const box = document.getElementById("budgetList");

    if (!box) return;

    let items = [];
    if (apiModeActive) {
      items = cachedApiCategories
        .filter((c) => Number(c.monthlyLimit || 0) > 0)
        .map((c) => ({
          id: c.id || c._id,
          category: c.name,
          limit: Number(c.monthlyLimit),
        }));
    } else {
      const budgets = getBudgets();
      items = Object.keys(budgets).map((c) => ({
        id: null,
        category: c,
        limit: Number(budgets[c]),
      }));
    }

    if (!items.length) {
      box.innerHTML =
        '<div class="empty-state"><strong>No budgets yet</strong><p>Create your first category budget above.</p></div>';
      return;
    }

    box.innerHTML = items
      .map(({ id, category: c, limit }) => {
        const spent = tx
          .filter((t) => (t.category || "").toLowerCase() === c.toLowerCase())
          .reduce((s, t) => s + Number(t.amount || 0), 0);
        const pct = Math.min(100, limit ? (spent / limit) * 100 : 0);
        const color =
          pct >= 100 ? "#fb7185" : pct >= 80 ? "#f6b84a" : "#27d3bd";

        return `
          <div class="settings-row">
            <div style="flex: 1">
              <div class="settings-row-title">${c}</div>
              <div class="settings-row-sub">₹${spent.toLocaleString("en-IN")} spent of ₹${limit.toLocaleString("en-IN")}</div>
              <div class="progress" style="margin-top: 8px">
                <div class="progress-bar" style="width: ${pct}%; background: ${color} !important"></div>
              </div>
            </div>
            <div class="settings-control">
              <strong style="color: ${color}">${pct.toFixed(0)}%</strong>
              <button class="btn-danger delete-budget" data-id="${id || ""}" data-category="${c}" style="padding: 7px 9px">×</button>
            </div>
          </div>
        `;
      })
      .join("");

    box.querySelectorAll(".delete-budget").forEach((btn) => {
      btn.onclick = async () => {
        const category = btn.dataset.category;
        const id = btn.dataset.id;
        if (apiModeActive && id && window.ExpenseGuardAPI?.updateCategory) {
          try {
            await window.ExpenseGuardAPI.updateCategory(id, { monthlyLimit: 0 });
            await syncFromApi();
            await renderBudgets();
            toast("Budget removed from MongoDB Atlas");
            return;
          } catch (err) {
            toast(err.message || "Failed to remove budget");
            return;
          }
        }
        const current = getBudgets();
        delete current[category];
        saveBudgets(current);
        renderBudgets();
        toast("Budget removed");
      };
    });
  }

  const saveBtn = document.getElementById("saveBudget");
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const catSelect = document.getElementById("budgetCategory");
      const amountInput = document.getElementById("budgetAmount");

      const category = catSelect ? catSelect.value : "";
      const amount = Number(amountInput ? amountInput.value : 0);

      if (!amount || amount <= 0) {
        toast("Enter a valid budget amount");
        return;
      }

      if (apiModeActive && window.ExpenseGuardAPI) {
        try {
          const existing = cachedApiCategories.find(
            (c) => (c.name || "").toLowerCase() === category.toLowerCase()
          );
          if (existing) {
            await window.ExpenseGuardAPI.updateCategory(existing.id || existing._id, {
              monthlyLimit: amount,
            });
          } else {
            await window.ExpenseGuardAPI.createCategory({
              name: category,
              monthlyLimit: amount,
            });
          }
          if (amountInput) amountInput.value = "";
          await syncFromApi();
          await renderBudgets();
          toast("Budget saved to MongoDB Atlas");
          return;
        } catch (err) {
          toast(err.message || "Failed to save budget");
          return;
        }
      }

      const current = getBudgets();
      current[category] = amount;
      saveBudgets(current);

      if (amountInput) amountInput.value = "";
      renderBudgets();
      toast("Budget saved");
    };
  }

  async function initBudgets() {
    if (typeof window.fetchTransactions === "function") {
      await window.fetchTransactions();
    }
    await syncFromApi();
    await renderBudgets();
  }

  initBudgets();

  window.renderBudgets = async () => {
    await syncFromApi();
    await renderBudgets();
  };
});

function toast(message) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = message;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
