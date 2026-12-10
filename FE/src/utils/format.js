export const ALLOWED_CATEGORIES = [
  "Food",
  "Dining",
  "Groceries",
  "Transport",
  "Shopping",
  "Utilities",
  "Rent",
  "Mobile / Internet",
  "Entertainment",
  "Healthcare",
  "Education",
  "Subscriptions",
  "Other",
];

export const CATEGORY_ICONS = {
  Food: "🍜",
  Dining: "🍜",
  Groceries: "🛒",
  Transport: "🚕",
  Shopping: "🛍️",
  Utilities: "💡",
  Rent: "🏠",
  "Mobile / Internet": "📱",
  Entertainment: "🎬",
  Healthcare: "💊",
  Education: "📚",
  Subscriptions: "💳",
  Other: "✨",
};

const CURRENCY_SYMBOLS = {
  INR: "₹",
  USD: "$",
  EUR: "€",
};

export function getCurrencySymbol(currencyCode = "INR") {
  return CURRENCY_SYMBOLS[currencyCode] || "₹";
}

export function formatCurrency(amount, currencyCode = "INR") {
  const num = Number(amount) || 0;
  const symbol = getCurrencySymbol(currencyCode);
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  return `${symbol}${num.toLocaleString(locale, {
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateString) {
  if (!dateString) return "—";
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getUserInitials(name = "") {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "EG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function normalizeCsvCategory(rawCategory = "", description = "") {
  const clean = String(rawCategory || "").trim();
  const matched = ALLOWED_CATEGORIES.find(
    (c) => c.toLowerCase() === clean.toLowerCase()
  );
  if (matched) return matched;

  const text = `${clean} ${description}`.toLowerCase();
  if (/zomato|swiggy|food|lunch|dinner|cafe|coffee|pizza|burger/.test(text)) return "Food";
  if (/uber|ola|metro|bus|cab|fuel|petrol|flight|train|taxi/.test(text)) return "Transport";
  if (/amazon|flipkart|mall|clothes|shoes|shop/.test(text)) return "Shopping";
  if (/netflix|spotify|prime|subscription|cloud/.test(text)) return "Subscriptions";
  if (/electricity|water|gas|power|bill|utilit/.test(text)) return "Utilities";
  if (/rent|lease|apartment/.test(text)) return "Rent";
  if (/airtel|jio|wifi|broadband|mobile|internet|recharge/.test(text)) return "Mobile / Internet";
  if (/grocery|groceries|milk|supermarket|mart/.test(text)) return "Groceries";
  if (/hospital|clinic|pharmacy|medicine|doctor|health/.test(text)) return "Healthcare";
  if (/movie|cinema|concert|game|entertain/.test(text)) return "Entertainment";
  if (/course|book|tuition|school|college|edu/.test(text)) return "Education";
  return "Other";
}

function splitCsvRow(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parse a CSV string with Date,Category,Description,Amount columns into CE2 batch payloads.
 */
export function parseTransactionsCsv(csvText) {
  const lines = String(csvText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const headerCells = splitCsvRow(lines[0]).map((h) => h.toLowerCase());
  const hasHeader =
    headerCells.includes("amount") ||
    headerCells.includes("date") ||
    headerCells.includes("description");

  const startIdx = hasHeader ? 1 : 0;
  const dateIdx = hasHeader && headerCells.indexOf("date") !== -1 ? headerCells.indexOf("date") : 0;
  const catIdx = hasHeader && headerCells.indexOf("category") !== -1 ? headerCells.indexOf("category") : 1;
  const descIdx =
    hasHeader && headerCells.indexOf("description") !== -1 ? headerCells.indexOf("description") : 2;
  const amtIdx = hasHeader && headerCells.indexOf("amount") !== -1 ? headerCells.indexOf("amount") : 3;

  const items = [];
  for (let i = startIdx; i < lines.length; i++) {
    const row = splitCsvRow(lines[i]);
    if (row.length < 2) continue;

    const rawAmt = String(row[amtIdx] ?? "").replace(/[₹$,\s]/g, "");
    const amount = Number(rawAmt);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    let date = String(row[dateIdx] || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      date = new Date().toISOString().slice(0, 10);
    }

    const description = String(row[descIdx] || "Imported Expense").trim().slice(0, 200);
    const category = normalizeCsvCategory(row[catIdx], description);

    items.push({
      date,
      category,
      description: description || "Imported Expense",
      amount: Number(amount.toFixed(2)),
    });
  }

  return items;
}

// ============================================================
// LOCAL ADMIN PASSCODE (Web Crypto PBKDF2-SHA256)
// Matches CE1 security hardening; strictly client-side gate.
// ============================================================
const PBKDF2_ITERATIONS = 100000;
const ADMIN_PASSCODE_KEY = "expenseGuardAdminPasscode";
const ADMIN_SESSION_KEY = "expenseGuardAdminAuth";

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  const clean = String(hex || "").trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.substr(i * 2, 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(passcode, saltHex, iterations = PBKDF2_ITERATIONS) {
  if (!window.crypto?.subtle) {
    throw new Error("Web Crypto API is unavailable in this browser context.");
  }
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passcode),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await window.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToBytes(saltHex),
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export function hasStoredAdminPasscode() {
  try {
    const raw = localStorage.getItem(ADMIN_PASSCODE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.passwordHash && parsed?.passwordSalt);
  } catch {
    return false;
  }
}

export function isAdminSessionActive() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
}

export function clearAdminSession() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export async function verifyOrCreateAdminPasscode(passcode) {
  const trimmed = String(passcode || "").trim();
  let stored = null;
  try {
    const raw = localStorage.getItem(ADMIN_PASSCODE_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = null;
  }

  if (stored?.passwordHash && stored?.passwordSalt) {
    const derived = await derivePbkdf2Hex(
      trimmed,
      stored.passwordSalt,
      stored.passwordIterations || PBKDF2_ITERATIONS
    );
    if (constantTimeEqual(derived, stored.passwordHash)) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
      return { ok: true };
    }
    return { ok: false, error: "Invalid admin passcode." };
  }

  if (trimmed.length < 8) {
    return { ok: false, error: "Admin passcode must be at least 8 characters." };
  }

  const salt = new Uint8Array(16);
  window.crypto.getRandomValues(salt);
  const passwordSalt = bytesToHex(salt);
  const passwordHash = await derivePbkdf2Hex(trimmed, passwordSalt, PBKDF2_ITERATIONS);
  localStorage.setItem(
    ADMIN_PASSCODE_KEY,
    JSON.stringify({
      passwordHash,
      passwordSalt,
      passwordAlgorithm: "PBKDF2-SHA256",
      passwordIterations: PBKDF2_ITERATIONS,
    })
  );
  sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
  return { ok: true, created: true };
}
