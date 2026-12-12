import { describe, expect, it } from "vitest";
import {
  DEFAULT_THANK_YOU_SCREEN,
  DEFAULT_THEME,
  resetPageStyleOverride,
  resolvePageTheme,
  resolveThankYouCardStyle,
  setPageStyleOverride,
} from "./form-theme";
import type { FormTheme, ThankYouScreenConfig } from "@/types/form";

describe("global and page-specific formatting inheritance", () => {
  it("inherits global values across all pages when no overrides exist", () => {
    const theme: FormTheme = {
      ...DEFAULT_THEME,
      backgroundColor: "#EEF2FF",
      accentColor: "#4F46E5",
      textColor: "#1E1B4B",
      fontFamily: "plus_jakarta",
      buttonStyle: "outline",
      borderRadius: "lg",
      layoutSpacing: "spacious",
      headingScale: "lg",
    };

    for (const pageKey of ["welcome", "q-1", "q-2", "thank_you"]) {
      const resolved = resolvePageTheme(theme, pageKey);
      expect(resolved.backgroundColor).toBe("#EEF2FF");
      expect(resolved.accentColor).toBe("#4F46E5");
      expect(resolved.fontFamily).toBe("plus_jakarta");
      expect(resolved.buttonStyle).toBe("outline");
      expect(resolved.layoutSpacing).toBe("spacious");
      expect(resolved.headingScale).toBe("lg");
    }
  });

  it("applies page-specific overrides without affecting other pages", () => {
    let theme: FormTheme = {
      ...DEFAULT_THEME,
      backgroundColor: "#F7F7F7",
      fontFamily: "inter",
    };

    theme = setPageStyleOverride(theme, "q-1", {
      backgroundColor: "#FFF7ED",
      fontFamily: "serif",
      buttonStyle: "soft",
    });

    const q1 = resolvePageTheme(theme, "q-1");
    expect(q1.backgroundColor).toBe("#FFF7ED");
    expect(q1.fontFamily).toBe("serif");
    expect(q1.buttonStyle).toBe("soft");

    const q2 = resolvePageTheme(theme, "q-2");
    expect(q2.backgroundColor).toBe("#F7F7F7");
    expect(q2.fontFamily).toBe("inter");
    expect(q2.buttonStyle).toBe("filled");
  });

  it("updates inheriting pages on global change without overwriting explicit page overrides", () => {
    let theme: FormTheme = {
      ...DEFAULT_THEME,
      backgroundColor: "#F7F7F7",
      fontFamily: "inter",
      layoutSpacing: "comfortable",
    };

    theme = setPageStyleOverride(theme, "q-1", {
      backgroundColor: "#FFF7ED",
    });

    // Global update changes inherited properties and other pages, keeping q-1's backgroundColor
    theme = {
      ...theme,
      backgroundColor: "#141416",
      fontFamily: "mono",
      layoutSpacing: "compact",
    };

    const q1 = resolvePageTheme(theme, "q-1");
    expect(q1.backgroundColor).toBe("#FFF7ED");
    expect(q1.fontFamily).toBe("mono");
    expect(q1.layoutSpacing).toBe("compact");

    const welcome = resolvePageTheme(theme, "welcome");
    expect(welcome.backgroundColor).toBe("#141416");
    expect(welcome.fontFamily).toBe("mono");
  });

  it("resets individual or all page overrides back to global defaults", () => {
    let theme: FormTheme = {
      ...DEFAULT_THEME,
      backgroundColor: "#141416",
      fontFamily: "serif",
    };

    theme = setPageStyleOverride(theme, "q-1", {
      backgroundColor: "#FFFFFF",
      fontFamily: "mono",
    });

    // Reset single property
    theme = resetPageStyleOverride(theme, "q-1", "backgroundColor");
    expect(resolvePageTheme(theme, "q-1").backgroundColor).toBe("#141416");
    expect(resolvePageTheme(theme, "q-1").fontFamily).toBe("mono");

    // Reset all overrides on page
    theme = resetPageStyleOverride(theme, "q-1");
    expect(theme.pageOverrides?.["q-1"]).toBeUndefined();
    expect(resolvePageTheme(theme, "q-1").fontFamily).toBe("serif");
  });

  it("resolves Thank You card defaults from effective theme and applies card overrides", () => {
    const theme: FormTheme = {
      ...DEFAULT_THEME,
      fontFamily: "plus_jakarta",
      accentColor: "#2563EB",
      buttonStyle: "outline",
      borderRadius: "lg",
      headingScale: "lg",
    };

    // Legacy Thank You screen without card inherits global theme properties
    const inherited = resolveThankYouCardStyle(DEFAULT_THANK_YOU_SCREEN, theme);
    expect(inherited.headingFont).toBe("plus_jakarta");
    expect(inherited.descriptionFont).toBe("plus_jakarta");
    expect(inherited.headingSize).toBe("lg");
    expect(inherited.buttonStyle).toBe("outline");
    expect(inherited.buttonColor).toBe("#2563EB");
    expect(inherited.buttonRadius).toBe("lg");
    expect(inherited.iconVariant).toBe("circle_check");

    // Legacy showIcon: false maps to iconVariant: "none"
    const hiddenLegacy: ThankYouScreenConfig = {
      ...DEFAULT_THANK_YOU_SCREEN,
      showIcon: false,
    };
    expect(resolveThankYouCardStyle(hiddenLegacy, theme).iconVariant).toBe(
      "none"
    );

    // Explicit card overrides take precedence
    const customized: ThankYouScreenConfig = {
      ...DEFAULT_THANK_YOU_SCREEN,
      card: {
        backgroundColor: "#18181B",
        backgroundOpacity: 90,
        width: "wide",
        iconVariant: "checkmark",
        buttonStyle: "filled",
        buttonColor: "#EA580C",
      },
    };
    const resolvedCustom = resolveThankYouCardStyle(customized, theme);
    expect(resolvedCustom.backgroundColor).toBe("#18181B");
    expect(resolvedCustom.backgroundOpacity).toBe(90);
    expect(resolvedCustom.width).toBe("wide");
    expect(resolvedCustom.iconVariant).toBe("checkmark");
    expect(resolvedCustom.buttonStyle).toBe("filled");
    expect(resolvedCustom.buttonColor).toBe("#EA580C");
    // Unedited properties still inherit
    expect(resolvedCustom.headingFont).toBe("plus_jakarta");
  });
});
