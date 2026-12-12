"use client";

import { Check } from "lucide-react";
import {
  DEFAULT_RATING_CONFIG,
  QUESTION_TYPE_META,
} from "@/components/builder/question-type-meta";
import { cn } from "@/lib/utils";
import type { Question } from "@/types/form";

export interface AnswerInputProps {
  question: Question;
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
}

export function AnswerInput({
  question,
  value,
  onChange,
  hasError = false,
}: AnswerInputProps) {
  const placeholder =
    question.placeholder?.trim() ||
    QUESTION_TYPE_META[question.type].defaultPlaceholder ||
    "Type your answer here...";

  if (question.type === "long_text") {
    return (
      <textarea
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={hasError}
        className={cn(
          "w-full rounded-xl border bg-surface px-4 py-3 text-base text-primary placeholder:text-secondary/60 transition-colors focus:outline-none",
          hasError
            ? "border-error focus:border-error"
            : "border-border focus:border-primary"
        )}
      />
    );
  }

  if (question.type === "multiple_choice") {
    const options = question.options ?? [];
    if (options.length === 0) {
      return (
        <p className="text-sm text-secondary">
          No options configured for this question.
        </p>
      );
    }

    return (
      <div className="space-y-2.5" role="radiogroup" aria-label={question.title}>
        {options.map((option, idx) => {
          const isSelected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(option.id)}
              className={cn(
                "flex w-full min-h-11 items-center justify-between rounded-xl border px-4 py-3 text-left text-[15px] transition-colors cursor-pointer",
                isSelected
                  ? "border-primary bg-hover text-primary font-medium"
                  : "border-border bg-surface text-primary hover:bg-hover/60"
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-semibold",
                    isSelected
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-background text-secondary"
                  )}
                >
                  {String.fromCharCode(65 + (idx % 26))}
                </span>
                <span>{option.label}</span>
              </div>
              {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "dropdown") {
    const options = question.options ?? [];
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={hasError}
        className={cn(
          "h-11 w-full rounded-xl border bg-surface px-4 text-[15px] text-primary transition-colors focus:outline-none",
          hasError
            ? "border-error focus:border-error"
            : "border-border focus:border-primary"
        )}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (question.type === "yes_no") {
    return (
      <div
        className="flex flex-wrap items-center gap-3"
        role="radiogroup"
        aria-label={question.title}
      >
        {(["Yes", "No"] as const).map((choice, idx) => {
          const isSelected = value === choice;
          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(choice)}
              className={cn(
                "inline-flex flex-1 sm:flex-initial min-w-[110px] items-center justify-center sm:justify-start gap-3 rounded-xl border px-4 py-3 text-[15px] font-medium transition-colors cursor-pointer",
                isSelected
                  ? "border-primary bg-hover text-primary"
                  : "border-border bg-surface text-primary hover:bg-hover/60"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded border text-xs font-semibold",
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background text-secondary"
                )}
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
          className="flex flex-wrap items-center gap-2"
          role="radiogroup"
          aria-label={question.title}
        >
          {values.map((num) => {
            const isSelected = value === String(num);
            return (
              <button
                key={num}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onChange(String(num))}
                className={cn(
                  "flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl border text-[15px] font-medium tabular-nums transition-colors cursor-pointer",
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-primary hover:bg-hover"
                )}
              >
                {num}
              </button>
            );
          })}
        </div>
        {(config.minLabel || config.maxLabel) && (
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{config.minLabel}</span>
            <span>{config.maxLabel}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <input
      type={
        question.type === "email"
          ? "email"
          : question.type === "number"
            ? "text"
            : "text"
      }
      inputMode={
        question.type === "number"
          ? "decimal"
          : question.type === "email"
            ? "email"
            : "text"
      }
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-invalid={hasError}
      className={cn(
        "w-full border-b-2 bg-transparent pb-3 text-base text-primary placeholder:text-secondary/60 transition-colors focus:outline-none sm:text-xl",
        hasError
          ? "border-error focus:border-error"
          : "border-border focus:border-primary"
      )}
    />
  );
}
