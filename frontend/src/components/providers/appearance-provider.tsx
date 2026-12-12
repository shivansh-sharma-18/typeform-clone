"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  APPEARANCE_STORAGE_KEY,
  applyAppearanceToDocument,
  getStoredAppearanceMode,
  getSystemPrefersDark,
  resolveAppearanceMode,
  saveAppearanceMode,
  type AppearanceMode,
  type ResolvedAppearance,
} from "@/lib/appearance";

interface AppearanceContextValue {
  mode: AppearanceMode;
  resolvedTheme: ResolvedAppearance;
  setMode: (nextMode: AppearanceMode) => void;
}

const APPEARANCE_CHANGE_EVENT = "tf-appearance-change";

function subscribeToMode(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === APPEARANCE_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(APPEARANCE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(APPEARANCE_CHANGE_EVENT, callback);
  };
}

function subscribeToSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore<AppearanceMode>(
    subscribeToMode,
    getStoredAppearanceMode,
    () => "light"
  );
  const systemPrefersDark = useSyncExternalStore<boolean>(
    subscribeToSystemTheme,
    getSystemPrefersDark,
    () => false
  );

  const resolvedTheme = useMemo(
    () => resolveAppearanceMode(mode, systemPrefersDark),
    [mode, systemPrefersDark]
  );

  useEffect(() => {
    applyAppearanceToDocument(mode);
  }, [mode, systemPrefersDark]);

  const setMode = useCallback((nextMode: AppearanceMode) => {
    saveAppearanceMode(nextMode);
    applyAppearanceToDocument(nextMode);
    window.dispatchEvent(new Event(APPEARANCE_CHANGE_EVENT));
  }, []);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      mode,
      resolvedTheme,
      setMode,
    }),
    [mode, resolvedTheme, setMode]
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance(): AppearanceContextValue {
  const context = useContext(AppearanceContext);
  if (!context) {
    throw new Error("useAppearance must be used within an AppearanceProvider.");
  }
  return context;
}
