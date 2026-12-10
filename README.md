# ExpenseGuard — Recurring Expense Anomaly Detector

ExpenseGuard is organized into a 3-part monorepo containing the original HTML/CSS/JS frontend connected to the backend API (`CE1/`), the backend-only Express MVC API (`CE2/`), and the React + Vite frontend (`FE/`).

## Repository Structure
```text
ExpenseGuard-GitHub/
├── CE1/          # Original HTML, CSS & JS app (Firebase Google Sign-In + CE2 API, local PBKDF2 email auth & localStorage)
├── CE2/          # Backend-only Node.js + Express MVC REST & SSE APIs (MongoDB Atlas + Firebase Admin)
├── FE/           # React + Vite frontend (Firebase Client Auth + CE2 REST/SSE integration)
├── .gitignore    # Root ignore rules protecting nested .env, serviceAccountKey.json, node_modules & builds
└── README.md     # Monorepo overview
```

## Subprojects

| Folder | Responsibility | Stack | Guide |
| --- | --- | --- | --- |
| [`CE1/`](./CE1/) | Original HTML/CSS/JS web app (Firebase Google Auth + CE2 API persistence; local PBKDF2 email/password auth & `localStorage` support) | HTML, CSS, Vanilla JS, Firebase Web SDK | [CE1/README.md](./CE1/README.md) |
| [`CE2/`](./CE2/) | Backend-only REST & SSE API server (MVC) | Node.js, Express, Mongoose, Firebase Admin, `node:test` | [CE2/README.md](./CE2/README.md) |
| [`FE/`](./FE/) | Full-stack React SPA consuming CE2 & Firebase | React 18, Vite, React Router, Firebase Web SDK | [FE/README.md](./FE/README.md) |

## How to Run Locally

### 1. Run CE2 (Backend API Server — Port `5000`)
```powershell
cd CE2
npm install
# Configure CE2/.env and CE2/server/config/serviceAccountKey.json (see CE2/README.md)
npm start
```

### 2. Run FE (React Frontend — Port `5173`)
In a separate terminal while `CE2` is running on `http://localhost:5000`:
```powershell
cd FE
npm install
# Configure FE/.env from FE/.env.example (see FE/README.md)
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### 3. Run CE1 (Original HTML/CSS/JS App with CE2 Persistence)
Start `CE2` on port `5000`, then in a separate terminal serve `CE1/`:
```powershell
cd CE1
npx serve .
```
Open the served URL (or use VS Code Live Server on `CE1/index.html`):
- **Google Sign-In:** Uses Firebase Web Authentication (`CE1/javascript/firebase-auth.js`); authenticated Firebase users persist data to MongoDB Atlas via the CE2 REST/SSE API (`CE1/javascript/api.js`).
- **Email/password sign-in and sign-up:** Use the local PBKDF2 authentication flow (`CE1/javascript/app.js`), with browser `localStorage` supporting local/offline data handling.

## Verification Commands
Run inside the respective subproject folder:
- **CE2 Backend Integration Tests (`CE2/`):** `npm test`
- **FE Lint & Production Build (`FE/`):** `npm run lint` and `npm run build`

## Security Notes
- Never commit `.env` or Firebase service account JSON files (`CE2/.env`, `CE2/server/config/serviceAccountKey.json`, and `FE/.env` are excluded by the root `.gitignore`).
- `CE2/.env.example` and `FE/.env.example` contain placeholders only.
