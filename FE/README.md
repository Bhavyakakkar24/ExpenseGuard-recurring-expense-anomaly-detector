# ExpenseGuard — FE (React + Vite Frontend)

`FE/` is the React + Vite frontend for **ExpenseGuard**, preserving the CE-1 dark navy design system while connecting to **Firebase Client Authentication** and the **CE-2 Express MVC Backend** (`REST` + `SSE`).

## Folder Structure
```text
FE/
├── public/data/sample-transactions.csv
├── src/
│   ├── components/       # AppLayout, ProtectedRoute, TransactionModals
│   ├── context/          # AuthContext (Firebase), ExpenseContext (CE2 + SSE)
│   ├── hooks/            # useSettings (theme, currency, compact mode, visibility)
│   ├── pages/            # Welcome, SignIn, SignUp, Dashboard, Transactions, Categories, Budgets, Anomalies, Reports, Profile, Settings, Admin
│   ├── services/         # firebase.js (Web SDK), api.js (Bearer REST + SSE client)
│   ├── styles/           # Preserved CE1 dark/light CSS + fe-overrides.css
│   ├── utils/            # format.js (currency, CSV, PBKDF2 admin gate), anomalyMath.js
│   ├── App.jsx           # React Router routes & ProtectedRoute guards
│   └── main.jsx
├── .env.example          # Environment variable template (placeholders only)
├── index.html
├── package.json
└── vite.config.js        # Runs on port 5173 with optional /api proxy to port 5000
```

## Prerequisites
- **Node.js** v18+ and **npm** v9+
- **CE2 Backend** running separately (`cd ../CE2 && npm start`) on `http://localhost:5000`
- **Firebase Project** (`expense-guard-ba97e`) with Google and Email/Password providers enabled

## Environment Variables
Copy `.env.example` to `.env` inside `FE/` (`FE/.env` is ignored by Git):
```dotenv
VITE_API_BASE_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```
> **Security:** Never place Firebase Admin credentials, `serviceAccountKey.json`, or MongoDB URIs inside `FE/`.

## Installation & Local Development
```powershell
cd FE
npm install
npm run dev
```
The React development server starts on **`http://localhost:5173`** (already allowed by `CE2` CORS configuration).

## Build & Verification Commands
```powershell
cd FE
npm run lint     # ESLint checks across src/
npm run build    # Production bundle into FE/dist/
```

## CE2 Backend Integration Notes
- **Connected via CE2 REST + SSE:** Transactions CRUD & batch CSV import (`/api/transactions`), Categories CRUD & sync (`/api/categories`), Anomaly detection & review/dismiss/reopen (`/api/anomalies`), Category budgets (`monthlyLimit` on `/api/categories`), Health diagnostics (`/api/health`), and real-time SSE (`/api/transactions/stream` via `Authorization: Bearer` header).
- **Client-only / Backend gaps:** Overall non-category budget endpoint (`/api/budgets`) and backend admin endpoints do not exist in CE2; Admin uses a local PBKDF2 passcode gate (`sessionStorage`) showing only the current user's telemetry, and UI preferences persist in `localStorage`.
