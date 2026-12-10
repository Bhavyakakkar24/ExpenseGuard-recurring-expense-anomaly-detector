import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/style.css";
import "./styles/auth.css";
import "./styles/welcome.css";
import "./styles/transactions.css";
import "./styles/transaction.css";
import "./styles/budgets.css";
import "./styles/evaluation.css";
import "./styles/landing.css";
import "./styles/categories.css";
import "./styles/anomalies.css";
import "./styles/admin.css";
import "./styles/fe-overrides.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
