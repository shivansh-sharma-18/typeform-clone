import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APPEARANCE_STORAGE_KEY,
  getStoredAppearanceMode,
  isPublicRespondentPath,
  parseAppearanceMode,
  resolveAppearanceMode,
  saveAppearanceMode,
} from "./appearance";

describe("appearance", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defaults invalid or missing modes to light", () => {
    expect(parseAppearanceMode(undefined)).toBe("light");
    expect(parseAppearanceMode(null)).toBe("light");
    expect(parseAppearanceMode("midnight")).toBe("light");
    expect(parseAppearanceMode("dark")).toBe("dark");
    expect(parseAppearanceMode("system")).toBe("system");
  });

  it("resolves light, dark, and system modes using prefers-color-scheme", () => {
    expect(resolveAppearanceMode("light", true)).toBe("light");
    expect(resolveAppearanceMode("dark", false)).toBe("dark");
    expect(resolveAppearanceMode("system", false)).toBe("light");
    expect(resolveAppearanceMode("system", true)).toBe("dark");
  });

  it("persists and reads appearance preference from localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
    });

    expect(getStoredAppearanceMode()).toBe("light");
    saveAppearanceMode("dark");
    expect(store.get(APPEARANCE_STORAGE_KEY)).toBe("dark");
    expect(getStoredAppearanceMode()).toBe("dark");

    saveAppearanceMode("system");
    expect(getStoredAppearanceMode()).toBe("system");
  });

  it("identifies public respondent routes so per-form themes stay isolated", () => {
    expect(isPublicRespondentPath("/forms/abc-123")).toBe(true);
    expect(isPublicRespondentPath("/forms/abc-123/")).toBe(true);
    expect(isPublicRespondentPath("/forms/abc-123/edit")).toBe(false);
    expect(isPublicRespondentPath("/forms/abc-123/results")).toBe(false);
    expect(isPublicRespondentPath("/")).toBe(false);
    expect(isPublicRespondentPath("/account")).toBe(false);
    expect(isPublicRespondentPath("/login")).toBe(false);
    expect(isPublicRespondentPath("/signup")).toBe(false);
  });
});
