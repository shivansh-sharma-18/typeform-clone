export type AppearanceMode = "light" | "dark" | "system";
export type ResolvedAppearance = "light" | "dark";

export const APPEARANCE_STORAGE_KEY = "tf-appearance-mode";

export function parseAppearanceMode(
  value: string | null | undefined
): AppearanceMode {
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return "light";
}

export function resolveAppearanceMode(
  mode: AppearanceMode,
  systemPrefersDark: boolean
): ResolvedAppearance {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

/**
 * Public respondent pages (/forms/[id]) use their own per-form theme
 * configuration and must remain isolated from the creator's global app theme.
 */
export function isPublicRespondentPath(
  pathname: string | null | undefined
): boolean {
  if (!pathname) return false;
  return /^\/forms\/[^/]+\/?$/.test(pathname);
}

export function getStoredAppearanceMode(): AppearanceMode {
  if (typeof window === "undefined") return "light";
  try {
    return parseAppearanceMode(
      window.localStorage.getItem(APPEARANCE_STORAGE_KEY)
    );
  } catch {
    return "light";
  }
}

export function saveAppearanceMode(mode: AppearanceMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyAppearanceToDocument(
  mode: AppearanceMode,
  pathname?: string | null
): ResolvedAppearance {
  const resolved = resolveAppearanceMode(mode, getSystemPrefersDark());
  if (typeof document === "undefined") return resolved;

  const currentPath =
    pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  const shouldApplyDark =
    resolved === "dark" && !isPublicRespondentPath(currentPath);

  const root = document.documentElement;
  root.classList.toggle("dark", shouldApplyDark);
  root.style.colorScheme = shouldApplyDark ? "dark" : "light";

  return resolved;
}
