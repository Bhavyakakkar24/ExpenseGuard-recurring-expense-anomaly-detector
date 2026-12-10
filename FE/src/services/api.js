const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");

let tokenProvider = async () => null;
let unauthorizedHandler = null;

export function configureApiClient({ getToken, onUnauthorized }) {
  if (typeof getToken === "function") tokenProvider = getToken;
  if (typeof onUnauthorized === "function") unauthorizedHandler = onUnauthorized;
}

export function getApiBaseUrl() {
  return RAW_BASE;
}

async function request(endpoint, options = {}, { authRequired = true } = {}) {
  const url = `${RAW_BASE}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (authRequired) {
    const token = await tokenProvider();
    if (!token) {
      const authErr = new Error("Authentication required. Please sign in to continue.");
      authErr.status = 401;
      throw authErr;
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...options,
      headers,
    });
  } catch {
    const netErr = new Error(
      `Unable to reach the CE2 backend API${RAW_BASE ? ` at ${RAW_BASE}` : ""}. Ensure CE2 is running.`
    );
    netErr.isNetworkError = true;
    throw netErr;
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => "");
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { text };
    }
  }

  if (!response.ok) {
    const msg =
      payload?.error ||
      payload?.message ||
      (response.status === 401
        ? "Session expired or unauthorized. Please sign in again."
        : response.status === 403
          ? "Access forbidden for this origin or resource."
          : `Request failed with status ${response.status}`);

    const err = new Error(msg);
    err.status = response.status;
    err.details = payload?.details;

    if (response.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(err);
    }
    throw err;
  }

  return payload;
}

export const api = {
  checkHealth() {
    return request("/api/health", { method: "GET" }, { authRequired: false });
  },

  async getTransactions() {
    const res = await request("/api/transactions", { method: "GET" });
    return res.data || [];
  },

  async createTransaction(data) {
    const res = await request("/api/transactions", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async updateTransaction(id, updates) {
    if (!id) throw new Error("Transaction ID is required.");
    const res = await request(`/api/transactions/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
    return res.data;
  },

  async deleteTransaction(id) {
    if (!id) throw new Error("Transaction ID is required.");
    return request(`/api/transactions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async importTransactions(items) {
    return request("/api/transactions/batch", {
      method: "POST",
      body: JSON.stringify({ items }),
    });
  },

  async getCategories() {
    const res = await request("/api/categories", { method: "GET" });
    return res.data || [];
  },

  async createCategory(data) {
    const res = await request("/api/categories", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async updateCategory(id, updates) {
    if (!id) throw new Error("Category ID is required.");
    const res = await request(`/api/categories/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
    return res.data;
  },

  async deleteCategory(id) {
    if (!id) throw new Error("Category ID is required.");
    return request(`/api/categories/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async initCategories() {
    return request("/api/categories/init", { method: "POST" });
  },

  async syncCategories() {
    return request("/api/categories/sync", { method: "POST" });
  },

  async getAnomalies(filters = {}) {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== "all") params.append("status", filters.status);
    if (filters.severity && filters.severity !== "all") params.append("severity", filters.severity);
    const qs = params.toString();
    const res = await request(`/api/anomalies${qs ? `?${qs}` : ""}`, { method: "GET" });
    return res.data || [];
  },

  async detectAnomalies() {
    const res = await request("/api/anomalies/detect", { method: "POST" });
    return res.data || [];
  },

  async updateAnomalyStatus(id, status) {
    if (!id) throw new Error("Anomaly ID is required.");
    const res = await request(`/api/anomalies/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    return res.data;
  },

  async deleteAnomaly(id) {
    if (!id) throw new Error("Anomaly ID is required.");
    return request(`/api/anomalies/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  /**
   * Connect to CE2 SSE stream using Authorization Bearer header (avoids token in URL query string).
   */
  subscribeRealtime({ onEvent, onStatus }) {
    let closed = false;
    let controller = null;
    let retryTimer = null;
    let backoffMs = 1500;

    async function connect() {
      if (closed) return;
      const token = await tokenProvider();
      if (!token) {
        onStatus?.("disconnected");
        return;
      }

      controller = new AbortController();
      onStatus?.("connecting");

      try {
        const res = await fetch(`${RAW_BASE}/api/transactions/stream`, {
          method: "GET",
          headers: {
            Accept: "text/event-stream",
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
          signal: controller.signal,
        });

        if (res.status === 401 || res.status === 403) {
          onStatus?.("unauthorized");
          if (res.status === 401 && unauthorizedHandler) {
            unauthorizedHandler(new Error("SSE authentication rejected."));
          }
          return;
        }

        if (!res.ok || !res.body) {
          throw new Error(`Stream unavailable (${res.status})`);
        }

        backoffMs = 1500;
        onStatus?.("connected");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let boundary = buffer.indexOf("\n\n");
          while (boundary !== -1) {
            const rawChunk = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);

            for (const line of rawChunk.split(/\r?\n/)) {
              if (line.startsWith("data:")) {
                const jsonStr = line.slice(5).trim();
                if (jsonStr) {
                  try {
                    const parsed = JSON.parse(jsonStr);
                    onEvent?.(parsed);
                  } catch {
                    // ignore malformed SSE heartbeat/frame
                  }
                }
              }
            }
            boundary = buffer.indexOf("\n\n");
          }
        }
      } catch (err) {
        if (closed || err?.name === "AbortError") return;
        onStatus?.("reconnecting");
      }

      if (!closed) {
        retryTimer = setTimeout(connect, backoffMs);
        backoffMs = Math.min(backoffMs * 2, 15000);
      }
    }

    connect();

    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (controller) controller.abort();
      onStatus?.("disconnected");
    };
  },
};
