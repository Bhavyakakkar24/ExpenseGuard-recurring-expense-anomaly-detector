import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";
import { useSettings } from "../hooks/useSettings";

const ExpenseContext = createContext(null);

export function ExpenseProvider({ children }) {
  const { user, authReady } = useAuth();
  const { settings, updateSetting, toggleTheme } = useSettings();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sseStatus, setSseStatus] = useState("disconnected");
  const refreshTimerRef = useRef(null);

  const refreshAll = useCallback(
    async ({ silent = false } = {}) => {
      if (!user) {
        setTransactions([]);
        setCategories([]);
        setAnomalies([]);
        setError("");
        return;
      }

      if (!silent) setLoading(true);
      setError("");

      try {
        const [txData, catData, anomData] = await Promise.all([
          api.getTransactions(),
          api.getCategories(),
          api.getAnomalies(),
        ]);
        setTransactions(Array.isArray(txData) ? txData : []);
        setCategories(Array.isArray(catData) ? catData : []);
        setAnomalies(Array.isArray(anomData) ? anomData : []);
      } catch (err) {
        setError(err.message || "Failed to load data from CE2 backend.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setTransactions([]);
      setCategories([]);
      setAnomalies([]);
      setSseStatus("disconnected");
      return;
    }

    refreshAll();

    const unsubscribe = api.subscribeRealtime({
      onStatus: setSseStatus,
      onEvent: (event) => {
        if (!event?.type || event.type === "CONNECTED") return;
        // Coalesce bursts of SSE events into a clean background refresh
        if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = setTimeout(() => {
          refreshAll({ silent: true });
        }, 150);
      },
    });

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      unsubscribe();
    };
  }, [authReady, user, refreshAll]);

  const addExpense = useCallback(
    async (payload) => {
      const created = await api.createTransaction(payload);
      await refreshAll({ silent: true });
      return created;
    },
    [refreshAll]
  );

  const editExpense = useCallback(
    async (id, updates) => {
      const updated = await api.updateTransaction(id, updates);
      await refreshAll({ silent: true });
      return updated;
    },
    [refreshAll]
  );

  const removeExpense = useCallback(
    async (id) => {
      const res = await api.deleteTransaction(id);
      await refreshAll({ silent: true });
      return res;
    },
    [refreshAll]
  );

  const importExpensesBatch = useCallback(
    async (items) => {
      const res = await api.importTransactions(items);
      await refreshAll({ silent: true });
      return res;
    },
    [refreshAll]
  );

  const addCategory = useCallback(
    async (payload) => {
      const created = await api.createCategory(payload);
      await refreshAll({ silent: true });
      return created;
    },
    [refreshAll]
  );

  const editCategory = useCallback(
    async (id, updates) => {
      const updated = await api.updateCategory(id, updates);
      await refreshAll({ silent: true });
      return updated;
    },
    [refreshAll]
  );

  const removeCategory = useCallback(
    async (id) => {
      const res = await api.deleteCategory(id);
      await refreshAll({ silent: true });
      return res;
    },
    [refreshAll]
  );

  const syncCategoriesFromTx = useCallback(async () => {
    const res = await api.initCategories();
    await refreshAll({ silent: true });
    return res;
  }, [refreshAll]);

  const runAnomalyDetection = useCallback(async () => {
    const list = await api.detectAnomalies();
    await refreshAll({ silent: true });
    return list;
  }, [refreshAll]);

  const changeAnomalyStatus = useCallback(
    async (id, status) => {
      const updated = await api.updateAnomalyStatus(id, status);
      await refreshAll({ silent: true });
      return updated;
    },
    [refreshAll]
  );

  const dismissAnomaly = useCallback(
    async (id) => {
      const res = await api.deleteAnomaly(id);
      await refreshAll({ silent: true });
      return res;
    },
    [refreshAll]
  );

  const value = useMemo(
    () => ({
      transactions,
      categories,
      anomalies,
      loading,
      error,
      sseStatus,
      settings,
      updateSetting,
      toggleTheme,
      refreshAll,
      addExpense,
      editExpense,
      removeExpense,
      importExpensesBatch,
      addCategory,
      editCategory,
      removeCategory,
      syncCategoriesFromTx,
      runAnomalyDetection,
      changeAnomalyStatus,
      dismissAnomaly,
    }),
    [
      transactions,
      categories,
      anomalies,
      loading,
      error,
      sseStatus,
      settings,
      updateSetting,
      toggleTheme,
      refreshAll,
      addExpense,
      editExpense,
      removeExpense,
      importExpensesBatch,
      addCategory,
      editCategory,
      removeCategory,
      syncCategoriesFromTx,
      runAnomalyDetection,
      changeAnomalyStatus,
      dismissAnomaly,
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error("useExpenses must be used inside ExpenseProvider");
  return ctx;
}
