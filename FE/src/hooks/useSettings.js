import { useCallback, useEffect, useState } from "react";

const DEFAULTS = {
  theme: "dark",
  compactMode: false,
  reduceMotion: false,
  currency: "INR",
  defaultCategory: "Food",
  weekStart: "Monday",
  showName: true,
  showEmail: true,
  confirmDelete: true,
  anomalyAlerts: true,
  monthlyDigest: true,
  budgetWarnings: true,
};

function readInitialSettings() {
  try {
    return {
      theme: localStorage.getItem("expenseGuardTheme") === "light" ? "light" : "dark",
      compactMode: localStorage.getItem("expenseGuardSetting_compactMode") === "true",
      reduceMotion: localStorage.getItem("expenseGuardSetting_reduceMotion") === "true",
      currency: localStorage.getItem("expenseGuardSetting_currency") || DEFAULTS.currency,
      defaultCategory:
        localStorage.getItem("expenseGuardSetting_defaultCategory") || DEFAULTS.defaultCategory,
      weekStart: localStorage.getItem("expenseGuardSetting_weekStart") || DEFAULTS.weekStart,
      showName: localStorage.getItem("expenseGuardSetting_showName") !== "false",
      showEmail: localStorage.getItem("expenseGuardSetting_showEmail") !== "false",
      confirmDelete: localStorage.getItem("expenseGuardSetting_confirmDelete") !== "false",
      anomalyAlerts: localStorage.getItem("expenseGuardSetting_anomalyAlerts") !== "false",
      monthlyDigest: localStorage.getItem("expenseGuardSetting_monthlyDigest") !== "false",
      budgetWarnings: localStorage.getItem("expenseGuardSetting_budgetWarnings") !== "false",
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function useSettings() {
  const [settings, setSettings] = useState(readInitialSettings);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "light") {
      root.setAttribute("data-theme", "light");
    } else {
      root.removeAttribute("data-theme");
    }
    root.classList.toggle("compact-mode", Boolean(settings.compactMode));
    root.classList.toggle("reduce-motion", Boolean(settings.reduceMotion));
    root.classList.toggle("hide-anomaly-alerts", !settings.anomalyAlerts);
  }, [settings.theme, settings.compactMode, settings.reduceMotion, settings.anomalyAlerts]);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      try {
        if (key === "theme") {
          localStorage.setItem("expenseGuardTheme", value);
        } else {
          localStorage.setItem(`expenseGuardSetting_${key}`, String(value));
        }
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme = prev.theme === "light" ? "dark" : "light";
      try {
        localStorage.setItem("expenseGuardTheme", nextTheme);
      } catch {
        // ignore
      }
      return { ...prev, theme: nextTheme };
    });
  }, []);

  return { settings, updateSetting, toggleTheme };
}
