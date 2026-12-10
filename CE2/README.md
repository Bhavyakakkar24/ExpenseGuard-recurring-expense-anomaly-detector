# ExpenseGuard — CE-2 (Backend-Only Express MVC & APIs)

`CE2/` is the backend-only Node.js + Express REST and Server-Sent Events (SSE) API server following an MVC architecture (`models/`, `controllers/`, `routes/`) backed by **MongoDB Atlas** and **Firebase Admin SDK** token verification.

## MVC Architecture
```text
CE2/
├── server/
│   ├── server.js                         # Express entry point, CORS, health & error middleware (API-only)
│   ├── config/                           # Database connection & ignored local credentials (serviceAccountKey.json)
│   │   └── db.js                         # MongoDB Atlas connection & optional SRV DNS configuration
│   ├── controllers/                      # Request validation, business logic & response formatting
│   │   ├── anomalyController.js
│   │   ├── categoryController.js
│   │   └── transactionController.js
│   ├── middleware/
│   │   └── verifyFirebaseToken.js        # Firebase Admin ID token verification (+ isolated test bypass guard)
│   ├── models/                           # Mongoose schemas & compound indexes
│   │   ├── Anomaly.js
│   │   ├── Category.js
│   │   └── Transaction.js
│   ├── routes/                           # Express route definitions & auth middleware binding
│   │   ├── anomalies.js
│   │   ├── categories.js
│   │   └── transactions.js
│   └── utils/                            # Shared statistical & sync utilities
│       ├── anomalyDetector.js
│       ├── anomalySync.js
│       ├── categorySync.js
│       └── realtime.js                   # Per-UID SSE broadcast manager
├── tests/                                # Automated integration tests (node:test + Supertest)
│   ├── anomalies.test.js
│   ├── api.test.js
│   └── categories.test.js
├── .env.example                          # Environment variables template
└── package.json
```

## Setup & Running
1. Install dependencies inside `CE2/`:
   ```bash
   cd CE2
   npm install
   ```
2. Configure environment variables:
   - Copy `.env.example` to `.env` and fill in `MONGODB_URI` and Firebase Admin credentials (or place your Firebase service account JSON at `server/config/serviceAccountKey.json`).
   - If your local Node.js DNS resolver returns `EBADRESP` for `mongodb+srv://` SRV lookups, set `MONGODB_DNS_SERVERS=8.8.8.8,8.8.4.4` in `.env`.
3. Start the API server:
   ```bash
   npm start
   ```
4. Run automated tests (requires local MongoDB on `127.0.0.1:27017` or `TEST_MONGODB_URI`):
   ```bash
   npm test
   ```

## REST & SSE Endpoints
- `GET /` — Backend API status & endpoint directory
- `GET /api/health` — Server, MongoDB connection state, and Firebase Admin initialization status
- `GET|POST /api/transactions`, `PUT|DELETE /api/transactions/:id`, `POST /api/transactions/batch`, `GET /api/transactions/anomalies`, `GET /api/transactions/stream` *(SSE)*
- `GET|POST /api/categories`, `POST /api/categories/init`, `POST /api/categories/sync`, `PUT|DELETE /api/categories/:id`
- `GET /api/anomalies`, `POST /api/anomalies/detect`, `POST /api/anomalies/sync`, `GET|PATCH|DELETE /api/anomalies/:id`
