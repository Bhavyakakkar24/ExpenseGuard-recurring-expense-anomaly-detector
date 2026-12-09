// ============================================================
// EXPENSEGUARD - TRANSACTIONS PAGE
// COMPLETE FIXED VERSION
// ============================================================

(function () {
  "use strict";

  // ========================================================
  // STORAGE
  // ========================================================

  const STORAGE_KEY = "expenseGuardTransactions";

  // ========================================================
  // GET TRANSACTIONS
  // ========================================================

  function getUserStorageKey() {
    try {
      const rawUser = localStorage.getItem("expenseGuardCurrentUser");
      if (rawUser) {
        const u = JSON.parse(rawUser);
        if (u && u.email) {
          return "expenseGuardTransactions_" + u.email.toLowerCase().trim();
        }
      }
    } catch (e) {}
    return STORAGE_KEY;
  }

  function getTransactions() {
    if (typeof window.getTransactions === "function" && window.getTransactions !== getTransactions) {
      return window.getTransactions();
    }
    try {
      const key = getUserStorageKey();
      const stored = localStorage.getItem(key);

      if (stored !== null) {
        const data = JSON.parse(stored);
        if (Array.isArray(data)) {
          return data;
        }
      }

      if (key !== STORAGE_KEY) {
        const globalStored = localStorage.getItem(STORAGE_KEY);
        if (globalStored !== null) {
          const globalData = JSON.parse(globalStored);
          if (Array.isArray(globalData)) {
            return globalData;
          }
        }
      }

      return [];
    } catch (error) {
      console.error("Could not read transactions:", error);
      return [];
    }
  }

  // ========================================================
  // SAVE TRANSACTIONS
  // ========================================================

  function saveTransactions(transactions) {
    if (typeof window.saveTransactions === "function" && window.saveTransactions !== saveTransactions) {
      return window.saveTransactions(transactions);
    }
    try {
      const key = getUserStorageKey();
      localStorage.setItem(key, JSON.stringify(transactions));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
      return true;
    } catch (error) {
      console.error("Could not save transactions:", error);
      return false;
    }
  }

  // ========================================================
  // FORMAT DATE
  // ========================================================

  function formatDate(dateString) {
    if (!dateString) {
      return "-";
    }

    try {
      const date = new Date(dateString + "T00:00:00");

      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch (error) {
      return dateString;
    }
  }

  // ========================================================
  // ESCAPE HTML
  // ========================================================

  function escapeHTML(value) {
    const div = document.createElement("div");

    div.textContent = value == null ? "" : String(value);

    return div.innerHTML;
  }

  // ========================================================
  // ANALYZE TRANSACTIONS (CENTRALIZED RISK ENGINE)
  // ========================================================

  function analyzeTransactions(transactions) {
    if (typeof window.analyzeAllTransactions === "function") {
      return window.analyzeAllTransactions(transactions);
    }
    if (typeof window.analyzeTransactionRisk === "function") {
      const stats = typeof window.buildCategoryStats === "function" ? window.buildCategoryStats(transactions) : null;
      return (transactions || []).map((t) => ({
        ...t,
        ...window.analyzeTransactionRisk(t, transactions, stats),
      }));
    }
    return (transactions || []).map((t) => ({
      ...t,
      zScore: 0,
      patternRatio: 1,
      riskLevel: "Normal",
      risk: "low",
      isAnomaly: false,
    }));
  }

  // ========================================================
  // RENDER TRANSACTIONS
  // ========================================================

  async function renderTransactions() {
    const tableBody = document.getElementById("transactionTable");

    if (!tableBody) {
      console.error("ERROR: #transactionTable not found.");
      return;
    }

    let transactions = [];
    if (typeof window.fetchTransactions === "function") {
      try {
        transactions = await window.fetchTransactions();
      } catch (e) {
        transactions = getTransactions();
      }
    } else {
      transactions = getTransactions();
    }

    // Clear table
    tableBody.innerHTML = "";

    // -----------------------------------------------
    // No transactions
    // -----------------------------------------------

    if (transactions.length === 0) {
      tableBody.innerHTML = `

                <tr>

                    <td colspan="7"
                        class="empty-message">

                        No transactions recorded yet.

                    </td>

                </tr>

            `;

      return;
    }

    // -----------------------------------------------
    // Analyze
    // -----------------------------------------------

    const analyzed = analyzeTransactions(transactions);

    // -----------------------------------------------
    // Newest first
    // -----------------------------------------------

    analyzed
      .slice()
      .sort(function (a, b) {
        const dateA = new Date(a.date || 0).getTime();

        const dateB = new Date(b.date || 0).getTime();

        return dateB - dateA;
      })
      .forEach(function (transaction) {
        const row = document.createElement("tr");

        row.dataset.category = transaction.category || "Other";

        row.dataset.status = transaction.isAnomaly ? "Anomaly" : "Normal";

        row.innerHTML = `

                    <td>
                        ${formatDate(transaction.date)}
                    </td>

                    <td>
                        ${escapeHTML(transaction.description)}
                    </td>

                    <td>

                        <span class="category-badge">

                            ${escapeHTML(transaction.category || "Other")}

                        </span>

                    </td>

                    <td class="amount-cell">

                        ₹${Number(transaction.amount || 0).toLocaleString(
                          "en-IN",
                        )}

                    </td>

                    <td>

                        ${Number(transaction.zScore || 0).toFixed(2)}

                    </td>

                    <td>

                        ${
                          transaction.isAnomaly
                            ? `

                                    <span class="status-anomaly">

                                        ⚠ Anomaly

                                    </span>

                                  `
                            : `

                                    <span class="status-normal">

                                        ✓ Normal

                                    </span>

                                  `
                        }

                    </td>

                    <td>
                        <div class="actions-cell">
                            <button
                                type="button"
                                class="view-btn"
                                data-id="${escapeHTML(transaction.id || transaction._id || "")}"
                                title="View details"
                            >
                                View
                            </button>
                            <button
                                type="button"
                                class="view-btn edit-btn"
                                data-id="${escapeHTML(transaction.id || transaction._id || "")}"
                                title="Edit transaction"
                            >
                                Edit
                            </button>
                            <button
                                type="button"
                                class="delete-btn table-delete-btn"
                                data-id="${escapeHTML(transaction.id || transaction._id || "")}"
                                title="Delete transaction"
                            >
                                🗑 Delete
                            </button>
                        </div>
                    </td>

                `;

        tableBody.appendChild(row);
      });

    // -----------------------------------------------
    // View buttons
    // -----------------------------------------------

    const viewButtons = tableBody.querySelectorAll(".view-btn:not(.edit-btn)");

    viewButtons.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        const id = this.dataset.id;

        viewTransaction(id);
      });
    });

    // -----------------------------------------------
    // Edit buttons
    // -----------------------------------------------

    const editButtons = tableBody.querySelectorAll(".edit-btn");

    editButtons.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        const id = this.dataset.id;

        openEditTransaction(id);
      });
    });

    // -----------------------------------------------
    // Delete buttons
    // -----------------------------------------------

    const deleteButtons = tableBody.querySelectorAll(".delete-btn");

    deleteButtons.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.stopPropagation();
        const id = this.dataset.id;

        deleteTransaction(id);
      });
    });

    // -----------------------------------------------
    // Apply filters
    // -----------------------------------------------

    filterTransactions();
  }

  // ========================================================
  // DELETE TRANSACTION
  // ========================================================

  async function deleteTransaction(transactionId) {
    if (transactionId == null || String(transactionId).trim() === "") {
      return;
    }

    const shouldConfirm = localStorage.getItem("expenseGuardSetting_confirmDelete") !== "false";
    if (shouldConfirm) {
      const confirmed = confirm(
        "Are you sure you want to delete this transaction?",
      );

      if (!confirmed) {
        return;
      }
    }

    if (window.ExpenseGuardAuth && typeof window.ExpenseGuardAuth.waitForAuth === "function") {
      try {
        await window.ExpenseGuardAuth.waitForAuth();
      } catch (e) {}
    }

    const isAuthUser = Boolean(
      window.ExpenseGuardAuth &&
      typeof window.ExpenseGuardAuth.getCurrentUser === "function" &&
      window.ExpenseGuardAuth.getCurrentUser()
    );

    if (window.ExpenseGuardAPI && typeof window.ExpenseGuardAPI.deleteTransaction === "function") {
      try {
        const res = await window.ExpenseGuardAPI.deleteTransaction(transactionId);
        if (res && res.success === false) {
          throw new Error(res.error || "Failed to delete transaction from database.");
        }
      } catch (err) {
        console.error("API deleteTransaction error:", err.message);
        if (isAuthUser) {
          alert("Could not delete transaction from database: " + (err.message || "Network or authorization error."));
          return;
        }
      }
    } else if (isAuthUser) {
      alert("API client unavailable. Transaction was not deleted from database.");
      return;
    }

    if (isAuthUser && typeof window.fetchTransactions === "function") {
      await window.fetchTransactions(true);
    } else {
      const transactions = getTransactions();
      const updatedTransactions = transactions.filter(function (transaction) {
        return String(transaction.id || transaction._id) !== String(transactionId);
      });
      saveTransactions(updatedTransactions);
    }

    // Close detail modal if open
    closeDetailModal();

    // Re-render table immediately
    await renderTransactions();
    if (typeof window.toast === "function") window.toast("Transaction deleted");
  }

  window.deleteTransaction = deleteTransaction;

  // ========================================================
  // FILTER TRANSACTIONS
  // ========================================================

  function filterTransactions() {
    const searchInput = document.getElementById("searchInput");

    const categoryFilter = document.getElementById("categoryFilter");

    const statusFilter = document.getElementById("statusFilter");

    const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

    const category = categoryFilter ? categoryFilter.value : "All Categories";

    const status = statusFilter ? statusFilter.value : "All Status";

    const rows = document.querySelectorAll("#transactionTable tr");

    rows.forEach(function (row) {
      // Empty message

      if (!row.dataset.category) {
        return;
      }

      const rowText = row.textContent.toLowerCase();

      const searchMatch = rowText.includes(search);

      const categoryMatch =
        category === "All Categories" || row.dataset.category === category;

      const statusMatch =
        status === "All Status" || row.dataset.status === status;

      if (searchMatch && categoryMatch && statusMatch) {
        row.style.display = "";
      } else {
        row.style.display = "none";
      }
    });
  }

  // ========================================================
  // RESET FILTERS
  // ========================================================

  function resetFilters() {
    console.log("Reset button clicked.");

    const searchInput = document.getElementById("searchInput");

    const categoryFilter = document.getElementById("categoryFilter");

    const statusFilter = document.getElementById("statusFilter");

    if (searchInput) {
      searchInput.value = "";
    }

    if (categoryFilter) {
      categoryFilter.value = "All Categories";
    }

    if (statusFilter) {
      statusFilter.value = "All Status";
    }

    // IMPORTANT:
    // Do NOT reload or delete transactions.
    // Only reset the filters.

    filterTransactions();
  }

  // ========================================================
  // VIEW TRANSACTION & DETAIL MODAL
  // ========================================================

  let currentDetailTransactionId = null;

  function openDetailModal(transaction) {
    const modal = document.getElementById("transactionDetailModal");

    if (!modal) {
      alert(
        "TRANSACTION DETAILS\n\n" +
          "Description: " +
          (transaction.description || "-") +
          "\n\nAmount: ₹" +
          Number(transaction.amount || 0).toLocaleString("en-IN") +
          "\n\nCategory: " +
          (transaction.category || "-") +
          "\n\nDate: " +
          formatDate(transaction.date) +
          "\n\nZ-Score: " +
          Number(transaction.zScore || 0).toFixed(2) +
          "\n\nStatus: " +
          (transaction.isAnomaly ? "ANOMALY" : "NORMAL"),
      );
      return;
    }

    currentDetailTransactionId = transaction.id;

    const descEl = document.getElementById("detailModalDescription");
    const amountEl = document.getElementById("detailModalAmount");
    const dateEl = document.getElementById("detailModalDate");
    const catEl = document.getElementById("detailModalCategory");
    const zEl = document.getElementById("detailModalZScore");
    const statusEl = document.getElementById("detailModalStatus");
    const warningEl = document.getElementById("detailModalWarning");

    if (descEl) descEl.textContent = transaction.description || "Transaction Details";
    if (amountEl) amountEl.textContent = "₹" + Number(transaction.amount || 0).toLocaleString("en-IN");
    if (dateEl) dateEl.textContent = formatDate(transaction.date);
    if (catEl) catEl.textContent = transaction.category || "Other";
    if (zEl) zEl.textContent = Number(transaction.zScore || 0).toFixed(2);
    if (statusEl) {
      statusEl.textContent = transaction.isAnomaly ? "⚠ Anomaly" : "✓ Normal";
      statusEl.className = transaction.isAnomaly ? "modal-status status-anomaly" : "modal-status status-normal";
    }

    if (warningEl) {
      warningEl.style.display = transaction.isAnomaly ? "flex" : "none";
    }

    modal.classList.add("show");
  }

  function closeDetailModal() {
    const modal = document.getElementById("transactionDetailModal");
    if (modal) {
      modal.classList.remove("show");
    }
    currentDetailTransactionId = null;
  }

  function viewTransaction(id) {
    const transactions = getTransactions();

    const analyzed = analyzeTransactions(transactions);

    const transaction = analyzed.find(function (item) {
      return String(item.id || item._id) === String(id);
    });

    if (!transaction) {
      alert("Transaction not found.");

      return;
    }

    openDetailModal(transaction);
  }

  // ========================================================
  // OPEN ADD / EDIT TRANSACTION MODAL
  // ========================================================

  let editingTransactionId = null;

  function setTransactionModalMode(mode) {
    const titleEl = document.getElementById("transactionModalTitle");
    const subtitleEl = document.getElementById("transactionModalSubtitle");
    const submitBtn = document.getElementById("transactionModalSubmitBtn");

    if (mode === "edit") {
      if (titleEl) titleEl.textContent = "Edit Transaction";
      if (subtitleEl) subtitleEl.textContent = "Update the selected expense details.";
      if (submitBtn) submitBtn.textContent = "Save Changes";
    } else {
      if (titleEl) titleEl.textContent = "Add Transaction";
      if (subtitleEl) subtitleEl.textContent = "Add a new expense to your account.";
      if (submitBtn) submitBtn.textContent = "Add Transaction";
    }
  }

  function openAddTransaction() {
    console.log("Add Transaction button clicked.");

    const modal = document.getElementById("transactionModal");

    if (!modal) {
      console.error("Transaction modal not found.");

      return;
    }

    editingTransactionId = null;
    const idInput = document.getElementById("modalTransactionId");
    if (idInput) idInput.value = "";

    const form = document.getElementById("transactionModalForm");
    if (form) form.reset();

    setTransactionModalMode("add");

    modal.classList.add("show");

    const dateInput = document.getElementById("modalTransactionDate");

    if (dateInput && !dateInput.value) {
      const today = new Date().toISOString().split("T")[0];

      dateInput.value = today;
    }
  }

  function openEditTransaction(transactionId) {
    const transactions = getTransactions();
    const transaction = transactions.find(function (item) {
      return String(item.id || item._id) === String(transactionId);
    });

    if (!transaction) {
      alert("Transaction not found.");
      return;
    }

    const modal = document.getElementById("transactionModal");
    if (!modal) {
      console.error("Transaction modal not found.");
      return;
    }

    editingTransactionId = String(transaction.id || transaction._id);

    const idInput = document.getElementById("modalTransactionId");
    const dateInput = document.getElementById("modalTransactionDate");
    const categoryInput = document.getElementById("modalTransactionCategory");
    const descriptionInput = document.getElementById("modalTransactionDescription");
    const amountInput = document.getElementById("modalTransactionAmount");

    if (idInput) idInput.value = editingTransactionId;
    if (dateInput) dateInput.value = transaction.date || "";
    if (descriptionInput) descriptionInput.value = transaction.description || "";
    if (amountInput) amountInput.value = Number(transaction.amount || 0);

    if (categoryInput) {
      const catVal = transaction.category || "Other";
      const hasOption = Array.from(categoryInput.options).some(
        (opt) => opt.value === catVal
      );
      if (!hasOption) {
        const opt = document.createElement("option");
        opt.value = catVal;
        opt.textContent = catVal;
        categoryInput.appendChild(opt);
      }
      categoryInput.value = catVal;
    }

    setTransactionModalMode("edit");
    modal.classList.add("show");
  }

  window.openEditTransaction = openEditTransaction;

  // ========================================================
  // CLOSE MODAL
  // ========================================================

  function closeAddTransaction() {
    const modal = document.getElementById("transactionModal");

    if (!modal) {
      return;
    }

    editingTransactionId = null;
    const idInput = document.getElementById("modalTransactionId");
    if (idInput) idInput.value = "";
    modal.classList.remove("show");
  }

  let isModalSubmitting = false;

  async function saveTransaction(event) {
    if (event) event.preventDefault();

    if (isModalSubmitting) return;

    console.log("Transaction form submitted.");

    // -----------------------------------------------
    // Get form values
    // -----------------------------------------------

    const idInput = document.getElementById("modalTransactionId");
    const targetId = editingTransactionId || (idInput ? idInput.value.trim() : "");
    const isEditMode = Boolean(targetId);

    const dateInput = document.getElementById("modalTransactionDate");
    const categoryInput = document.getElementById("modalTransactionCategory");
    const descriptionInput = document.getElementById(
      "modalTransactionDescription",
    );
    const amountInput = document.getElementById("modalTransactionAmount");

    if (!dateInput || !categoryInput || !descriptionInput || !amountInput) {
      console.error("One or more transaction form fields are missing.");
      return;
    }

    const date = dateInput.value;
    const category = categoryInput.value;
    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);

    // -----------------------------------------------
    // Validation
    // -----------------------------------------------

    if (!date) {
      alert("Please select a date.");
      return;
    }

    if (!category) {
      alert("Please select a category.");
      return;
    }

    if (!description) {
      alert("Please enter a description.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    const submitBtn =
      document.getElementById("transactionModalSubmitBtn") ||
      event?.target?.querySelector('button[type="submit"]') ||
      document.querySelector('#transactionModalForm button[type="submit"]');

    isModalSubmitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = isEditMode ? "Updating..." : "Saving...";
    }

    try {
      if (isEditMode) {
        const updates = {
          date: date,
          category: category,
          description: description,
          amount: amount,
        };

        if (
          window.ExpenseGuardAPI &&
          typeof window.ExpenseGuardAPI.updateTransaction === "function"
        ) {
          await window.ExpenseGuardAPI.updateTransaction(targetId, updates);
          if (typeof window.fetchTransactions === "function") {
            await window.fetchTransactions(true);
          }
        } else {
          const transactions = getTransactions();
          const updatedList = transactions.map(function (tx) {
            if (String(tx.id || tx._id) === String(targetId)) {
              return { ...tx, ...updates };
            }
            return tx;
          });
          saveTransactions(updatedList);
        }
      } else {
        if (
          window.ExpenseGuardAPI &&
          typeof window.ExpenseGuardAPI.createTransaction === "function"
        ) {
          await window.ExpenseGuardAPI.createTransaction({
            date: date,
            category: category,
            description: description,
            amount: amount,
          });
          if (typeof window.fetchTransactions === "function") {
            await window.fetchTransactions(true);
          }
        } else {
          const transactions = getTransactions();
          transactions.unshift({
            id: Date.now(),
            date: date,
            category: category,
            description: description,
            amount: amount,
          });
          saveTransactions(transactions);
        }
      }

      const form = document.getElementById("transactionModalForm");
      if (form) {
        form.reset();
      }

      closeAddTransaction();
      await renderTransactions();
      if (typeof window.toast === "function") {
        window.toast(
          isEditMode
            ? "Transaction updated!"
            : "Transaction added to database!"
        );
      }
    } catch (err) {
      alert("Error saving transaction: " + (err.message || "Network error"));
    } finally {
      isModalSubmitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = editingTransactionId ? "Save Changes" : "Add Transaction";
      }
    }
  }

  // ========================================================
  // PROFILE DROPDOWN
  // ========================================================

  function setupProfile() {
    const button = document.getElementById("profileButton");

    const wrapper = document.getElementById("profileWrapper");

    const dropdown = document.getElementById("profileDropdown");

    const logoutButton = document.getElementById("logoutButton");

    if (!button || !wrapper) {
      console.warn("Profile elements not found.");

      return;
    }

    // -----------------------------------------------
    // Profile button
    // -----------------------------------------------

    button.addEventListener("click", function (event) {
      event.preventDefault();

      event.stopPropagation();

      wrapper.classList.toggle("open");
    });

    // -----------------------------------------------
    // Dropdown
    // -----------------------------------------------

    if (dropdown) {
      dropdown.addEventListener("click", function (event) {
        event.stopPropagation();
      });
    }

    // -----------------------------------------------
    // Click outside
    // -----------------------------------------------

    document.addEventListener("click", function () {
      wrapper.classList.remove("open");
    });

    // -----------------------------------------------
    // Escape
    // -----------------------------------------------

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        wrapper.classList.remove("open");
      }
    });

    // -----------------------------------------------
    // Logout
    // -----------------------------------------------

    if (logoutButton) {
      logoutButton.addEventListener("click", function () {
        localStorage.removeItem("expenseGuardLoggedIn");

        localStorage.removeItem("expenseGuardCurrentUser");

        window.location.href = "signin.html";
      });
    }
  }

  // ========================================================
  // LOAD PROFILE DATA
  // ========================================================

  function loadProfileData() {
    let user = null;

    try {
      const storedUser = localStorage.getItem("expenseGuardCurrentUser");

      if (storedUser) {
        user = JSON.parse(storedUser);
      }
    } catch (error) {
      console.error("Could not load user:", error);
    }

    if (!user) {
      return;
    }

    const name = user.name || "My Account";

    const email = user.email || "";

    const parts = name.trim().split(/\s+/);

    let initials = "BK";

    if (parts.length >= 2) {
      initials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    } else if (parts.length === 1) {
      initials = parts[0].substring(0, 2).toUpperCase();
    }

    const profileName = document.getElementById("profileName");

    const profileInitials = document.getElementById("profileInitials");

    const dropdownName = document.getElementById("dropdownName");

    const dropdownEmail = document.getElementById("dropdownEmail");

    const dropdownInitials = document.getElementById("dropdownInitials");

    if (profileName) {
      profileName.textContent = name;
    }

    if (profileInitials) {
      profileInitials.textContent = initials;
    }

    if (dropdownName) {
      dropdownName.textContent = name;
    }

    if (dropdownEmail) {
      dropdownEmail.textContent = email;
    }

    if (dropdownInitials) {
      dropdownInitials.textContent = initials;
    }
  }

  // ========================================================
  // INITIALIZE
  // ========================================================

  function initializeTransactionsPage() {
    console.log("=================================");

    console.log("ExpenseGuard Transactions JS loaded");

    console.log("=================================");

    console.log("Stored transaction data:", localStorage.getItem(STORAGE_KEY));

    // -----------------------------------------------
    // Profile
    // -----------------------------------------------

    setupProfile();

    loadProfileData();

    // -----------------------------------------------
    // Initial table
    // -----------------------------------------------

    renderTransactions();

    // -----------------------------------------------
    // Search
    // -----------------------------------------------

    const searchInput = document.getElementById("searchInput");

    if (searchInput) {
      searchInput.addEventListener("input", filterTransactions);
    }

    // -----------------------------------------------
    // Category
    // -----------------------------------------------

    const categoryFilter = document.getElementById("categoryFilter");

    if (categoryFilter) {
      categoryFilter.addEventListener("change", filterTransactions);
    }

    // -----------------------------------------------
    // Status
    // -----------------------------------------------

    const statusFilter = document.getElementById("statusFilter");

    if (statusFilter) {
      statusFilter.addEventListener("change", filterTransactions);
    }

    // -----------------------------------------------
    // RESET
    // -----------------------------------------------

    const resetButton = document.getElementById("resetFilters");

    if (resetButton) {
      resetButton.addEventListener("click", function (event) {
        event.preventDefault();

        resetFilters();
      });
    }

    // -----------------------------------------------
    // ADD TRANSACTION
    // -----------------------------------------------

    const openButton = document.getElementById("openAddButton");

    if (openButton) {
      openButton.addEventListener("click", function (event) {
        event.preventDefault();

        openAddTransaction();
      });
    }

    // -----------------------------------------------
    // CLOSE MODAL
    // -----------------------------------------------

    const closeButton = document.getElementById("closeModalButton");

    if (closeButton) {
      closeButton.addEventListener("click", function (event) {
        event.preventDefault();

        closeAddTransaction();
      });
    }

    // -----------------------------------------------
    // CANCEL MODAL
    // -----------------------------------------------

    const cancelButton = document.getElementById("cancelModalButton");

    if (cancelButton) {
      cancelButton.addEventListener("click", function (event) {
        event.preventDefault();

        closeAddTransaction();
      });
    }

    // -----------------------------------------------
    // FORM SUBMIT
    // -----------------------------------------------

    const modalForm = document.getElementById("transactionModalForm");

    if (modalForm) {
      modalForm.addEventListener("submit", saveTransaction);
    }

    // -----------------------------------------------
    // Click outside modal
    // -----------------------------------------------

    const modal = document.getElementById("transactionModal");

    if (modal) {
      modal.addEventListener("click", function (event) {
        if (event.target === modal) {
          closeAddTransaction();
        }
      });
    }

    // -----------------------------------------------
    // TRANSACTION DETAIL MODAL LISTENERS
    // -----------------------------------------------

    const closeDetailBtn = document.getElementById("closeDetailModalButton");
    if (closeDetailBtn) {
      closeDetailBtn.addEventListener("click", function (event) {
        event.preventDefault();
        closeDetailModal();
      });
    }

    const cancelDetailBtn = document.getElementById("cancelDetailModalBtn");
    if (cancelDetailBtn) {
      cancelDetailBtn.addEventListener("click", function (event) {
        event.preventDefault();
        closeDetailModal();
      });
    }

    const detailEditBtn = document.getElementById("detailModalEditBtn");
    if (detailEditBtn) {
      detailEditBtn.addEventListener("click", function (event) {
        event.preventDefault();
        if (currentDetailTransactionId != null) {
          const targetId = currentDetailTransactionId;
          closeDetailModal();
          openEditTransaction(targetId);
        }
      });
    }

    const detailDeleteBtn = document.getElementById("detailModalDeleteBtn");
    if (detailDeleteBtn) {
      detailDeleteBtn.addEventListener("click", function (event) {
        event.preventDefault();
        if (currentDetailTransactionId != null) {
          deleteTransaction(currentDetailTransactionId);
        }
      });
    }

    const detailModal = document.getElementById("transactionDetailModal");
    if (detailModal) {
      detailModal.addEventListener("click", function (event) {
        if (event.target === detailModal) {
          closeDetailModal();
        }
      });
    }

    // -----------------------------------------------
    // Escape closes modal
    // -----------------------------------------------

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeAddTransaction();
        closeDetailModal();
      }
    });
  }

  window.renderTransactions = renderTransactions;

  // ========================================================
  // START AFTER HTML LOADS
  // ========================================================

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initializeTransactionsPage();
    });
  } else {
    initializeTransactionsPage();
  }
})();
