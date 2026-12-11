# ExpenseGuard

[![Live Frontend](https://img.shields.io/badge/Frontend-Render%20Live-27d3bd)](https://expenseguard-react.onrender.com)
[![Live Backend API](https://img.shields.io/badge/Backend-Express%20MVC%20Live-4f7cff)](https://expenseguard-recurring-expense-anomaly.onrender.com/api/health)
[![React](https://img.shields.io/badge/React-18.3.1-61dafb)](./FE/package.json)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-339933)](./CE2/package.json)
[![Express](https://img.shields.io/badge/Express-4.19.2-000000)](./CE2/package.json)
[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas-47a248)](./CE2/server/config/db.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./CE2/package.json)

ExpenseGuard is a full-stack personal expense tracking, category budgeting, and statistical anomaly detection platform designed to identify unusual spending patterns in recurring and day-to-day financial transactions. The repository houses the live deployed **React + Vite** frontend (`FE/`), the deployed **Node.js + Express MVC** backend (`CE2/`), and the preserved **HTML/CSS/JavaScript** implementation (`CE1/`).

---

## Table of Contents

- [1. Project Overview and Abstract](#1-project-overview-and-abstract)
- [2. Live Deployment](#2-live-deployment)
- [3. Features](#3-features)
- [4. Complete Technology Stack](#4-complete-technology-stack)
- [5. System Architecture](#5-system-architecture)
- [6. Application Workflow](#6-application-workflow)
- [7. Folder Structure](#7-folder-structure)
- [8. Local Installation and Setup](#8-local-installation-and-setup)
- [9. API Documentation](#9-api-documentation)
- [10. Database Design](#10-database-design)
- [11. Authentication and Security](#11-authentication-and-security)
- [12. Testing and Quality Assurance](#12-testing-and-quality-assurance)
- [13. Deployment Guide](#13-deployment-guide)
- [14. Limitations and Future Enhancements](#14-limitations-and-future-enhancements)
- [15. Acknowledgements and Conclusion](#15-acknowledgements-and-conclusion)

---

## 1. Project Overview and Abstract

### Introduction

Managing personal finances across recurring utility bills, subscriptions, dining, groceries, shopping, and transport generates fragmented transaction histories where abnormal charges are easy to overlook. **ExpenseGuard** combines structured expense recording, category-wise budget monitoring, and automated statistical outlier detection inside a multi-tenant web platform backed by Firebase Authentication and MongoDB Atlas.

### Abstract

Personal expense trackers frequently record transaction totals without analyzing whether an individual payment deviates meaningfully from a user's historical category spending behavior. When recurring charges spike or atypical purchases occur, delayed awareness undermines monthly budgeting. **ExpenseGuard** addresses this gap by evaluating every user transaction against historical category baselines using statistical Z-score deviation ($Z = (X - \mu) / \sigma$) and spending-multiplier ratio ($R = X / \mu$) thresholds to classify expenses as **Normal**, **Medium Risk**, or **High Risk**. Detected anomalies are persisted independently in MongoDB Atlas alongside transaction and category records, enabling explainable calculation breakdowns and persistent alert triage (`new`, `reviewed`, `dismissed`). Furthermore, authenticated sessions synchronize across tabs in real time over Server-Sent Events (SSE). The project demonstrates an end-to-end architectural progression from a modular vanilla web application (`CE1/`) to a decoupled Express Model-View-Controller (MVC) REST/SSE backend (`CE2/`) consumed by a responsive React single-page application (`FE/`).

### Core Objectives

- Track daily and recurring expenses with category classification, search, filtering, and CSV batch import.
- Detect and explain statistical spending anomalies automatically on transaction creation, edit, and batch import.
- Separate backend persistence, validation, and authentication cleanly using an Express MVC architecture (`CE2/`).
- Enforce per-user data isolation using verified Firebase ID tokens and UID-scoped MongoDB queries.
- Provide a responsive dark-navy and light-mode React frontend (`FE/`) integrated with the live `CE2/` backend.

---

## 2. Live Deployment

The production application uses a decoupled two-service architecture hosted on **Render**, connected to **MongoDB Atlas** and **Firebase Authentication**:

| Component | Service Role | Live URL |
| --- | --- | --- |
| **React Frontend (`FE/`)** | Hosted React 18 + Vite single-page application (static site) | [https://expenseguard-react.onrender.com](https://expenseguard-react.onrender.com) |
| **Express MVC Backend (`CE2/`)** | Node.js REST & SSE API service | [https://expenseguard-recurring-expense-anomaly.onrender.com](https://expenseguard-recurring-expense-anomaly.onrender.com) |
| **Backend Health Check** | Live runtime, MongoDB Atlas, and Firebase Admin diagnostic endpoint | [https://expenseguard-recurring-expense-anomaly.onrender.com/api/health](https://expenseguard-recurring-expense-anomaly.onrender.com/api/health) |

### Deployment Access Flow

Users access the React SPA at `https://expenseguard-react.onrender.com`, authenticate in the browser with Firebase Authentication, and send HTTPS API requests carrying `Authorization: Bearer <FIREBASE_ID_TOKEN>` to `https://expenseguard-recurring-expense-anomaly.onrender.com`. Live health verification confirms `status: "ok"`, `database.status: "connected"` (`readyState: 1`), and `auth.firebaseAdminConfigured: true`.

---

## 3. Features

### Implemented Features

- **User Authentication & Route Protection (`FE/`):**
  - **Google Sign-In:** Browser popup authentication (`signInWithPopup`) via Firebase Client SDK (`expense-guard-ba97e`).
  - **Email/Password Sign-In & Sign-Up:** Dedicated `/signin` and `/signup` routes using `signInWithEmailAndPassword` and `createUserWithEmailAndPassword` with profile display name updates.
  - **Password Reset Flow:** Forgot Password action (`sendPasswordResetEmail`) plus dedicated `/reset-password`, `/auth/action`, and `/__/auth/action` routes using `verifyPasswordResetCode()` and `confirmPasswordReset()`.
  - **Protected Routes:** `ProtectedRoute.jsx` restricts dashboard, transaction, category, budget, anomaly, report, profile, and settings views to authenticated sessions.
- **Dashboard & Analytics (`DashboardPage.jsx`):**
  - Displays real-time totals (Total Spending, Transaction Count, Active Anomalies Detected, Average Expense), top category breakdown progress bars, anomaly alert previews, and recent transactions table.
- **Expense & Transaction Management (`TransactionsPage.jsx`, `TransactionModals.jsx`):**
  - Full Create, Read, Update, Delete (CRUD) workflow backed by MongoDB Atlas.
  - Live search by description/category, category filter, risk-status filter (`all`, `anomaly`, `normal`), CSV parser/bulk batch importer (`sample-transactions.csv` included), and transaction detail modal.
  - Schema fields support `isRecurring` flags, `paymentMethod`, and `tags` on the backend `Transaction` model (note: the frontend add/edit forms currently expose `date`, `category`, `description`, and `amount`).
- **Statistical Anomaly Detection (`AnomaliesPage.jsx`, `anomalyDetector.js`, `anomalySync.js`):**
  - Automatic detection on transaction creation, update, and batch import, plus manual **Detect & Sync** trigger (`POST /api/anomalies/detect`).
  - Explains Z-score, pattern multiplier, category mean, and standard deviation in a calculation breakdown modal.
  - Supports **Demo Alert** creation, severity/status filtering, sorting, and persistent review triage (`new`, `reviewed`, `dismissed`).
- **Category Management & Spending Distribution (`CategoriesPage.jsx`):**
  - Category CRUD (`+ Add Category`, edit, delete without deleting underlying transactions), automatic idempotent category creation/sync from transaction history (`categorySync.js`), CSS conic-gradient spending distribution donut chart, and category insights.
- **Category Budget Management (`BudgetsPage.jsx`):**
  - Persists per-category `monthlyLimit` values via `CE2` `/api/categories` and tracks actual category spend vs limits with warning/over-budget indicators.
- **Reports, Profile, Settings & Admin View:**
  - **Reports (`ReportsPage.jsx`):** Category performance breakdown, monthly spending aggregation, top transactions, and downloadable `.txt` summary export.
  - **Profile (`ProfilePage.jsx`):** Updates Firebase display name (`updateProfile`) and shows UID-scoped MongoDB statistics.
  - **Settings (`SettingsPage.jsx`):** Currency (`INR`, `USD`, `EUR`), theme toggle (dark navy default & light theme), compact mode, motion/privacy toggles (stored in `localStorage`), CSV import, JSON export, live `/api/health` diagnostics, and summary calculator.
  - **Admin View (`AdminPage.jsx`):** Client-side Web Crypto PBKDF2-SHA256 passcode gate (`sessionStorage` / `localStorage`) displaying only the currently authenticated user's session telemetry.
- **Real-Time Synchronization (SSE):**
  - `realtime.js` pushes `CONNECTED`, `TRANSACTION_CREATED`, `TRANSACTION_UPDATED`, `TRANSACTION_DELETED`, `BATCH_IMPORTED`, `CATEGORY_CREATED`, `CATEGORY_UPDATED`, `CATEGORY_DELETED`, `CATEGORIES_SYNCED`, `ANOMALIES_SYNCED`, `ANOMALY_UPDATED`, and `ANOMALY_DELETED` events strictly to the owning Firebase UID.

---

## 4. Complete Technology Stack

Verified directly against `FE/package.json`, `CE2/package.json`, and `CE1/` source files:

| Category | Technology | Verified Version / Config | What It Does & How It Is Used in ExpenseGuard |
| --- | --- | --- | --- |
| **Frontend Library** | React | `^18.3.1` (`FE/`) | Builds reusable UI pages and components (`AppLayout`, `TransactionModals`, `ProtectedRoute`, 13 route pages) in JSX. |
| **DOM Renderer** | React DOM | `^18.3.1` (`FE/`) | Mounts the root `<App />` inside `FE/index.html` (`createRoot(...).render(<StrictMode><App /></StrictMode>)` in `FE/src/main.jsx`). |
| **Build Tool & Dev Server** | Vite + `@vitejs/plugin-react` | `@vitejs/plugin-react ^4.3.2` (`vite` 7.3.8 in lockfile; dev `:5173`, preview `:4173`) | Provides fast HMR development server with `/api` proxy to `localhost:5000` and compiles production static assets into `FE/dist/`. |
| **Language & Markup** | JavaScript (ES Modules / CommonJS), HTML5, CSS3 | ES2022 (`eslint.config.js`) | Implements frontend React JSX modules (`FE/`), vanilla JS/HTML/CSS (`CE1/`), and CommonJS backend services (`CE2/`). |
| **Routing** | React Router DOM | `^6.26.2` (`FE/`) | Handles client-side SPA routing (`BrowserRouter`, `Routes`, `Route`, `NavLink`, `Navigate`, `useSearchParams`) in `FE/src/App.jsx`. |
| **State Management** | React Context API & Hooks | Built-in React (`AuthContext.jsx`, `ExpenseContext.jsx`, `useSettings.js`) | Centralizes Firebase auth state (`useAuth`), CE2 API/SSE data (`useExpenses`), and `localStorage` UI preferences without external state libraries. |
| **Visualization & Icons** | Custom CSS3 (`conic-gradient`, progress bars) + SVG / Unicode glyphs | Pure CSS & inline SVG (no external chart/icon package) | Renders the category donut chart, progress bars, risk badges, dark-navy radial theme, and light-mode theme. |
| **Legacy Frontend (`CE1/`)** | HTML5, CSS3, Vanilla JS, Firebase CDN (`10.12.0`), Web Crypto PBKDF2 | `CE1/` static modules | Preserves the original ExpenseGuard multi-page site (`CE1/javascript/firebase-auth.js` for Google Auth, `api.js` for CE2 storage, `app.js` for PBKDF2 local auth and `localStorage` fallback). |
| **Backend Runtime & Framework** | Node.js & Express.js | Node `>=18.0.0`, `express ^4.19.2` (`CE2/`) | Runs the REST & SSE API server organized strictly in MVC layers (`models/`, `controllers/`, `routes/`, `middleware/`, `config/`). |
| **Database & ODM** | MongoDB Atlas & Mongoose | `mongoose ^8.24.6` (`CE2/`) | Persists schema-validated `Transaction`, `Category`, and `Anomaly` documents with compound indexes and UID scoping (`CE2/server/config/db.js`). |
| **Authentication (Client & Server)** | Firebase Web SDK & Firebase Admin SDK | `firebase ^10.12.2` (`FE/`), `firebase-admin ^12.2.0` (`CE2/`) | Client SDK manages user sign-in and ID tokens; Admin SDK verifies `Bearer <token>` on every protected API request. |
| **Security & Middleware** | `cors`, `dotenv`, Node `dns` & `net` | `cors ^2.8.5`, `dotenv ^16.4.5` (`CE2/`) | Configures CORS origin allowlists, loads environment variables, validates `MONGODB_DNS_SERVERS` IP entries for SRV resolution, and isolates errors. |
| **Quality & Testing** | ESLint, `node:test`, Supertest | `eslint ^9.9.2`, `supertest ^7.0.0` | Runs static JSX/hooks linting in `FE/` and HTTP/MongoDB integration suites in `CE2/tests/`. |

---

## 5. System Architecture

### Module Breakdown (`CE1/`, `CE2/`, `FE/`)

- **`FE/` (Live React/Vite Frontend):** Deployed at `https://expenseguard-react.onrender.com`. This is the active frontend used for the live deployment. It converts the `CE1/` interface into React JSX components and connects all authenticated data flows to `CE2/`.
- **`CE2/` (Live Backend MVC API):** Deployed at `https://expenseguard-recurring-expense-anomaly.onrender.com`. Serves REST + SSE JSON APIs only (no static frontend serving), enforces Firebase Admin token authentication, runs statistical anomaly detection, and persists user data in MongoDB Atlas.
- **`CE1/` (Original HTML/CSS/JavaScript Application):** Preserved in its own folder with its original multi-page layout and stylesheets. Its authentication and persistence model differs from `FE/`:
  - **Google Sign-In:** Uses Firebase Web Authentication through [`CE1/javascript/firebase-auth.js`](./CE1/javascript/firebase-auth.js).
  - **Email/Password Sign-In & Sign-Up:** Continue to use the local PBKDF2-SHA256 authentication flow inside [`CE1/javascript/app.js`](./CE1/javascript/app.js).
  - **Cloud vs. Local Persistence:** Authenticated Firebase users communicate with the `CE2` REST/SSE API and MongoDB Atlas via [`CE1/javascript/api.js`](./CE1/javascript/api.js), while browser `localStorage` supports local and offline data handling.

### Architecture Diagram (`FE/` + `CE2/` Live Deployment & `CE1/`)

```mermaid
flowchart LR
    U["User Browser"] --> FE["FE: React 18 + Vite SPA"]
    U -. "Optional Legacy UI" .-> CE1["CE1: HTML / CSS / Vanilla JS"]

    FE -->|"Google / Email Sign-In & Password Reset"| FB["Firebase Authentication (Client SDK)"]
    FB -->|"Firebase ID Token (JWT)"| FE

    CE1 -->|"Google Sign-In (firebase-auth.js)"| FB
    CE1 -. "Email/Password (PBKDF2) & Local/Offline Data" .-> LS["Browser localStorage"]

    FE -->|"HTTPS + Authorization: Bearer ID Token (REST + SSE)"| API["CE2: Node.js + Express MVC API"]
    CE1 -->|"Authenticated Firebase Users (api.js)"| API

    subgraph CE2 ["CE2 MVC Backend"]
        direction TB
        MW["Middleware: verifyFirebaseToken.js"] --> RT["Routes: transactions, categories, anomalies"]
        RT --> CT["Controllers + Anomaly/Category Sync Utils"]
        CT --> MD["Mongoose Models + config/db.js"]
        CT --> SSE["realtime.js (Per-UID SSE Broadcaster)"]
    end

    MW -->|"admin.auth().verifyIdToken()"| FBA["Firebase Admin SDK"]
    MD -->|"UID-Scoped Queries"| DB[("MongoDB Atlas")]
```

---

## 6. Application Workflow

1. **Application Load & Session Initialization:**
   - Opening `https://expenseguard-react.onrender.com` mounts `AuthProvider` (`AuthContext.jsx`) and `ExpenseProvider` (`ExpenseContext.jsx`).
   - Firebase Client SDK restores persisted browser auth state (`browserLocalPersistence`) and supplies a token getter (`getFreshIdToken`) to `FE/src/services/api.js`.
2. **Authentication & Route Guarding:**
   - Unauthenticated users visiting protected routes (`/dashboard`, `/transactions`, `/categories`, `/budgets`, `/anomalies`, `/reports`, `/profile`, `/settings`) are redirected by `ProtectedRoute.jsx` to `/signin`.
   - Once signed in via Google or Email/Password, `ExpenseProvider` fetches `/api/transactions`, `/api/categories`, and `/api/anomalies` in parallel and opens an authenticated `fetch` SSE stream to `/api/transactions/stream`.
3. **Backend Request Pipeline (MVC):**
   - Incoming `/api/*` requests pass through CORS validation and JSON body parsing (`CE2/server/server.js`), then `verifyFirebaseToken` verifies the Bearer token via Firebase Admin SDK and attaches `{ uid, email, name }` to `req.user` (discarding any client-supplied `firebaseUid`).
   - Routes dispatch to controllers (`transactionController`, `categoryController`, `anomalyController`), which validate inputs, execute Mongoose queries scoped strictly by `{ firebaseUid: req.user.uid }`, run category/anomaly synchronization, emit UID-scoped SSE events, and return JSON DTOs.
4. **Statistical Anomaly Detection Flow (`anomalyDetector.js` & `anomalySync.js`):**
   - On `POST /api/transactions`, `PUT /api/transactions/:id`, `POST /api/transactions/batch`, or `POST /api/anomalies/detect`:
     - History for the user's target category is filtered; category mean ($\mu$) and population standard deviation ($\sigma$) are computed.
     - If $\ge 2$ category records exist: $Z = (X - \mu) / \sigma$ (when $\sigma > 0$) and $R = X / \mu$.
     - If $< 2$ records exist in that category: compares against the user's global mean across all categories.
     - Flags **High Risk** if $|Z| \ge 2.6$ or $R \ge 3.0$; **Medium Risk** if $|Z| \ge 1.8$ or $R \ge 1.6$.
     - `syncUserAnomalies()` upserts detected alerts into MongoDB's `anomalies` collection (preserving existing `reviewed` and `dismissed` statuses via `$setOnInsert: { status: "new" }`) and removes stale `new` records when edited back to normal or deleted.

### Transaction Mutation & Real-Time Sync Data Flow

```mermaid
sequenceDiagram
    participant User
    participant FE as "React FE (api.js)"
    participant MW as "CE2 verifyFirebaseToken"
    participant Ctrl as "transactionController"
    participant DB as "MongoDB Atlas"
    participant SSE as "realtime.js (SSE)"

    User->>FE: Submit new expense
    FE->>MW: POST /api/transactions (Bearer ID Token)
    MW->>MW: Verify JWT via Firebase Admin SDK
    MW->>Ctrl: Attach req.user.uid
    Ctrl->>DB: Fetch category history & compute anomalyMetadata
    Ctrl->>DB: Transaction.create() + ensureUserCategories()
    Ctrl->>DB: syncUserAnomalies() (upsert new/preserve reviewed)
    Ctrl->>SSE: broadcastToUser(uid, TRANSACTION_CREATED)
    Ctrl-->>FE: 201 Created (transaction JSON)
    SSE-->>FE: Event frame -> background refreshAll()
    FE-->>User: Update Dashboard totals, charts, categories & alerts
```

---

## 7. Folder Structure

```text
ExpenseGuard-GitHub/
├── CE1/                                        # Original HTML, CSS & JS version
│   ├── css/                                    # Dark-navy evaluation theme, auth, welcome, landing, page stylesheets
│   ├── data/
│   │   └── sample-transactions.csv             # Sample CSV dataset for import testing
│   ├── javascript/
│   │   ├── api.js                              # Authenticated REST & SSE client for CE2 backend
│   │   ├── firebase-auth.js                    # Firebase Modular Web SDK Google Sign-In module
│   │   ├── app.js                              # Core UI controller, local PBKDF2 email auth, localStorage fallback
│   │   ├── budgets.js                          # Budgets controller (CE2 /api/categories sync + localStorage fallback)
│   │   ├── categories.js                       # Category analytics, donut chart, MongoDB CRUD modal logic
│   │   ├── anomalies.js                        # Anomaly center UI, filters, detection breakdown, status triage
│   │   ├── transaction.js, reports.js, profile.js, settings.js, admin.js, storage.js
│   ├── pages/                                  # Standalone HTML views (welcome, signin, signup, transactions, anomalies, categories, budgets, reports, profile, settings, admin)
│   ├── presentation/                           # First evaluation presentation (.pptx)
│   ├── dashboard.html                          # CE1 main dashboard
│   ├── index.html                              # Redirects to pages/welcome.html
│   └── README.md
│
├── CE2/                                        # Node.js + Express MVC Backend API
│   ├── server/
│   │   ├── config/
│   │   │   ├── db.js                           # MongoDB Atlas connection & optional MONGODB_DNS_SERVERS SRV config
│   │   │   └── serviceAccountKey.json          # Local Firebase Admin key (gitignored)
│   │   ├── controllers/
│   │   │   ├── transactionController.js        # Transaction CRUD, batch import, SSE stream & anomaly listing
│   │   │   ├── categoryController.js           # Category CRUD, /init & /sync handlers
│   │   │   └── anomalyController.js            # Anomaly listing, /detect, status updates & dismissal
│   │   ├── middleware/
│   │   │   └── verifyFirebaseToken.js          # Firebase Admin Bearer verifier + isolated test-token guard
│   │   ├── models/
│   │   │   ├── Transaction.js                  # Transaction Mongoose schema & compound indexes
│   │   │   ├── Category.js                     # Category schema with unique (firebaseUid, name) index
│   │   │   └── Anomaly.js                      # Anomaly schema referencing Transaction with unique (firebaseUid, transactionId)
│   │   ├── routes/
│   │   │   ├── transactions.js                 # /api/transactions endpoints + SSE stream route
│   │   │   ├── categories.js                   # /api/categories endpoints
│   │   │   └── anomalies.js                    # /api/anomalies endpoints
│   │   ├── utils/
│   │   │   ├── anomalyDetector.js              # Z-score & pattern-ratio engine
│   │   │   ├── anomalySync.js                  # Idempotent anomaly DB sync & stale cleanup
│   │   │   ├── categorySync.js                 # Case-insensitive idempotent category upserts
│   │   │   └── realtime.js                     # Per-UID SSE client registry & broadcaster
│   │   └── server.js                           # Express entry point, CORS, /api/health, error handler
│   ├── tests/
│   │   ├── api.test.js                         # Auth, transaction CRUD, batch, auto-sync & cross-user tests
│   │   ├── categories.test.js                  # Category CRUD, duplicate guards & init tests
│   │   └── anomalies.test.js                   # Detection, idempotency, review status & delete tests
│   ├── .env.example                            # Backend environment variable placeholders
│   ├── package.json                            # Scripts: start, dev, test
│   └── README.md
│
├── FE/                                         # Live React + Vite Frontend
│   ├── public/data/sample-transactions.csv     # Sample CSV accessible as static asset
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppLayout.jsx                   # Shared sidebar, mobile drawer, SSE pill, profile dropdown
│   │   │   ├── ProtectedRoute.jsx              # Redirects unauthenticated users to /signin
│   │   │   └── TransactionModals.jsx           # Add/edit form modal & detail/Z-score breakdown modal
│   │   ├── context/
│   │   │   ├── AuthContext.jsx                 # Firebase sign-in, sign-up, password reset, ID token provider
│   │   │   └── ExpenseContext.jsx              # Centralized transactions/categories/anomalies state + SSE listener
│   │   ├── hooks/
│   │   │   └── useSettings.js                  # Theme, currency, compact mode & privacy preferences hook
│   │   ├── pages/                              # Welcome, SignIn, SignUp, ResetPassword, Dashboard, Transactions, Categories, Budgets, Anomalies, Reports, Profile, Settings, Admin
│   │   ├── services/
│   │   │   ├── api.js                          # Fetch REST + SSE client injecting Bearer token
│   │   │   └── firebase.js                     # Firebase Web SDK v10 setup & auth helpers
│   │   ├── styles/                             # Preserved CE1 dark/light CSS + fe-overrides.css
│   │   ├── utils/
│   │   │   ├── anomalyMath.js                  # Client breakdown calculator aligned with backend formulas
│   │   │   └── format.js                       # Currency, date, CSV parser & PBKDF2 admin gate utilities
│   │   ├── App.jsx                             # React Router route configuration
│   │   └── main.jsx                            # Stylesheet cascade & React root render
│   ├── .env.example                            # Frontend Vite environment placeholders
│   ├── eslint.config.js                        # ESLint flat config
│   ├── index.html                              # HTML shell + pre-paint theme/preference script
│   ├── package.json                            # Scripts: dev, build, preview, lint, check
│   ├── vite.config.js                          # Port 5173 + /api proxy to localhost:5000
│   └── README.md
│
├── .gitignore                                  # Excludes .env*, serviceAccountKey*.json, keys, node_modules, dist
└── README.md                                   # Project documentation (this file)
```

---

## 8. Local Installation and Setup

### Prerequisites

- **Node.js** `>= 18.0.0` and **npm** (`>= 9`)
- **Git**
- **MongoDB Atlas** cluster (or local MongoDB running on `127.0.0.1:27017` for automated backend tests)
- **Firebase Project** with Authentication enabled (Google Sign-In and Email/Password providers) and a Firebase Admin service account

### Step 1: Clone the Repository

```powershell
git clone https://github.com/Bhavyakakkar24/ExpenseGuard-recurring-expense-anomaly-detector.git
Set-Location ExpenseGuard-recurring-expense-anomaly-detector
```

### Step 2: Backend Setup (`CE2/`)

```powershell
Set-Location CE2
npm install
Copy-Item .env.example .env
```

Configure `CE2/.env` (placeholder template):

```dotenv
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<YOUR_DB_USER>:<YOUR_DB_PASSWORD>@<YOUR_CLUSTER>.mongodb.net/expenseguard?retryWrites=true&w=majority
# Optional DNS override if local Node.js SRV lookup throws EBADRESP:
# MONGODB_DNS_SERVERS=8.8.8.8,8.8.4.4

# Option A: Service account file path
FIREBASE_SERVICE_ACCOUNT_PATH=./server/config/serviceAccountKey.json
# Option B (alternative to file):
# FIREBASE_PROJECT_ID=your-firebase-project-id
# FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-firebase-project-id.iam.gserviceaccount.com
# FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_FIREBASE_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"

CLIENT_ORIGIN=http://localhost:5000,http://localhost:5500,http://localhost:8000,http://127.0.0.1:5500,http://127.0.0.1:8000
```

Place your downloaded Firebase Admin JSON key at `CE2/server/config/serviceAccountKey.json` (gitignored) or supply the inline environment variables above.

### Step 3: React Frontend Setup (`FE/`)

Open a new PowerShell window from the repository root:

```powershell
Set-Location FE
npm install
Copy-Item .env.example .env
```

Configure `FE/.env` (public Web App config only — never place Admin keys or MongoDB URIs in `FE/`):

```dotenv
VITE_API_BASE_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

### Step 4: Start the Servers

- **Start Backend (`CE2/`, Terminal 1):**
  ```powershell
  Set-Location CE2
  npm start
  ```
  Runs Express API on `http://localhost:5000`.
- **Start React Frontend (`FE/`, Terminal 2):**
  ```powershell
  Set-Location FE
  npm run dev
  ```
  Runs Vite dev server on `http://localhost:5173` (strict port defined in `FE/vite.config.js`). `npm run preview` serves a production build on port `4173`.
- **Optional — Serve `CE1/` (`Terminal 3`):**
  ```powershell
  Set-Location CE1
  npx serve .
  ```

### Step 5: Verify Local Setup

```powershell
Invoke-WebRequest -UseBasicParsing "http://localhost:5000/api/health"
```
Verify the JSON payload shows `"status": "ok"`, `"database": { "status": "connected", "readyState": 1 }`, and `"auth": { "firebaseAdminConfigured": true }`, then open `http://localhost:5173` in a browser.

---

## 9. API Documentation

Base URL (Local): `http://localhost:5000` | Base URL (Live): `https://expenseguard-recurring-expense-anomaly.onrender.com`

All protected routes require header `Authorization: Bearer <FIREBASE_ID_TOKEN>`.

### Health & Info

| Method | Route | Auth | Purpose | Response Behavior |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Public | API service info & endpoint directory | `200 OK` with application name, version `2.0.0`, and route map |
| `GET` | `/api/health` | Public | Server, MongoDB, and Firebase Admin health check | `200 OK` with uptime, `database.status`/`readyState`, and `auth.firebaseAdminConfigured` |

### Transactions (`/api/transactions`)

| Method | Route | Auth | Purpose | Request Body / Query | Typical Response |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/transactions` | Bearer | List user's transactions sorted by `date` desc | — | `200 OK` `{ success, count, data }` |
| `POST` | `/api/transactions` | Bearer | Create transaction, sync category & anomalies, emit SSE | `{ date (YYYY-MM-DD), category, description, amount (>0), isRecurring?, paymentMethod?, tags? }` | `201 Created` `{ success, message, data }` or `400` validation error |
| `POST` | `/api/transactions/batch` | Bearer | Bulk import up to 500 transactions + sync categories & anomalies | `{ items: [...] }` or JSON array | `201 Created` `{ success, count, skipped, data }` |
| `GET` | `/api/transactions/anomalies` | Bearer | Compute and return anomalous transactions via `findAnomalies()` | — | `200 OK` `{ success, count, data }` |
| `PUT` | `/api/transactions/:id` | Bearer | Update owned transaction, recompute metadata, sync categories & anomalies | Partial allowed fields (`date`, `category`, `description`, `amount`, `isRecurring`, `paymentMethod`, `tags`) | `200 OK` `{ success, data }`, `400` bad ID, or `404` if not owned/found |
| `DELETE` | `/api/transactions/:id` | Bearer | Delete owned transaction and linked anomaly records | — | `200 OK` `{ success, id }` or `404` |
| `GET` | `/api/transactions/stream` | Bearer or `?token=` | Establish real-time SSE stream scoped to user UID | Header `Authorization: Bearer ...` or query `token` | `200` `text/event-stream` emitting `CONNECTED` & mutation JSON frames |

### Categories (`/api/categories`)

| Method | Route | Auth | Purpose | Request Body | Typical Response |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/categories` | Bearer | List user categories sorted alphabetically | — | `200 OK` `{ success, count, data }` |
| `POST` | `/api/categories` | Bearer | Create new category with unique per-user name check | `{ name (<=60 chars), icon?, color?, monthlyLimit? (>=0), description? }` | `201 Created` `{ success, data }` or `400` duplicate/invalid |
| `POST` | `/api/categories/init` | Bearer | Idempotently create missing categories from existing transactions | — | `200 OK` `{ success, createdCount, categories }` |
| `POST` | `/api/categories/sync` | Bearer | Alias to `initOrSyncCategories` | — | `200 OK` `{ success, createdCount, categories }` |
| `PUT` | `/api/categories/:id` | Bearer | Update category metadata or monthly budget limit (`monthlyLimit`) | `{ name?, icon?, color?, monthlyLimit?, description? }` | `200 OK` `{ success, data }` or `400`/`404` |
| `DELETE` | `/api/categories/:id` | Bearer | Delete owned category document (preserves transactions) | — | `200 OK` `{ success, id }` or `404` |

### Anomalies (`/api/anomalies`)

| Method | Route | Auth | Purpose | Request Body / Query | Typical Response |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/anomalies` | Bearer | List persisted anomalies (auto-syncs on first empty load if user has transactions) | Optional query `?status=new|reviewed|dismissed` & `?severity=low|medium|high` | `200 OK` `{ success, count, data }` |
| `POST` | `/api/anomalies/detect` | Bearer | Run statistical detector across user transactions and persist anomalies | — | `200 OK` `{ success, count, data }` |
| `POST` | `/api/anomalies/sync` | Bearer | Alias to `detectAnomalies` | — | `200 OK` `{ success, count, data }` |
| `GET` | `/api/anomalies/:id` | Bearer | Fetch single persisted anomaly owned by user | — | `200 OK` `{ success, data }` or `400`/`404` |
| `PATCH` | `/api/anomalies/:id` | Bearer | Update triage status (`new`, `reviewed`, or `dismissed`) | `{ status }` | `200 OK` `{ success, data }` or `400`/`404` |
| `DELETE` | `/api/anomalies/:id` | Bearer | Remove anomaly document from MongoDB (preserves underlying transaction) | — | `200 OK` `{ success, id }` or `404` |

---

## 10. Database Design

All persistence uses MongoDB with three Mongoose models defined under `CE2/server/models/`:

1. **`Transaction` (`transactions` collection):**
   - Stores `firebaseUid` (String, required, indexed), `date` (`YYYY-MM-DD`, indexed), `category` (enum of 13 predefined categories: `Food`, `Dining`, `Groceries`, `Transport`, `Shopping`, `Utilities`, `Rent`, `Mobile / Internet`, `Entertainment`, `Healthcare`, `Education`, `Subscriptions`, `Other`), `description` (<= 200 chars), `amount` (> 0), `isRecurring`, `paymentMethod`, `tags`, `anomalyMetadata` (`zScore`, `patternRatio`, `riskLevel`, `isAnomaly`), and timestamps.
   - Compound indexes: `{ firebaseUid: 1, date: -1 }` and `{ firebaseUid: 1, category: 1 }`.
2. **`Category` (`categories` collection):**
   - Stores `firebaseUid`, `name` (<= 60 chars), `icon`, `color`, `description`, `monthlyLimit` (`>= 0`, used by both Categories and Budgets views), and timestamps.
   - Compound unique index: `{ firebaseUid: 1, name: 1 }` prevents duplicate category names per user while allowing identical category names across different users.
3. **`Anomaly` (`anomalies` collection):**
   - Stores `firebaseUid`, `transactionId` (`ObjectId` referencing `Transaction`), snapshot transaction fields (`description`, `amount`, `category`, `date`), `anomalyType`, `severity` (`low`/`medium`/`high`), `detectionReason`, `score` (Z-score), `patternRatio`, `status` (`new`/`reviewed`/`dismissed`), `detectedAt`, and timestamps.
   - Compound indexes: `{ firebaseUid: 1, transactionId: 1 }` (`unique: true`) and `{ firebaseUid: 1, severity: 1 }`.

```mermaid
erDiagram
    FIREBASE_USER ||--o{ TRANSACTION : "owns (firebaseUid)"
    FIREBASE_USER ||--o{ CATEGORY : "owns (firebaseUid)"
    FIREBASE_USER ||--o{ ANOMALY : "owns (firebaseUid)"
    TRANSACTION ||--o| ANOMALY : "referenced by (transactionId)"

    TRANSACTION {
        ObjectId _id PK
        string firebaseUid
        string date
        string category
        string description
        number amount
        boolean isRecurring
        string paymentMethod
        object anomalyMetadata
    }

    CATEGORY {
        ObjectId _id PK
        string firebaseUid
        string name
        string icon
        string color
        number monthlyLimit
        string description
    }

    ANOMALY {
        ObjectId _id PK
        string firebaseUid
        ObjectId transactionId FK
        string severity
        number score
        number patternRatio
        string status
        string detectionReason
    }
```

---

## 11. Authentication and Security

- **Firebase Authentication (`FE/` & `CE1/`):**
  - `FE/` connects to Firebase project `expense-guard-ba97e` via `FE/src/services/firebase.js` for Google Sign-In, email/password sign-in/sign-up, and password reset verification/confirmation.
  - `CE1/` uses `CE1/javascript/firebase-auth.js` for Firebase Google Sign-In and `CE1/javascript/app.js` PBKDF2-SHA256 hashing for local email/password flows.
- **Server-Side Token Verification (`CE2/`):**
  - `CE2/server/middleware/verifyFirebaseToken.js` initializes `firebase-admin` from `FIREBASE_SERVICE_ACCOUNT_PATH` (`./server/config/serviceAccountKey.json`), `FIREBASE_SERVICE_ACCOUNT_KEY`, inline env credentials, or `GOOGLE_APPLICATION_CREDENTIALS`.
  - Every protected route validates `Authorization: Bearer <token>` using `admin.auth().verifyIdToken()` and derives `req.user.uid` strictly from the verified token.
  - Cross-user tampering is prevented by filtering every Mongoose `find`, `findOneAndUpdate`, and `findOneAndDelete` query by `{ _id: id, firebaseUid: req.user.uid }`.
- **Test-Token Guardrail:** `test-token-<uid>` bypass tokens are strictly blocked unless `NODE_ENV === "test"` AND `ALLOW_TEST_AUTH_BYPASS === "true"` AND the database is not a `.mongodb.net` cloud cluster.
- **CORS & Input Validation:** In `development`, `CE2/server/server.js` allows configured `CLIENT_ORIGIN` values plus `localhost` / `127.0.0.1` ports; in `production`, only explicit `CLIENT_ORIGIN` origins are permitted (alongside requests without an `Origin` header such as server-side health checks). Transaction amounts, dates, descriptions, categories, and ObjectIds are validated in controllers, with Mongoose errors normalized by the centralized error middleware.
- **Credential Hygiene:** `.gitignore` ignores all `.env*` secrets, `serviceAccountKey*.json`, `*firebase-adminsdk*.json`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, and `*.crt`, leaving only placeholder `.env.example` files tracked.

---

## 12. Testing and Quality Assurance

### Automated Backend Integration Suite (`CE2/`)

```powershell
Set-Location CE2
npm test
```

Runs `node --test tests/api.test.js tests/categories.test.js tests/anomalies.test.js` using Supertest against a local MongoDB instance (`127.0.0.1:27017` or `TEST_MONGODB_URI`):

- **`tests/api.test.js`:** Tests `/api/health`, missing/malformed/invalid Bearer token `401` rejections, SSE `401` guard, transaction validation, `firebaseUid` anti-tampering, cross-user update/delete isolation (`404`), CSV batch import, computed anomalies endpoint, and automatic category/anomaly synchronization (`POST`, `PUT`, `DELETE`, `POST /batch`).
- **`tests/categories.test.js`:** Tests category `401` auth guards, creation validation, duplicate category prevention per user (while allowing two users to share category names), updates, rename collision prevention, cross-user isolation, non-destructive deletion, and `/api/categories/init` idempotency.
- **`tests/anomalies.test.js`:** Tests anomaly auth guards, statistical persistence on `/api/anomalies/detect`, idempotent repeat runs, normal baseline behavior, cross-user isolation, status updates (`reviewed`), invalid status rejection, and non-destructive anomaly deletion.
- Latest verified run covered **56 tests across 24 suites (56 passed, 0 failed)**.

### Frontend Static Analysis & Production Build (`FE/`)

```powershell
Set-Location FE
npm run lint
npm run build
```

- `npm run lint`: Runs ESLint (`eslint .`) across `FE/src/` (`0` errors; two pre-existing `react-refresh/only-export-components` hook-export warnings in `AuthContext.jsx` and `ExpenseContext.jsx`).
- `npm run build`: Runs `vite build` to bundle `FE/dist/` cleanly.

### Manual & Live Verification Checklist

Automated tests use local MongoDB and isolated `test-token-*` headers rather than live Firebase OAuth popups. For full end-to-end verification:
1. Confirm `GET https://expenseguard-recurring-expense-anomaly.onrender.com/api/health` returns `200 OK` with `"database": { "status": "connected" }`.
2. Open `https://expenseguard-react.onrender.com`, sign in via Google, add/edit/delete transactions, import `sample-transactions.csv`, verify Category and Budget limits, trigger **Detect & Sync**, inspect Z-score breakdown, and verify live SSE updates across two open browser tabs.

---

## 13. Deployment Guide

The repository runs on **GitHub + Render + MongoDB Atlas + Firebase Console**:

1. **GitHub Source Repository:** Push updates to `Bhavyakakkar24/ExpenseGuard-recurring-expense-anomaly-detector`.
2. **MongoDB Atlas:** Provision a cluster, configure Database User credentials, configure Network Access IP rules for Render egress, and copy the `mongodb+srv://` connection string.
3. **Firebase Console (`expense-guard-ba97e`):**
   - Add your Render frontend domain (`expenseguard-react.onrender.com`) under **Authentication -> Settings -> Authorized domains**.
   - Enable desired sign-in providers (**Google** and, when password auth/reset is used, **Email/Password**) under **Authentication -> Sign-in method**.
   - Export a Service Account key for the backend Admin SDK.
4. **Render Backend Web Service (`CE2/`):**
   - Root Directory: `CE2` | Build Command: `npm install` | Start Command: `npm start`
   - Environment Variables: `NODE_ENV=production`, `PORT` (provided by Render), `MONGODB_URI`, Firebase Admin credentials (`FIREBASE_SERVICE_ACCOUNT_KEY` or `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`), and `CLIENT_ORIGIN=https://expenseguard-react.onrender.com`.
   - Live Endpoint: [https://expenseguard-recurring-expense-anomaly.onrender.com](https://expenseguard-recurring-expense-anomaly.onrender.com)
5. **Render Frontend Static Site (`FE/`):**
   - Root Directory: `FE` | Build Command: `npm install && npm run build` | Publish Directory: `dist`
   - Configure SPA rewrite (`/* -> /index.html`) so direct visits to `/signin`, `/signup`, `/reset-password`, and `/dashboard` resolve cleanly in React Router.
   - Environment Variables: `VITE_API_BASE_URL=https://expenseguard-recurring-expense-anomaly.onrender.com` and the `VITE_FIREBASE_*` public Web App variables.
   - Live Endpoint: [https://expenseguard-react.onrender.com](https://expenseguard-react.onrender.com)

---

## 14. Limitations and Future Enhancements

### Current Limitations

- **Firebase Email/Password Console Dependency:** While Google Sign-In is configured cleanly, live verification against `expense-guard-ba97e` observed `PASSWORD_LOGIN_DISABLED` until the Email/Password provider is explicitly enabled in Firebase Console -> Authentication -> Sign-in method.
- **Shared Budget Persistence Model:** Budgets are stored via `Category.monthlyLimit` on `/api/categories` rather than an independent budgets collection or historical monthly budget snapshots.
- **Transaction Form Fields vs. Model Capabilities:** The backend `Transaction` schema already stores `isRecurring`, `paymentMethod`, and `tags`, whereas the current React Add/Edit modal focuses on `date`, `category`, `description`, and `amount`.
- **Client-Side Preferences & Admin Gate:** UI theme, currency, and privacy settings persist locally per browser (`localStorage`), and the Admin portal (`/admin`) uses a client-side PBKDF2 passcode gate displaying only the logged-in user's telemetry rather than server-enforced RBAC.
- **SSE Token Delivery Differences:** `FE/` passes Bearer tokens cleanly via `fetch()` headers to `/api/transactions/stream`, whereas `CE1/javascript/api.js` still passes the token in the `EventSource` query parameter.

### Planned Future Enhancements

- Expose `isRecurring`, `paymentMethod`, and `tags` inputs inside the `FE/` transaction form and add dedicated recurring-subscription calendar tracking and due-date reminders.
- Add a dedicated MongoDB `Budget` model and `/api/budgets` endpoints with historical monthly budget vs. actual trend analytics.
- Introduce server-side role-based access control (Firebase Custom Claims) if multi-user administration endpoints are added.
- Add automated frontend component and end-to-end tests (e.g., Vitest / Playwright) alongside a GitHub Actions CI workflow running both `CE2/` and `FE/` checks on every pull request.

---

## 15. Acknowledgements and Conclusion

### Acknowledgements

- Built by the **ExpenseGuard Team** (`Bhavya Kakkar`, with contributions from `Denish` and `Muskan` in repository commit history) as part of **Chitkara University Continuous Evaluation** coursework.
- Powered by Express.js, MongoDB Atlas, Mongoose, React, Vite, and Firebase Authentication.
- Licensed under the **MIT License** (per [`CE2/package.json`](./CE2/package.json)).

### Conclusion

ExpenseGuard delivers a complete, well-structured full-stack financial monitoring solution—spanning the original `CE1/` HTML/CSS/JS prototype, the decoupled `CE2/` Node.js/Express MVC REST and SSE backend, and the modern `FE/` React + Vite client—with live Render deployment, MongoDB Atlas persistence, Firebase token security, and explainable statistical anomaly detection.
