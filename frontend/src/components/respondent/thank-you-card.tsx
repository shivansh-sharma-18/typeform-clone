"use client";

import type { CSSProperties } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getComponentRadiusPx,
  getComponentShadowCss,
  hexToRgba,
} from "@/lib/component-design";
import {
  FONT_CSS,
  getThemePrimaryButtonStyle,
  resolveThankYouCardStyle,
} from "@/lib/form-theme";
import { cn } from "@/lib/utils";
import type { FormTheme, ThankYouScreenConfig } from "@/types/form";

export interface ThankYouCardProps {
  thankYouScreen: ThankYouScreenConfig;
  effectiveTheme: FormTheme;
  descriptionText: string;
  answeredSummary?: string;
  onAction?: () => void;
  showBackToEditor?: boolean;
  onExitPreview?: () => void;
}

const WIDTH_CLASSES = {
  compact: "max-w-sm",
  medium: "max-w-lg",
  wide: "max-w-2xl",
} as const;

const PADDING_CLASSES = {
  compact: "px-6 py-7",
  comfortable: "px-8 py-11",
  spacious: "px-10 py-14",
} as const;

const ICON_BOX_SIZES = {
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-14 w-14",
} as const;

const ICON_GLYPH_SIZES = {
  sm: "h-5 w-5",
  md: "h-6 w-6",
  lg: "h-7 w-7",
} as const;

const HEADING_SIZE_CLASSES = {
  sm: "text-xl sm:text-2xl",
  md: "text-2xl sm:text-3xl",
  lg: "text-3xl sm:text-4xl",
} as const;

const DESC_SIZE_CLASSES = {
  sm: "text-xs sm:text-sm",
  md: "text-sm sm:text-base",
  lg: "text-base sm:text-lg",
} as const;

const BUTTON_SIZE_CLASSES = {
  sm: "h-8 px-3.5 text-xs",
  md: "h-10 px-5 text-sm",
  lg: "h-11 px-6 text-[15px]",
} as const;

export function ThankYouCard({
  thankYouScreen,
  effectiveTheme,
  descriptionText,
  answeredSummary,
  onAction,
  showBackToEditor = false,
  onExitPreview,
}: ThankYouCardProps) {
  const cardStyle = resolveThankYouCardStyle(thankYouScreen, effectiveTheme);
  const align = thankYouScreen.alignment ?? "center";

  const heading = thankYouScreen.heading.trim() || "Thank you!";
  const buttonLabel = thankYouScreen.buttonText.trim() || "Back to start";

  const surfaceStyle: CSSProperties = {
    backgroundColor:
      cardStyle.backgroundOpacity > 0
        ? hexToRgba(cardStyle.backgroundColor, cardStyle.backgroundOpacity)
        : "transparent",
    borderColor: cardStyle.borderColor,
    borderWidth: `${cardStyle.borderWidth}px`,
    borderStyle: "solid",
    borderRadius: getComponentRadiusPx(cardStyle.borderRadius),
    boxShadow: getComponentShadowCss(cardStyle.shadow),
  };

  const buttonTheme: FormTheme = {
    ...effectiveTheme,
    buttonStyle: cardStyle.buttonStyle,
    accentColor: cardStyle.buttonColor,
    borderRadius: cardStyle.buttonRadius,
    textColor: cardStyle.headingColor,
  };
  const buttonStyle = getThemePrimaryButtonStyle(buttonTheme);

  return (
    <div
      style={surfaceStyle}
      className={cn(
        "w-full transition-all",
        WIDTH_CLASSES[cardStyle.width],
        PADDING_CLASSES[cardStyle.padding],
        align === "left" ? "text-left" : "text-center"
      )}
    >
      {cardStyle.iconVariant !== "none" && (
        <div
          style={{
            backgroundColor:
              cardStyle.iconVariant === "circle_check"
                ? cardStyle.iconBackgroundColor
                : "transparent",
            color: cardStyle.iconColor,
          }}
          className={cn(
            "flex items-center justify-center rounded-full",
            ICON_BOX_SIZES[cardStyle.iconSize],
            align === "left" ? "" : "mx-auto"
          )}
        >
          <Check className={ICON_GLYPH_SIZES[cardStyle.iconSize]} />
        </div>
      )}

      <h1
        style={{
          fontFamily: FONT_CSS[cardStyle.headingFont],
          color: cardStyle.headingColor,
        }}
        className={cn(
          "font-semibold tracking-tight",
          cardStyle.iconVariant !== "none" ? "mt-5" : "mt-1",
          HEADING_SIZE_CLASSES[cardStyle.headingSize]
        )}
      >
        {heading}
      </h1>

      <p
        style={{
          fontFamily: FONT_CSS[cardStyle.descriptionFont],
          color: cardStyle.descriptionColor,
        }}
        className={cn(
          "mt-3 leading-relaxed",
          DESC_SIZE_CLASSES[cardStyle.descriptionSize]
        )}
      >
        {descriptionText}
      </p>

      {answeredSummary && (
        <p
          style={{ color: cardStyle.descriptionColor }}
          className="mt-2 text-xs opacity-80 tabular-nums"
        >
          {answeredSummary}
        </p>
      )}

      <div
        className={cn(
          "mt-7 flex flex-wrap gap-3",
          align === "left" ? "justify-start" : "justify-center"
        )}
      >
        <button
          type="button"
          onClick={onAction}
          style={buttonStyle}
          className={cn(
            "inline-flex items-center gap-2 font-medium transition-opacity hover:opacity-90 cursor-pointer",
            BUTTON_SIZE_CLASSES[cardStyle.buttonSize]
          )}
        >
          <RotateCcw className="h-4 w-4" />
          <span>{buttonLabel}</span>
        </button>

        {showBackToEditor && onExitPreview && (
          <Button variant="secondary" onClick={onExitPreview}>
            Back to editor
          </Button>
        )}
      </div>
    </div>
  );
}
