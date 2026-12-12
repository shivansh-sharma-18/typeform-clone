import { describe, expect, it } from "vitest";
import {
  COMPONENT_CAPABILITIES,
  COMPONENT_PRESETS,
  buildControlSurfaceStyle,
  resolveComponentStyle,
} from "./component-design";
import { THEME_PRESETS } from "./form-theme";
import type { FormTheme, QuestionType } from "@/types/form";

const ALL_TYPES: QuestionType[] = [
  "short_text",
  "long_text",
  "email",
  "number",
  "multiple_choice",
  "dropdown",
  "yes_no",
  "rating",
];

describe("component-design", () => {
  it("provides presets for all four global component styles across all eight question types", () => {
    const presets = ["classic", "glass", "outline", "minimal"] as const;
    for (const preset of presets) {
      for (const qType of ALL_TYPES) {
        const config = COMPONENT_PRESETS[preset][qType];
        expect(config.variant).toBeTruthy();
      }
    }
  });

  it("defaults legacy themes without componentPreset or componentStyles to classic", () => {
    const legacyTheme: FormTheme = { ...THEME_PRESETS.minimal };
    const resolvedShort = resolveComponentStyle(legacyTheme, "short_text");
    expect(resolvedShort.variant).toBe("underline");
    expect(resolvedShort.hasOverride).toBe(false);

    const resolvedRating = resolveComponentStyle(legacyTheme, "rating");
    expect(resolvedRating.shape).toBe("square");
    expect(resolvedRating.variant).toBe("solid");
  });

  it("preserves individual overrides when changing global component preset", () => {
    const theme: FormTheme = {
      ...THEME_PRESETS.light,
      componentPreset: "classic",
      componentStyles: {
        short_text: { variant: "filled", backgroundOpacity: 85 },
        rating: { shape: "circle", variant: "glass" },
      },
    };

    const switchedToOutline: FormTheme = {
      ...theme,
      componentPreset: "outline",
    };

    // Overridden components keep their custom styles
    const resolvedShort = resolveComponentStyle(switchedToOutline, "short_text");
    expect(resolvedShort.variant).toBe("filled");
    expect(resolvedShort.backgroundOpacity).toBe(85);
    expect(resolvedShort.hasOverride).toBe(true);

    const resolvedRating = resolveComponentStyle(switchedToOutline, "rating");
    expect(resolvedRating.shape).toBe("circle");
    expect(resolvedRating.variant).toBe("glass");

    // Non-overridden components adopt the new global preset
    const resolvedEmail = resolveComponentStyle(switchedToOutline, "email");
    expect(resolvedEmail.variant).toBe("outline");
    expect(resolvedEmail.hasOverride).toBe(false);
  });

  it("exposes relevant capabilities per question type without irrelevant controls", () => {
    expect(COMPONENT_CAPABILITIES.rating.supportsShape).toBe(true);
    expect(COMPONENT_CAPABILITIES.rating.supportsPlaceholderColor).toBe(false);

    expect(COMPONENT_CAPABILITIES.short_text.supportsShape).toBe(false);
    expect(COMPONENT_CAPABILITIES.short_text.supportsPlaceholderColor).toBe(
      true
    );

    expect(COMPONENT_CAPABILITIES.multiple_choice.supportsSelectedStyle).toBe(
      true
    );
    expect(COMPONENT_CAPABILITIES.multiple_choice.supportsSpacing).toBe(true);

    expect(COMPONENT_CAPABILITIES.yes_no.supportsSelectedStyle).toBe(true);
  });

  it("adapts surface styles cleanly for dark themes and glass blur", () => {
    const darkGlassTheme: FormTheme = {
      ...THEME_PRESETS.dark,
      componentPreset: "glass",
    };
    const resolvedMc = resolveComponentStyle(darkGlassTheme, "multiple_choice");
    const css = buildControlSurfaceStyle(resolvedMc, darkGlassTheme, {
      isSelected: true,
    });
    expect(css.backdropFilter).toBe("blur(12px)");
    expect(css.borderColor).toBe(darkGlassTheme.accentColor);
  });

  it("ignores obsolete per-component color overrides and derives colors from active theme", () => {
    const legacyWithColors: FormTheme = {
      ...THEME_PRESETS.light,
      textColor: "#112233",
      componentStyles: {
        short_text: {
          variant: "outline",
          borderWidth: 2,
          backgroundColor: "#FF00FF",
          borderColor: "#00FF00",
          textColor: "#123456",
          placeholderColor: "#ABCDEF",
        },
      },
    };

    const resolved = resolveComponentStyle(legacyWithColors, "short_text");
    expect(resolved.variant).toBe("outline");
    expect(resolved.borderWidth).toBe(2);
    expect(resolved.textColor).toBe("#112233");
    expect(resolved.backgroundColor).not.toBe("#FF00FF");
    expect(resolved.borderColor).not.toBe("#00FF00");
  });
});
