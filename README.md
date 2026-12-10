# ExpenseGuard

ExpenseGuard is a full-stack personal expense tracking and statistical anomaly detection platform structured across three progressive implementations: an original HTML/CSS/JavaScript web application (`CE1/`), a backend Express MVC API service (`CE2/`), and a React + Vite single-page application (`FE/`).

## Abstract

Tracking recurring daily expenses across multiple spending categories and identifying irregular financial outliers remain common challenges in personal expense management. Manual spreadsheets and basic ledger applications typically record totals without surfacing statistical deviations or maintaining structured category baselines. **ExpenseGuard** addresses this problem by combining transaction management, category budgeting, and explainable statistical anomaly detection within a multi-tier architecture backed by MongoDB Atlas and Firebase Authentication. Transactions are evaluated against historical category averages using Z-score deviation and spending-multiplier thresholds to classify expenses as Normal, Medium Risk, or High Risk, while persisting audit states (`new`, `reviewed`, `dismissed`) and synchronizing updates in real time via Server-Sent Events (SSE). The repository preserves the original vanilla HTML/CSS/JavaScript implementation (`CE1/`) alongside the decoupled Node.js/Express MVC backend (`CE2/`) and React/Vite frontend (`FE/`).

## Problem Statement

Individuals managing frequent payments—such as dining, groceries, utilities, transport, and recurring subscriptions—often lack automated visibility into spending behavior beyond raw totals. Key challenges include:

- **Delayed detection of unusual charges:** Unexpected price spikes, duplicate charges, or atypical category purchases frequently go unnoticed in flat transaction lists.
- **Disconnected category tracking:** Expenses must be grouped cleanly into categories with configurable spending limits to evaluate budget adherence.
- **Need for explainable alerts:** Users need transparent statistical metrics (mean baseline, Z-score, and spending multiplier) rather than opaque flags, along with persistent review states so inspected alerts are not repeatedly re-flagged.

## Project Objectives

- Provide an interactive expense management interface supporting transaction creation, editing, deletion, search, filtering, and CSV batch import.
- Implement transparent, rule-and-statistics-based anomaly detection using category Z-scores and pattern ratios.
- Architect a decoupled Node.js and Express backend following strict Model-View-Controller (MVC) separation of concerns (`models/`, `controllers/`, `routes/`, `middleware/`, `config/`).
- Enforce per-user data isolation in MongoDB Atlas using verified Firebase ID tokens.
- Synchronize transaction, category, and anomaly updates across active client sessions via Server-Sent Events (SSE).
- Deliver a complete React and Vite frontend (`FE/`) preserving the ExpenseGuard dark-navy design language while integrating cleanly with `CE2/`.

## Key Features

- **Dashboard & Financial Overview:** Displays total spending, transaction count, active anomaly count, average expense, top spending categories, and recent transactions.
- **Transaction Management & CSV Import:** Full CRUD operations with search, category and risk filters, detail modal inspection, and bulk CSV parsing/import (`sample-transactions.csv`).
- **Explainable Anomaly Detection:** Evaluates each expense using historical category mean (`μ`), standard deviation (`σ`), Z-score (`Z = (X - μ) / σ`), and pattern ratio (`R = X / μ`):
  - **High Risk:** `|Z| >= 2.6` or `R >= 3.0`
  - **Medium Risk:** `|Z| >= 1.8` or `R >= 1.6`
  - Persists anomaly records in MongoDB with `new`, `reviewed`, and `dismissed` statuses that survive subsequent detection runs.
- **Categories & Budgets:** Category CRUD, automatic idempotent category creation/synchronization from transaction history, donut-chart spending distribution, category insights, and per-category monthly spending limits (`monthlyLimit`).
- **Reports, Profile & Settings:** Category and monthly summaries, report exports, dark-navy and light theme switching, compact layout toggle, privacy display toggles, backend health diagnostics, and a client-side PBKDF2 admin portal gate.
- **Real-Time Updates (SSE):** Authenticated `/api/transactions/stream` pushes mutation events to connected clients scoped by Firebase UID.
- **Authentication Flows:**
  - In **`FE/`:** Firebase Google Sign-In, email/password sign-in and sign-up, and a password-reset action handler (`/reset-password`, `/auth/action`, `/__/auth/action`) using `verifyPasswordResetCode()` and `confirmPasswordReset()`.
  - In **`CE1/`:** Firebase Google Sign-In via `CE1/javascript/firebase-auth.js`, alongside the local PBKDF2-SHA256 email/password sign-in and sign-up flow in `CE1/javascript/app.js`.

## Project Architecture

The repository is organized into three independent folders with clear integration boundaries:

```text
+-----------------------------------+       Firebase ID Token (Bearer)        +-----------------------------------+
|  FE/ (React 18 + Vite, :5173)     | --------------------------------------> |  CE2/ (Express MVC API, :5000)    |
|  - Welcome, Auth, Dashboard, CRUD | <-------------------------------------- |  - routes/ -> controllers/        |
|  - Firebase Client SDK            |        REST JSON + SSE Stream           |  - middleware/verifyFirebaseToken |
+-----------------------------------+                                         |  - models/ -> MongoDB Atlas       |
                                                                              |  - config/db.js + utils/          |
+-----------------------------------+       Firebase ID Token (Bearer)        +-----------------------------------+
|  CE1/ (HTML + CSS + Vanilla JS)   | --------------------------------------> ^
|  - Google Auth: firebase-auth.js  |        (via CE1/javascript/api.js)      |
|  - Email Auth: PBKDF2 in app.js   |
|  - Local/Offline Data:            |
|    browser localStorage           |
+-----------------------------------+
```

- **`CE1/` (HTML/CSS/JS Application):** Google Sign-In uses Firebase Web Authentication through [`CE1/javascript/firebase-auth.js`](./CE1/javascript/firebase-auth.js), while email/password sign-in and sign-up continue to use the local PBKDF2 authentication flow in [`CE1/javascript/app.js`](./CE1/javascript/app.js). Authenticated Firebase users communicate with the `CE2` REST/SSE API and MongoDB Atlas via [`CE1/javascript/api.js`](./CE1/javascript/api.js), and browser `localStorage` supports local/offline data handling.
- **`CE2/` (Backend MVC API):** Backend-only Node.js/Express server exposing REST and SSE endpoints. It verifies Firebase ID tokens via Firebase Admin SDK, scopes all database operations to `req.user.uid`, manages Mongoose models (`Transaction`, `Category`, `Anomaly`), and isolates MongoDB Atlas connection logic in `server/config/db.js`.
- **`FE/` (React + Vite Frontend):** Full React Router SPA converting the `CE1` UI and dark-navy/light theme system into reusable JSX components, contexts (`AuthContext`, `ExpenseContext`), and centralized API/Firebase services.

## Technology Stack

| Layer | Technologies Used |
| --- | --- |
| **React Frontend (`FE/`)** | React 18 (`^18.3.1`), React Router DOM (`^6.26.2`), Vite (dev server on port `5173`), ESLint (`^9.9.2`), CSS3 |
| **Original Web App (`CE1/`)** | HTML5, CSS3, Vanilla JavaScript (ES Modules + modular browser scripts) |
| **Backend (`CE2/`)** | Node.js (`>=18.0.0`), Express (`^4.19.2`), CORS (`^2.8.5`), dotenv (`^16.4.5`), Server-Sent Events (SSE) |
| **Database & ODM** | MongoDB Atlas / MongoDB, Mongoose (`^8.24.6`) |
| **Authentication** | Firebase Authentication Web SDK (`^10.12.2` in `FE/`, `10.12.0` CDN ESM in `CE1/`), Firebase Admin SDK (`^12.2.0` in `CE2/`), Web Crypto PBKDF2 (CE1 local email auth & admin passcode gate) |
| **Testing & Verification** | Node.js built-in test runner (`node:test`), Supertest (`^7.0.0`), ESLint (`^9.9.2`) |

## Repository Structure

```text
ExpenseGuard-GitHub/
├── CE1/                                  # Original HTML, CSS & JS app (CE1 documentation: CE1/README.md)
│   ├── css/                              # Theme and page stylesheets
│   ├── data/sample-transactions.csv      # Sample expense CSV dataset
│   ├── javascript/
│   │   ├── api.js                        # CE2 REST & SSE client for authenticated Firebase users
│   │   ├── firebase-auth.js              # Firebase Web SDK Google Sign-In module
│   │   └── app.js, anomalies.js, budgets.js, categories.js, profile.js, reports.js, settings.js, transaction.js, admin.js
│   ├── pages/                            # Standalone HTML views (welcome, signin, signup, transactions, anomalies, categories, budgets, reports, profile, settings, admin)
│   ├── presentation/                     # First evaluation presentation slides
│   ├── dashboard.html                    # Main dashboard HTML
│   ├── index.html                        # Entry redirect to pages/welcome.html
│   └── README.md
├── CE2/                                  # Express MVC backend API (CE2 documentation: CE2/README.md)
│   ├── server/
│   │   ├── config/db.js                  # MongoDB Atlas connection & optional SRV DNS configuration
│   │   ├── controllers/                  # transactionController, categoryController, anomalyController
│   │   ├── middleware/                   # verifyFirebaseToken.js
│   │   ├── models/                       # Transaction.js, Category.js, Anomaly.js
│   │   ├── routes/                       # transactions.js, categories.js, anomalies.js
│   │   ├── utils/                        # anomalyDetector.js, anomalySync.js, categorySync.js, realtime.js
│   │   └── server.js                     # Express entry point, CORS, health route & error middleware
│   ├── tests/                            # api.test.js, categories.test.js, anomalies.test.js
│   ├── .env.example                      # Backend environment template
│   ├── package.json
│   └── README.md
├── FE/                                   # React + Vite frontend (FE documentation: FE/README.md)
│   ├── public/data/sample-transactions.csv
│   ├── src/
│   │   ├── components/                   # AppLayout.jsx, ProtectedRoute.jsx, TransactionModals.jsx
│   │   ├── context/                      # AuthContext.jsx, ExpenseContext.jsx
│   │   ├── hooks/                        # useSettings.js
│   │   ├── pages/                        # Welcome, SignIn, SignUp, ResetPassword, Dashboard, Transactions, Categories, Budgets, Anomalies, Reports, Profile, Settings, Admin
│   │   ├── services/                     # api.js, firebase.js
│   │   ├── styles/                       # CE1 dark-navy/light stylesheets + fe-overrides.css
│   │   ├── utils/                        # anomalyMath.js, format.js
│   │   ├── App.jsx                       # Route definitions and ProtectedRoute guards
│   │   └── main.jsx                      # CSS load order & React root mount
│   ├── .env.example                      # Frontend environment template
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── README.md
├── .gitignore                            # Protects .env files, serviceAccountKey.json, node_modules & builds
└── README.md
```

Subproject documentation: [CE1/README.md](./CE1/README.md) · [CE2/README.md](./CE2/README.md) · [FE/README.md](./FE/README.md)

## Installation and Setup

All setup commands below work in **Windows PowerShell**.

### 1. Backend Setup (`CE2/`)
```powershell
Set-Location CE2
npm install
Copy-Item .env.example .env
```
Populate `CE2/.env` and place your Firebase Admin service account JSON at `CE2/server/config/serviceAccountKey.json` (or configure inline Admin env vars). See [CE2/README.md](./CE2/README.md) for details.

### 2. React Frontend Setup (`FE/`)
```powershell
Set-Location FE
npm install
Copy-Item .env.example .env
```
Fill in `FE/.env` with `VITE_API_BASE_URL` and your public Firebase Web App config. See [FE/README.md](./FE/README.md).

### 3. Original Web App Setup (`CE1/`)
`CE1/` has no npm build step or `package.json`; it runs directly over a local HTTP static server (such as `npx serve .` or VS Code Live Server).

## Environment Configuration

Template files contain placeholders only; real `.env` files and credentials are excluded by `.gitignore`.

### Backend (`CE2/.env.example`)

| Variable | Purpose |
| --- | --- |
| `PORT` | Express server port (default `5000`) |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) |
| `MONGODB_URI` | MongoDB Atlas `mongodb+srv://` or `mongodb://` connection string |
| `MONGODB_DNS_SERVERS` | Optional comma-separated DNS IPs (e.g., `8.8.8.8,8.8.4.4`) applied only for `mongodb+srv://` lookups when local Node DNS fails with `EBADRESP` |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Path to service account JSON (default `./server/config/serviceAccountKey.json`) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Optional inline Firebase Admin credentials alternative to a JSON file |
| `CLIENT_ORIGIN` | Comma-separated CORS origins for production (`localhost` and `127.0.0.1` ports are permitted automatically in development) |

### React Frontend (`FE/.env.example`)

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Base URL of the `CE2` backend (default `http://localhost:5000`) |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Public Firebase Web App configuration for client authentication |

## Running the Application

Run the backend and your chosen frontend in separate PowerShell terminals:

### Start CE2 Backend (Port `5000`)
```powershell
Set-Location CE2
npm start
```

### Start FE React App (Port `5173`)
```powershell
Set-Location FE
npm run dev
```
Open `http://localhost:5173`. Vite also proxies `/api` requests to `http://localhost:5000` in development.

### Run CE1 Web App
With `CE2` running on port `5000`:
```powershell
Set-Location CE1
npx serve .
```
Open the served URL (or `CE1/index.html` via VS Code Live Server):
- **Google Sign-In:** Uses Firebase Web Authentication (`CE1/javascript/firebase-auth.js`); authenticated Firebase users persist data to MongoDB Atlas via the `CE2` REST/SSE API (`CE1/javascript/api.js`).
- **Email/password sign-in and sign-up:** Use the local PBKDF2 authentication flow (`CE1/javascript/app.js`), with browser `localStorage` supporting local/offline data handling.

## Testing and Verification

### Automated Checks

1. **CE2 Backend Integration Tests** (requires local MongoDB running on `127.0.0.1:27017` or `TEST_MONGODB_URI`):
   ```powershell
   Set-Location CE2
   npm test
   ```
   Runs `tests/api.test.js`, `tests/categories.test.js`, and `tests/anomalies.test.js` (56 tests across 24 suites covering health checks, `401` auth enforcement, cross-user UID isolation, CRUD, CSV batch import, category auto-sync, anomaly persistence, and status updates).
2. **FE Lint and Production Build:**
   ```powershell
   Set-Location FE
   npm run lint
   npm run build
   ```

### Manual Verification (Browser Required)

Automated backend tests use `NODE_ENV=test` with test UID headers rather than live Google OAuth tokens, and frontend automated builds do not execute interactive Firebase logins. Manually verify in a browser:
- Firebase Google Sign-In popup and token-authenticated requests from `FE/` and `CE1/` to `CE2/`.
- Email/password registration, sign-in, and forgot-password reset flow on `FE/` (`/signin`, `/signup`, `/reset-password`) once **Email/Password** is enabled in Firebase Console.
- Live SSE updates across open tabs after adding, editing, or deleting transactions and reviewing/dismissing anomalies.

## API Overview

All protected routes require `Authorization: Bearer <FIREBASE_ID_TOKEN>`.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/` | Public | API status and endpoint directory |
| `GET` | `/api/health` | Public | Server uptime, MongoDB connection state, and Firebase Admin status |
| `GET`, `POST` | `/api/transactions` | Bearer | List user transactions / create transaction (auto-syncs category & anomalies) |
| `POST` | `/api/transactions/batch` | Bearer | Bulk import CSV transactions with category/anomaly sync |
| `GET` | `/api/transactions/anomalies` | Bearer | Compute and return flagged transaction anomalies |
| `PUT`, `DELETE` | `/api/transactions/:id` | Bearer | Update or delete an owned transaction (and sync/clean anomalies) |
| `GET` | `/api/transactions/stream` | Bearer / `token` query | Authenticated Server-Sent Events stream scoped to `uid` |
| `GET`, `POST` | `/api/categories` | Bearer | List or create user categories (including `monthlyLimit`) |
| `POST` | `/api/categories/init`, `/api/categories/sync` | Bearer | Idempotently sync missing categories from transaction history |
| `PUT`, `DELETE` | `/api/categories/:id` | Bearer | Update or delete an owned category document |
| `GET` | `/api/anomalies`, `GET /api/anomalies/:id` | Bearer | List or fetch persisted anomaly records |
| `POST` | `/api/anomalies/detect`, `/api/anomalies/sync` | Bearer | Run anomaly detection and persist records to MongoDB |
| `PATCH`, `DELETE` | `/api/anomalies/:id` | Bearer | Update anomaly status (`new`, `reviewed`, `dismissed`) or remove anomaly record |

## Security Considerations

- **Credential Protection:** Root `.gitignore` excludes all `.env*` secrets (while keeping `.env.example` templates), `serviceAccountKey.json` / `*firebase-adminsdk*.json`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, and `*.crt`. Private Firebase Admin keys and MongoDB URIs are restricted to `CE2/`.
- **Server-Side Token Verification & Multi-Tenant Scoping:** Protected `CE2` routes verify Firebase ID tokens via `admin.auth().verifyIdToken()` and filter every MongoDB query using the verified `req.user.uid`, ignoring any client-supplied UID.
- **Test-Mode Isolation:** `verifyFirebaseToken.js` permits the `x-test-user-uid` test header only when `NODE_ENV === "test"` and is rejected in development and production.
- **Input Validation & CORS:** `CE2` validates amounts, `YYYY-MM-DD` dates, category enums/lengths, and ObjectId formats, and restricts origins in production via `CLIENT_ORIGIN`.
- **Client-Side Admin Gate Caveat:** The Admin view (`FE/src/pages/AdminPage.jsx` and `CE1/pages/admin.html`) uses a local PBKDF2 passcode stored in `localStorage`/`sessionStorage`; `CE2` does not expose cross-user admin endpoints.

## Limitations and Future Scope

- **Firebase Email/Password Console Configuration:** Password-based sign-in, sign-up, and forgot-password confirmation in `FE/` require the **Email/Password** provider to be enabled under **Firebase Console -> Authentication -> Sign-in method** (currently disabled on `expense-guard-ba97e` unless enabled manually).
- **Budgets & Preferences Persistence:** Budgets persist per category via `Category.monthlyLimit` on `/api/categories` rather than a dedicated `/api/budgets` collection/endpoint; UI settings (theme, currency, visibility, compact mode) persist in browser `localStorage`.
- **No Production Deployment Configured:** No cloud hosting, CI workflow, or containerization setup is included yet.
- **Future Scope:** Server-side Budgets and Admin RBAC APIs, recurring-bill due-date reminders, automated frontend component/E2E test suite, and deployment pipelines for `FE/` and `CE2/`.

## Contributors and Project Information

- **Author / Team:** ExpenseGuard Team (with repository contributions from Bhavya Kakkar, Denish, and Muskan reflected in commit history and Continuous Evaluation materials at Chitkara University).
- **License:** MIT (as declared in [`CE2/package.json`](./CE2/package.json)).
