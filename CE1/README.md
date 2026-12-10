# ExpenseGuard — CE-1 (HTML / CSS / JavaScript Frontend)

`CE1/` contains the original HTML, CSS, and JavaScript version of **ExpenseGuard**, preserving its original appearance and design while connecting to the **CE-2 Backend API (`http://localhost:5000`)** via `javascript/api.js` and `javascript/firebase-auth.js` for persistent **MongoDB Atlas** storage (with local fallback when running offline).

## Features
- **Firebase Google Authentication & Local Fallback:** Firebase Modular Web SDK (`javascript/firebase-auth.js`) for Google Sign-In (`expense-guard-ba97e`), plus PBKDF2-SHA256 local sign-in/admin passcode support (`javascript/app.js`).
- **Backend API Data Persistence (`javascript/api.js`):** Authenticated REST + Server-Sent Events (SSE) integration for transactions (`/api/transactions`), categories (`/api/categories`), budgets (`monthlyLimit` on `/api/categories`), and anomalies (`/api/anomalies`).
- **Dashboard & Transactions:** Expense overview cards, add/edit/delete transaction modals, CSV bulk import (`data/sample-transactions.csv`), search, category filters, and real-time updates.
- **Statistical Anomaly Detection:** Z-score and pattern-ratio detection synced with MongoDB Atlas (`Detect & Sync`, `Mark Reviewed`, `Dismiss`, `Reopen`, calculation breakdown).
- **Categories, Budgets, Reports & Settings:** Spending distribution donut chart, category CRUD, category budget tracking, exportable reports, and theme/compact-mode toggles.

## Folder Structure
```text
CE1/
├── index.html              # Redirects to welcome page
├── dashboard.html          # Main expense dashboard
├── pages/                  # Standalone HTML views (signin, signup, transactions, anomalies, categories, budgets, reports, profile, settings, admin, welcome)
├── css/                    # Dark navy & light-theme stylesheets
├── javascript/             # Vanilla JS modules + api.js + firebase-auth.js
├── data/                   # Sample CSV transactions
└── presentation/           # First evaluation presentation deck
```

## Running CE1 with CE2 Backend
1. Start the `CE2` backend server (`http://localhost:5000`):
   ```bash
   cd CE2
   npm start
   ```
2. Serve `CE1/` over HTTP from inside `CE1/`:
   ```bash
   cd CE1
   npx serve .
   ```
   Or open `CE1/index.html` using VS Code **Live Server**.
