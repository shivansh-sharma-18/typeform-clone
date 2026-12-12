import type { CSSProperties } from "react";
import type {
  ComponentBlur,
  ComponentFocusStyle,
  ComponentHoverStyle,
  ComponentPreset,
  ComponentSelectedStyle,
  ComponentShadow,
  ComponentSize,
  ComponentSpacing,
  ComponentStyleConfig,
  ComponentVariant,
  FormTheme,
  QuestionType,
  RatingShape,
  ThemeBorderRadius,
} from "@/types/form";

export interface ResolvedComponentStyle {
  variant: ComponentVariant;
  shape: RatingShape;
  backgroundColor: string;
  backgroundOpacity: number;
  borderColor: string;
  borderWidth: number;
  borderRadius: ThemeBorderRadius;
  shadow: ComponentShadow;
  blur: ComponentBlur;
  textColor: string;
  placeholderColor: string;
  hoverStyle: ComponentHoverStyle;
  focusStyle: ComponentFocusStyle;
  selectedStyle: ComponentSelectedStyle;
  size: ComponentSize;
  spacing: ComponentSpacing;
  hasOverride: boolean;
}

export interface ComponentControlSpec {
  label: string;
  variants: Array<{ value: ComponentVariant; label: string }>;
  supportsShape: boolean;
  supportsPlaceholderColor: boolean;
  supportsSelectedStyle: boolean;
  supportsSpacing: boolean;
  supportsSize: boolean;
  sizeLabel: string;
}

export const COMPONENT_PRESET_META: Array<{
  id: ComponentPreset;
  label: string;
  description: string;
}> = [
  { id: "classic", label: "Classic", description: "Underline text & crisp cards" },
  { id: "glass", label: "Glass", description: "Translucent surfaces & blur" },
  { id: "outline", label: "Outline", description: "Clean 2px framed borders" },
  { id: "minimal", label: "Minimal", description: "Low-chrome editorial look" },
];

const TEXT_VARIANTS: Array<{ value: ComponentVariant; label: string }> = [
  { value: "underline", label: "Underline" },
  { value: "filled", label: "Filled" },
  { value: "outline", label: "Outline" },
  { value: "glass", label: "Glass" },
  { value: "transparent", label: "Transparent" },
];

export const COMPONENT_CAPABILITIES: Record<QuestionType, ComponentControlSpec> =
  {
    short_text: {
      label: "Short text",
      variants: TEXT_VARIANTS,
      supportsShape: false,
      supportsPlaceholderColor: true,
      supportsSelectedStyle: false,
      supportsSpacing: false,
      supportsSize: true,
      sizeLabel: "Input height & text",
    },
    long_text: {
      label: "Long text",
      variants: TEXT_VARIANTS,
      supportsShape: false,
      supportsPlaceholderColor: true,
      supportsSelectedStyle: false,
      supportsSpacing: false,
      supportsSize: true,
      sizeLabel: "Input height & text",
    },
    email: {
      label: "Email",
      variants: TEXT_VARIANTS,
      supportsShape: false,
      supportsPlaceholderColor: true,
      supportsSelectedStyle: false,
      supportsSpacing: false,
      supportsSize: true,
      sizeLabel: "Input height & text",
    },
    number: {
      label: "Number",
      variants: TEXT_VARIANTS,
      supportsShape: false,
      supportsPlaceholderColor: true,
      supportsSelectedStyle: false,
      supportsSpacing: false,
      supportsSize: true,
      sizeLabel: "Input height & text",
    },
    multiple_choice: {
      label: "Multiple choice",
      variants: [
        { value: "solid", label: "Solid cards" },
        { value: "glass", label: "Glass cards" },
        { value: "outline", label: "Outline" },
        { value: "minimal", label: "Minimal" },
        { value: "pill", label: "Pill" },
      ],
      supportsShape: false,
      supportsPlaceholderColor: false,
      supportsSelectedStyle: true,
      supportsSpacing: true,
      supportsSize: true,
      sizeLabel: "Option size",
    },
    dropdown: {
      label: "Dropdown",
      variants: [
        { value: "solid", label: "Solid" },
        { value: "glass", label: "Glass" },
        { value: "outline", label: "Outline" },
        { value: "minimal", label: "Minimal" },
      ],
      supportsShape: false,
      supportsPlaceholderColor: true,
      supportsSelectedStyle: false,
      supportsSpacing: false,
      supportsSize: true,
      sizeLabel: "Control height",
    },
    yes_no: {
      label: "Yes / No",
      variants: [
        { value: "solid", label: "Solid" },
        { value: "glass", label: "Glass" },
        { value: "outline", label: "Outline" },
        { value: "pill", label: "Pill" },
      ],
      supportsShape: false,
      supportsPlaceholderColor: false,
      supportsSelectedStyle: true,
      supportsSpacing: true,
      supportsSize: true,
      sizeLabel: "Button size",
    },
    rating: {
      label: "Rating",
      variants: [
        { value: "solid", label: "Solid" },
        { value: "outline", label: "Outline" },
        { value: "glass", label: "Glass" },
      ],
      supportsShape: true,
      supportsPlaceholderColor: false,
      supportsSelectedStyle: true,
      supportsSpacing: true,
      supportsSize: true,
      sizeLabel: "Button size",
    },
  };

const CLASSIC_TEXT: ComponentStyleConfig = {
  variant: "underline",
  backgroundOpacity: 0,
  borderWidth: 2,
  borderRadius: "none",
  shadow: "none",
  blur: "none",
  hoverStyle: "subtle",
  focusStyle: "accent",
  size: "md",
};

const GLASS_TEXT: ComponentStyleConfig = {
  variant: "glass",
  backgroundOpacity: 55,
  borderWidth: 1,
  borderRadius: "lg",
  shadow: "sm",
  blur: "md",
  hoverStyle: "subtle",
  focusStyle: "glow",
  size: "md",
};

const OUTLINE_TEXT: ComponentStyleConfig = {
  variant: "outline",
  backgroundOpacity: 0,
  borderWidth: 2,
  borderRadius: "md",
  shadow: "none",
  blur: "none",
  hoverStyle: "accent",
  focusStyle: "accent",
  size: "md",
};

const MINIMAL_TEXT: ComponentStyleConfig = {
  variant: "transparent",
  backgroundOpacity: 0,
  borderWidth: 1,
  borderRadius: "none",
  shadow: "none",
  blur: "none",
  hoverStyle: "subtle",
  focusStyle: "accent",
  size: "md",
};

export const COMPONENT_PRESETS: Record<
  ComponentPreset,
  Record<QuestionType, ComponentStyleConfig>
> = {
  classic: {
    short_text: { ...CLASSIC_TEXT },
    long_text: { ...CLASSIC_TEXT },
    email: { ...CLASSIC_TEXT },
    number: { ...CLASSIC_TEXT },
    multiple_choice: {
      variant: "solid",
      backgroundOpacity: 100,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "ring",
      selectedStyle: "accent",
      size: "md",
      spacing: "comfortable",
    },
    dropdown: {
      variant: "solid",
      backgroundOpacity: 100,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "accent",
      size: "md",
    },
    yes_no: {
      variant: "solid",
      backgroundOpacity: 100,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "ring",
      selectedStyle: "accent",
      size: "md",
      spacing: "comfortable",
    },
    rating: {
      variant: "solid",
      shape: "square",
      backgroundOpacity: 100,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "none",
      blur: "none",
      hoverStyle: "lift",
      focusStyle: "ring",
      selectedStyle: "solid",
      size: "md",
      spacing: "comfortable",
    },
  },
  glass: {
    short_text: { ...GLASS_TEXT },
    long_text: { ...GLASS_TEXT },
    email: { ...GLASS_TEXT },
    number: { ...GLASS_TEXT },
    multiple_choice: {
      variant: "glass",
      backgroundOpacity: 55,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "sm",
      blur: "md",
      hoverStyle: "lift",
      focusStyle: "glow",
      selectedStyle: "accent",
      size: "md",
      spacing: "comfortable",
    },
    dropdown: {
      variant: "glass",
      backgroundOpacity: 55,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "sm",
      blur: "md",
      hoverStyle: "subtle",
      focusStyle: "glow",
      size: "md",
    },
    yes_no: {
      variant: "glass",
      backgroundOpacity: 55,
      borderWidth: 1,
      borderRadius: "lg",
      shadow: "sm",
      blur: "md",
      hoverStyle: "lift",
      focusStyle: "glow",
      selectedStyle: "accent",
      size: "md",
      spacing: "comfortable",
    },
    rating: {
      variant: "glass",
      shape: "circle",
      backgroundOpacity: 55,
      borderWidth: 1,
      borderRadius: "full",
      shadow: "sm",
      blur: "md",
      hoverStyle: "lift",
      focusStyle: "glow",
      selectedStyle: "solid",
      size: "md",
      spacing: "comfortable",
    },
  },
  outline: {
    short_text: { ...OUTLINE_TEXT },
    long_text: { ...OUTLINE_TEXT },
    email: { ...OUTLINE_TEXT },
    number: { ...OUTLINE_TEXT },
    multiple_choice: {
      variant: "outline",
      backgroundOpacity: 0,
      borderWidth: 2,
      borderRadius: "md",
      shadow: "none",
      blur: "none",
      hoverStyle: "accent",
      focusStyle: "accent",
      selectedStyle: "outline",
      size: "md",
      spacing: "comfortable",
    },
    dropdown: {
      variant: "outline",
      backgroundOpacity: 0,
      borderWidth: 2,
      borderRadius: "md",
      shadow: "none",
      blur: "none",
      hoverStyle: "accent",
      focusStyle: "accent",
      size: "md",
    },
    yes_no: {
      variant: "outline",
      backgroundOpacity: 0,
      borderWidth: 2,
      borderRadius: "md",
      shadow: "none",
      blur: "none",
      hoverStyle: "accent",
      focusStyle: "accent",
      selectedStyle: "outline",
      size: "md",
      spacing: "comfortable",
    },
    rating: {
      variant: "outline",
      shape: "square",
      backgroundOpacity: 0,
      borderWidth: 2,
      borderRadius: "md",
      shadow: "none",
      blur: "none",
      hoverStyle: "accent",
      focusStyle: "accent",
      selectedStyle: "solid",
      size: "md",
      spacing: "comfortable",
    },
  },
  minimal: {
    short_text: { ...MINIMAL_TEXT },
    long_text: { ...MINIMAL_TEXT },
    email: { ...MINIMAL_TEXT },
    number: { ...MINIMAL_TEXT },
    multiple_choice: {
      variant: "minimal",
      backgroundOpacity: 20,
      borderWidth: 1,
      borderRadius: "sm",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "accent",
      selectedStyle: "soft",
      size: "md",
      spacing: "compact",
    },
    dropdown: {
      variant: "minimal",
      backgroundOpacity: 0,
      borderWidth: 1,
      borderRadius: "none",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "accent",
      size: "md",
    },
    yes_no: {
      variant: "minimal" as ComponentVariant,
      backgroundOpacity: 15,
      borderWidth: 1,
      borderRadius: "sm",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "accent",
      selectedStyle: "soft",
      size: "md",
      spacing: "compact",
    },
    rating: {
      variant: "outline",
      shape: "pill",
      backgroundOpacity: 0,
      borderWidth: 1,
      borderRadius: "full",
      shadow: "none",
      blur: "none",
      hoverStyle: "subtle",
      focusStyle: "accent",
      selectedStyle: "solid",
      size: "sm",
      spacing: "compact",
    },
  },
};

export function isHexColorDark(hex: string): boolean {
  const cleaned = hex.replace("#", "");
  if (cleaned.length !== 6) return false;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function hexToRgba(hex: string, opacityPercent: number): string {
  const cleaned = hex.replace("#", "");
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  if (cleaned.length !== 6) {
    return `rgba(255, 255, 255, ${alpha})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(255, 255, 255, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getComponentRadiusPx(radius: ThemeBorderRadius): string {
  switch (radius) {
    case "none":
      return "0px";
    case "sm":
      return "6px";
    case "md":
      return "10px";
    case "lg":
      return "14px";
    case "full":
      return "9999px";
  }
}

export function getComponentShadowCss(shadow: ComponentShadow): string {
  switch (shadow) {
    case "none":
      return "none";
    case "sm":
      return "0 2px 8px rgba(0, 0, 0, 0.06)";
    case "md":
      return "0 6px 18px rgba(0, 0, 0, 0.09)";
    case "lg":
      return "0 12px 28px rgba(0, 0, 0, 0.14)";
  }
}

export function getComponentBlurCss(blur: ComponentBlur): string | undefined {
  switch (blur) {
    case "none":
      return undefined;
    case "sm":
      return "blur(6px)";
    case "md":
      return "blur(12px)";
    case "lg":
      return "blur(20px)";
  }
}

export function resolveComponentStyle(
  theme: FormTheme,
  questionType: QuestionType
): ResolvedComponentStyle {
  const globalPreset: ComponentPreset = theme.componentPreset ?? "classic";
  const base = COMPONENT_PRESETS[globalPreset][questionType];
  const override = theme.componentStyles?.[questionType];
  const hasOverride = Boolean(override && Object.keys(override).length > 0);

  const merged: ComponentStyleConfig = {
    ...base,
    ...(override ?? {}),
  };

  const darkFormBg = isHexColorDark(theme.backgroundColor);
  const defaultCardBg = darkFormBg ? "#222226" : "#FFFFFF";
  const defaultBorder = darkFormBg ? "#3F3F46" : "#D4D4D8";
  const variant = merged.variant ?? "underline";

  const isTransparentTextVariant =
    variant === "underline" || variant === "transparent";
  const defaultBgOpacity =
    merged.backgroundOpacity ??
    (variant === "glass"
      ? 55
      : variant === "filled" || variant === "solid"
        ? 100
        : isTransparentTextVariant || variant === "outline"
          ? 0
          : 25);

  const defaultTextColor =
    isTransparentTextVariant || variant === "outline" || variant === "minimal"
      ? theme.textColor
      : darkFormBg
        ? "#FAFAFA"
        : "#262627";

  const borderRadius: ThemeBorderRadius =
    variant === "pill"
      ? "full"
      : merged.shape === "circle" || merged.shape === "pill"
        ? "full"
        : (merged.borderRadius ?? theme.borderRadius ?? "md");

  return {
    variant,
    shape: merged.shape ?? "square",
    // Derive component colors from the active theme & preset (ignoring obsolete per-component Auto color fields)
    backgroundColor: defaultCardBg,
    backgroundOpacity: defaultBgOpacity,
    borderColor: defaultBorder,
    borderWidth: merged.borderWidth ?? 1,
    borderRadius,
    shadow: merged.shadow ?? "none",
    blur: merged.blur ?? (variant === "glass" ? "md" : "none"),
    textColor: defaultTextColor,
    placeholderColor: hexToRgba(defaultTextColor, 48),
    hoverStyle: merged.hoverStyle ?? "subtle",
    focusStyle: merged.focusStyle ?? "accent",
    selectedStyle: merged.selectedStyle ?? "accent",
    size: merged.size ?? "md",
    spacing: merged.spacing ?? "comfortable",
    hasOverride,
  };
}

export function buildControlSurfaceStyle(
  resolved: ResolvedComponentStyle,
  theme: FormTheme,
  options: {
    isFocused?: boolean;
    isHovered?: boolean;
    isSelected?: boolean;
    hasError?: boolean;
    isUnderlineOnly?: boolean;
  } = {}
): CSSProperties {
  const {
    isFocused = false,
    isHovered = false,
    isSelected = false,
    hasError = false,
    isUnderlineOnly = false,
  } = options;

  const blurCss = getComponentBlurCss(resolved.blur);
  const radiusCss = isUnderlineOnly
    ? "0px"
    : getComponentRadiusPx(resolved.borderRadius);

  const effectiveBorderColor = hasError
    ? "#DC2626"
    : isSelected || isFocused
      ? theme.accentColor
      : isHovered && resolved.hoverStyle === "accent"
        ? theme.accentColor
        : resolved.borderColor;

  let backgroundCss =
    resolved.backgroundOpacity > 0
      ? hexToRgba(resolved.backgroundColor, resolved.backgroundOpacity)
      : "transparent";

  if (isSelected) {
    if (resolved.selectedStyle === "solid") {
      backgroundCss = theme.accentColor;
    } else if (resolved.selectedStyle === "soft" || resolved.selectedStyle === "accent") {
      backgroundCss = hexToRgba(theme.accentColor, 14);
    }
  } else if (isHovered && resolved.hoverStyle === "subtle") {
    backgroundCss =
      resolved.backgroundOpacity > 0
        ? hexToRgba(resolved.backgroundColor, Math.min(100, resolved.backgroundOpacity + 12))
        : hexToRgba(theme.textColor, 6);
  }

  let boxShadow = getComponentShadowCss(resolved.shadow);
  if (isFocused && !isUnderlineOnly) {
    if (resolved.focusStyle === "ring") {
      boxShadow = `0 0 0 3px ${hexToRgba(theme.accentColor, 24)}`;
    } else if (resolved.focusStyle === "glow") {
      boxShadow = `0 0 0 3px ${hexToRgba(theme.accentColor, 28)}, ${getComponentShadowCss(resolved.shadow)}`;
    }
  }

  const style: CSSProperties = {
    backgroundColor: backgroundCss,
    color:
      isSelected && resolved.selectedStyle === "solid"
        ? isHexColorDark(theme.accentColor)
          ? "#FFFFFF"
          : "#18181B"
        : resolved.textColor,
    borderRadius: radiusCss,
    boxShadow,
    backdropFilter: blurCss,
    WebkitBackdropFilter: blurCss,
    transform:
      isHovered && resolved.hoverStyle === "lift" ? "translateY(-1px)" : undefined,
  };

  if (isUnderlineOnly) {
    style.borderWidth = "0px";
    style.borderBottomWidth = `${Math.max(1, resolved.borderWidth)}px`;
    style.borderStyle = "solid";
    style.borderBottomColor = effectiveBorderColor;
  } else {
    style.borderWidth = `${resolved.borderWidth}px`;
    style.borderStyle = "solid";
    style.borderColor = effectiveBorderColor;
  }

  return style;
}
