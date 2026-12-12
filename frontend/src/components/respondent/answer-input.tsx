"use client";

import { useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import {
  DEFAULT_RATING_CONFIG,
  QUESTION_TYPE_META,
} from "@/components/builder/question-type-meta";
import {
  buildControlSurfaceStyle,
  isHexColorDark,
  resolveComponentStyle,
} from "@/lib/component-design";
import { DEFAULT_THEME } from "@/lib/form-theme";
import { cn } from "@/lib/utils";
import type { FormTheme, Question } from "@/types/form";

export interface AnswerInputProps {
  question: Question;
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  theme?: FormTheme;
  disabled?: boolean;
}

const TEXT_SIZE_CLASSES = {
  sm: "text-base sm:text-lg",
  md: "text-xl sm:text-2xl",
  lg: "text-2xl sm:text-[28px]",
} as const;

const LONG_TEXT_SIZE_CLASSES = {
  sm: "text-base min-h-[96px]",
  md: "text-lg sm:text-xl min-h-[120px]",
  lg: "text-xl sm:text-2xl min-h-[144px]",
} as const;

const OPTION_SIZE_CLASSES = {
  sm: "min-h-10 px-3.5 py-2 text-sm",
  md: "min-h-12 px-4 py-3 text-[15px]",
  lg: "min-h-14 px-5 py-3.5 text-base",
} as const;

const CHOICE_GAP_CLASSES = {
  compact: "space-y-1.5",
  comfortable: "space-y-2.5",
  spacious: "space-y-4",
} as const;

const BUTTON_ROW_GAP_CLASSES = {
  compact: "gap-2",
  comfortable: "gap-3",
  spacious: "gap-4",
} as const;

const RATING_SIZE_CLASSES = {
  sm: "h-9 min-w-9 px-2.5 text-sm",
  md: "h-11 min-w-11 px-3.5 text-[15px] sm:h-12 sm:min-w-12",
  lg: "h-13 min-w-13 px-4 text-base sm:h-14 sm:min-w-14",
} as const;

const DROPDOWN_SIZE_CLASSES = {
  sm: "h-10 px-3.5 text-sm",
  md: "h-12 px-4 text-[15px]",
  lg: "h-14 px-5 text-base",
} as const;

export function AnswerInput({
  question,
  value,
  onChange,
  hasError = false,
  theme = DEFAULT_THEME,
  disabled = false,
}: AnswerInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hoveredItemKey, setHoveredItemKey] = useState<string | null>(null);

  const resolved = resolveComponentStyle(theme, question.type);

  const placeholder =
    question.placeholder?.trim() ||
    QUESTION_TYPE_META[question.type].defaultPlaceholder ||
    "Type your answer here...";

  const isUnderlineText =
    resolved.variant === "underline" || resolved.variant === "transparent";

  if (question.type === "long_text") {
    const surfaceStyle = buildControlSurfaceStyle(resolved, theme, {
      isFocused,
      isHovered,
      hasError,
      isUnderlineOnly: isUnderlineText,
    });
    const styleWithPlaceholder = {
      ...surfaceStyle,
      "--tf-placeholder-color": resolved.placeholderColor,
    } as CSSProperties;

    return (
      <textarea
        rows={4}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        placeholder={placeholder}
        aria-invalid={hasError}
        style={styleWithPlaceholder}
        className={cn(
          "w-full resize-y transition-all duration-150 focus:outline-none focus-visible:outline-none",
          "placeholder:text-[var(--tf-placeholder-color)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          isUnderlineText ? "px-0 py-2.5" : "px-4 py-3",
          LONG_TEXT_SIZE_CLASSES[resolved.size]
        )}
      />
    );
  }

  if (question.type === "multiple_choice") {
    const options = question.options ?? [];
    if (options.length === 0) {
      return (
        <p className="text-sm opacity-70">
          No options configured for this question.
        </p>
      );
    }

    const accentContrastText = isHexColorDark(theme.accentColor)
      ? "#FFFFFF"
      : "#18181B";

    return (
      <div
        className={CHOICE_GAP_CLASSES[resolved.spacing]}
        role="radiogroup"
        aria-label={question.title}
      >
        {options.map((option, idx) => {
          const isSelected = value === option.id;
          const surfaceStyle = buildControlSurfaceStyle(resolved, theme, {
            isSelected,
            isHovered: hoveredItemKey === option.id,
            hasError: hasError && !value,
          });
          const useSolidSelected =
            isSelected && resolved.selectedStyle === "solid";

          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(option.id)}
              onMouseEnter={() => setHoveredItemKey(option.id)}
              onMouseLeave={() => setHoveredItemKey(null)}
              style={surfaceStyle}
              className={cn(
                "flex w-full items-center justify-between text-left transition-all duration-150 cursor-pointer",
                "disabled:cursor-not-allowed disabled:opacity-50",
                isSelected ? "font-medium" : "font-normal",
                OPTION_SIZE_CLASSES[resolved.size]
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  style={{
                    backgroundColor: isSelected
                      ? useSolidSelected
                        ? "rgba(255,255,255,0.22)"
                        : theme.accentColor
                      : "transparent",
                    borderColor: isSelected
                      ? useSolidSelected
                        ? "rgba(255,255,255,0.45)"
                        : theme.accentColor
                      : resolved.borderColor,
                    color: isSelected ? accentContrastText : resolved.textColor,
                  }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-semibold transition-colors"
                >
                  {String.fromCharCode(65 + (idx % 26))}
                </span>
                <span className="truncate">{option.label}</span>
              </div>
              {isSelected && (
                <Check
                  className="h-4 w-4 shrink-0"
                  style={{
                    color: useSolidSelected
                      ? accentContrastText
                      : theme.accentColor,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "dropdown") {
    const options = question.options ?? [];
    const surfaceStyle = buildControlSurfaceStyle(resolved, theme, {
      isFocused,
      isHovered,
      hasError,
      isUnderlineOnly: resolved.variant === "minimal",
    });

    return (
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-invalid={hasError}
        style={surfaceStyle}
        className={cn(
          "w-full transition-all duration-150 focus:outline-none focus-visible:outline-none",
          "disabled:cursor-not-allowed disabled:opacity-50",
          DROPDOWN_SIZE_CLASSES[resolved.size]
        )}
      >
        <option value="" style={{ color: "#262627", backgroundColor: "#FFFFFF" }}>
          {placeholder}
        </option>
        {options.map((option) => (
          <option
            key={option.id}
            value={option.id}
            style={{ color: "#262627", backgroundColor: "#FFFFFF" }}
          >
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (question.type === "yes_no") {
    const accentContrastText = isHexColorDark(theme.accentColor)
      ? "#FFFFFF"
      : "#18181B";

    return (
      <div
        className={cn(
          "flex flex-wrap items-center",
          BUTTON_ROW_GAP_CLASSES[resolved.spacing]
        )}
        role="radiogroup"
        aria-label={question.title}
      >
        {(["Yes", "No"] as const).map((choice, idx) => {
          const isSelected = value === choice;
          const surfaceStyle = buildControlSurfaceStyle(resolved, theme, {
            isSelected,
            isHovered: hoveredItemKey === choice,
            hasError: hasError && !value,
          });
          const useSolidSelected =
            isSelected && resolved.selectedStyle === "solid";

          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(choice)}
              onMouseEnter={() => setHoveredItemKey(choice)}
              onMouseLeave={() => setHoveredItemKey(null)}
              style={surfaceStyle}
              className={cn(
                "inline-flex flex-1 sm:flex-initial min-w-[120px] items-center justify-center sm:justify-start gap-3 font-medium transition-all duration-150 cursor-pointer",
                "disabled:cursor-not-allowed disabled:opacity-50",
                OPTION_SIZE_CLASSES[resolved.size]
              )}
            >
              <span
                style={{
                  backgroundColor: isSelected
                    ? useSolidSelected
                      ? "rgba(255,255,255,0.22)"
                      : theme.accentColor
                    : "transparent",
                  borderColor: isSelected
                    ? useSolidSelected
                      ? "rgba(255,255,255,0.45)"
                      : theme.accentColor
                    : resolved.borderColor,
                  color: isSelected ? accentContrastText : resolved.textColor,
                }}
                className="flex h-6 w-6 items-center justify-center rounded border text-xs font-semibold transition-colors"
              >
                {idx === 0 ? "Y" : "N"}
              </span>
              <span>{choice}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "rating") {
    const config = question.ratingConfig ?? DEFAULT_RATING_CONFIG;
    const values = Array.from(
      { length: config.max - config.min + 1 },
      (_, i) => config.min + i
    );

    return (
      <div className="space-y-3">
        <div
          className={cn(
            "flex flex-wrap items-center",
            BUTTON_ROW_GAP_CLASSES[resolved.spacing]
          )}
          role="radiogroup"
          aria-label={question.title}
        >
          {values.map((num) => {
            const key = String(num);
            const isSelected = value === key;
            const surfaceStyle = buildControlSurfaceStyle(resolved, theme, {
              isSelected,
              isHovered: hoveredItemKey === key,
              hasError: hasError && !value,
            });
            if (resolved.shape === "pill") {
              surfaceStyle.borderRadius = "9999px";
              surfaceStyle.paddingLeft = "1rem";
              surfaceStyle.paddingRight = "1rem";
            } else if (resolved.shape === "circle") {
              surfaceStyle.borderRadius = "9999px";
            }

            return (
              <button
                key={num}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onChange(key)}
                onMouseEnter={() => setHoveredItemKey(key)}
                onMouseLeave={() => setHoveredItemKey(null)}
                style={surfaceStyle}
                className={cn(
                  "flex items-center justify-center font-medium tabular-nums transition-all duration-150 cursor-pointer",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  RATING_SIZE_CLASSES[resolved.size]
                )}
              >
                {num}
              </button>
            );
          })}
        </div>
        {(config.minLabel || config.maxLabel) && (
          <div className="flex items-center justify-between text-xs opacity-75">
            <span>{config.minLabel}</span>
            <span>{config.maxLabel}</span>
          </div>
        )}
      </div>
    );
  }

  const surfaceStyle = buildControlSurfaceStyle(resolved, theme, {
    isFocused,
    isHovered,
    hasError,
    isUnderlineOnly: isUnderlineText,
  });
  const styleWithPlaceholder = {
    ...surfaceStyle,
    "--tf-placeholder-color": resolved.placeholderColor,
  } as CSSProperties;

  return (
    <input
      type={question.type === "email" ? "email" : "text"}
      inputMode={
        question.type === "number"
          ? "decimal"
          : question.type === "email"
            ? "email"
            : "text"
      }
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      placeholder={placeholder}
      aria-invalid={hasError}
      style={styleWithPlaceholder}
      className={cn(
        "w-full leading-snug transition-all duration-150 focus:outline-none focus-visible:outline-none",
        "placeholder:text-[var(--tf-placeholder-color)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        isUnderlineText ? "px-0 pb-3 pt-1" : "px-4 py-3",
        TEXT_SIZE_CLASSES[resolved.size]
      )}
    />
  );
}
