import type { CSSProperties } from "react";
import type {
  BuilderSelectedPage,
  FormTheme,
  PageStyleOverride,
  ThankYouScreenConfig,
  ThemeBorderRadius,
  ThemeFont,
  ThemeGradient,
  ThemePreset,
  WelcomeScreenConfig,
} from "@/types/form";

export const THEME_PRESETS: Record<ThemePreset, FormTheme> = {
  minimal: {
    preset: "minimal",
    backgroundColor: "#F7F7F7",
    accentColor: "#262627",
    textColor: "#262627",
    fontFamily: "inter",
    buttonStyle: "filled",
    borderRadius: "md",
    backgroundGradient: "none",
    backgroundImageUrl: null,
  },
  light: {
    preset: "light",
    backgroundColor: "#FFFFFF",
    accentColor: "#2563EB",
    textColor: "#18181B",
    fontFamily: "plus_jakarta",
    buttonStyle: "filled",
    borderRadius: "lg",
    backgroundGradient: "cool_mist",
    backgroundImageUrl: null,
  },
  dark: {
    preset: "dark",
    backgroundColor: "#141416",
    accentColor: "#F4F4F5",
    textColor: "#FAFAFA",
    fontFamily: "inter",
    buttonStyle: "filled",
    borderRadius: "md",
    backgroundGradient: "midnight",
    backgroundImageUrl: null,
  },
  professional: {
    preset: "professional",
    backgroundColor: "#F4F6F9",
    accentColor: "#1E3A8A",
    textColor: "#0F172A",
    fontFamily: "serif",
    buttonStyle: "outline",
    borderRadius: "sm",
    backgroundGradient: "none",
    backgroundImageUrl: null,
  },
  colorful: {
    preset: "colorful",
    backgroundColor: "#FFF7ED",
    accentColor: "#EA580C",
    textColor: "#292524",
    fontFamily: "plus_jakarta",
    buttonStyle: "soft",
    borderRadius: "full",
    backgroundGradient: "warm_sunset",
    backgroundImageUrl: null,
  },
};

export const DEFAULT_THEME: FormTheme = THEME_PRESETS.minimal;

export const DEFAULT_WELCOME_SCREEN: WelcomeScreenConfig = {
  enabled: true,
  heading: "",
  description: "",
  buttonText: "Start",
  alignment: "left",
  spacing: "comfortable",
};

export const DEFAULT_THANK_YOU_SCREEN: ThankYouScreenConfig = {
  enabled: true,
  heading: "Thank you!",
  description: "",
  buttonText: "Back to start",
  showIcon: true,
  iconStyle: "check",
  alignment: "center",
  spacing: "comfortable",
};

const GRADIENT_CSS: Record<ThemeGradient, string | undefined> = {
  none: undefined,
  warm_sunset:
    "linear-gradient(135deg, rgba(251,146,60,0.16) 0%, rgba(244,63,94,0.10) 100%)",
  cool_mist:
    "linear-gradient(135deg, rgba(59,130,246,0.12) 0%, rgba(16,185,129,0.08) 100%)",
  midnight:
    "linear-gradient(135deg, rgba(30,41,59,0.85) 0%, rgba(15,23,42,0.95) 100%)",
  mint: "linear-gradient(135deg, rgba(16,185,129,0.14) 0%, rgba(56,189,248,0.10) 100%)",
};

export const FONT_CSS: Record<ThemeFont, string> = {
  inter: "var(--font-inter), -apple-system, BlinkMacSystemFont, sans-serif",
  plus_jakarta:
    "var(--font-inter), 'Plus Jakarta Sans', -apple-system, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', serif",
  mono: "var(--font-geist-mono), ui-monospace, SFMono-Regular, monospace",
};

const RADIUS_PX: Record<ThemeBorderRadius, string> = {
  none: "0px",
  sm: "4px",
  md: "8px",
  lg: "14px",
  full: "9999px",
};

export function getThemeContainerStyle(theme: FormTheme): CSSProperties {
  const safeImageUrl =
    theme.backgroundImageUrl &&
    (theme.backgroundImageUrl.startsWith("https://") ||
      theme.backgroundImageUrl.startsWith("http://"))
      ? theme.backgroundImageUrl
      : null;

  const gradient = GRADIENT_CSS[theme.backgroundGradient];
  let backgroundImage: string | undefined;
  if (safeImageUrl && gradient) {
    backgroundImage = `${gradient}, url("${encodeURI(safeImageUrl)}")`;
  } else if (safeImageUrl) {
    backgroundImage = `url("${encodeURI(safeImageUrl)}")`;
  } else if (gradient) {
    backgroundImage = gradient;
  }

  return {
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: FONT_CSS[theme.fontFamily],
    ...(backgroundImage
      ? {
          backgroundImage,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : {}),
  };
}

export function getThemePrimaryButtonStyle(theme: FormTheme): CSSProperties {
  const radius = RADIUS_PX[theme.borderRadius];

  if (theme.buttonStyle === "outline") {
    return {
      borderRadius: radius,
      borderColor: theme.accentColor,
      borderWidth: "1.5px",
      borderStyle: "solid",
      color: theme.accentColor,
      backgroundColor: "transparent",
    };
  }

  if (theme.buttonStyle === "soft") {
    return {
      borderRadius: radius,
      backgroundColor: `${theme.accentColor}22`,
      color: theme.textColor,
      border: `1px solid ${theme.accentColor}44`,
    };
  }

  // Filled: choose contrasting text based on luminance of accentColor
  const isLightAccent = isLightHex(theme.accentColor);
  return {
    borderRadius: radius,
    backgroundColor: theme.accentColor,
    color: isLightAccent ? "#141416" : "#FFFFFF",
    border: "1px solid transparent",
  };
}

export function getPageKey(page: BuilderSelectedPage | null): string {
  if (!page) return "welcome";
  if (page.kind === "page") return page.pageId;
  return page.kind === "question" ? page.questionId : page.kind;
}

/**
 * Resolves the effective theme for a single page by inheriting global theme
 * properties and applying any explicit page-level overrides on top.
 */
export function resolvePageTheme(theme: FormTheme, pageKey: string): FormTheme {
  const override = theme.pageOverrides?.[pageKey];
  if (!override) return theme;

  return {
    ...theme,
    backgroundColor: override.backgroundColor ?? theme.backgroundColor,
    accentColor: override.accentColor ?? theme.accentColor,
    textColor: override.textColor ?? theme.textColor,
    fontFamily: override.fontFamily ?? theme.fontFamily,
    buttonStyle: override.buttonStyle ?? theme.buttonStyle,
    borderRadius: override.borderRadius ?? theme.borderRadius,
    backgroundGradient: override.backgroundGradient ?? theme.backgroundGradient,
    backgroundImageUrl:
      override.backgroundImageUrl !== undefined
        ? override.backgroundImageUrl
        : theme.backgroundImageUrl,
    layoutSpacing: override.layoutSpacing ?? theme.layoutSpacing,
    headingScale: override.headingScale ?? theme.headingScale,
    questionTitleSize: override.questionTitleSize ?? theme.questionTitleSize,
    questionDescriptionSize:
      override.questionDescriptionSize ?? theme.questionDescriptionSize,
  };
}

export function setPageStyleOverride(
  theme: FormTheme,
  pageKey: string,
  patch: Partial<PageStyleOverride>
): FormTheme {
  const nextPage = {
    ...(theme.pageOverrides?.[pageKey] ?? {}),
    ...patch,
  };
  return {
    ...theme,
    pageOverrides: {
      ...(theme.pageOverrides ?? {}),
      [pageKey]: nextPage,
    },
  };
}

export function resetPageStyleOverride(
  theme: FormTheme,
  pageKey: string,
  field?: keyof PageStyleOverride
): FormTheme {
  const existing = theme.pageOverrides?.[pageKey];
  if (!existing) return theme;

  const nextOverrides = { ...(theme.pageOverrides ?? {}) };
  if (!field) {
    delete nextOverrides[pageKey];
  } else {
    const nextPage = { ...existing };
    delete nextPage[field];
    if (Object.keys(nextPage).length === 0) {
      delete nextOverrides[pageKey];
    } else {
      nextOverrides[pageKey] = nextPage;
    }
  }

  return {
    ...theme,
    pageOverrides: nextOverrides,
  };
}

export interface ResolvedThankYouCardStyle {
  backgroundColor: string;
  backgroundOpacity: number;
  borderColor: string;
  borderWidth: number;
  borderRadius: ThemeBorderRadius;
  shadow: "none" | "sm" | "md" | "lg";
  width: "compact" | "medium" | "wide";
  padding: "compact" | "comfortable" | "spacious";
  iconVariant: "checkmark" | "circle_check" | "none";
  iconBackgroundColor: string;
  iconColor: string;
  iconSize: "sm" | "md" | "lg";
  headingFont: ThemeFont;
  headingSize: "sm" | "md" | "lg";
  headingColor: string;
  descriptionFont: ThemeFont;
  descriptionSize: "sm" | "md" | "lg";
  descriptionColor: string;
  buttonStyle: "filled" | "outline" | "soft";
  buttonColor: string;
  buttonRadius: ThemeBorderRadius;
  buttonSize: "sm" | "md" | "lg";
}

export function resolveThankYouCardStyle(
  thankYouScreen: ThankYouScreenConfig,
  effectiveTheme: FormTheme
): ResolvedThankYouCardStyle {
  const card = thankYouScreen.card ?? {};
  const legacyShowIcon = thankYouScreen.showIcon ?? true;
  const resolvedIconVariant =
    card.iconVariant ?? (legacyShowIcon ? "circle_check" : "none");

  return {
    backgroundColor: card.backgroundColor ?? "#FFFFFF",
    backgroundOpacity: card.backgroundOpacity ?? 100,
    borderColor: card.borderColor ?? "#E5E5E5",
    borderWidth: card.borderWidth ?? 1,
    borderRadius: card.borderRadius ?? "lg",
    shadow: card.shadow ?? "sm",
    width: card.width ?? "medium",
    padding: card.padding ?? thankYouScreen.spacing ?? effectiveTheme.layoutSpacing ?? "comfortable",
    iconVariant: resolvedIconVariant,
    iconBackgroundColor: card.iconBackgroundColor ?? "#ECFDF3",
    iconColor: card.iconColor ?? "#15803D",
    iconSize: card.iconSize ?? "md",
    headingFont: card.headingFont ?? effectiveTheme.fontFamily,
    headingSize: card.headingSize ?? effectiveTheme.headingScale ?? "md",
    headingColor: card.headingColor ?? "#262627",
    descriptionFont: card.descriptionFont ?? effectiveTheme.fontFamily,
    descriptionSize: card.descriptionSize ?? "md",
    descriptionColor: card.descriptionColor ?? "#6E6E6E",
    buttonStyle: card.buttonStyle ?? effectiveTheme.buttonStyle,
    buttonColor: card.buttonColor ?? effectiveTheme.accentColor,
    buttonRadius: card.buttonRadius ?? effectiveTheme.borderRadius,
    buttonSize: card.buttonSize ?? "md",
  };
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65;
}
