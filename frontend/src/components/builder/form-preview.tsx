"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Question } from "@/types/form";
import {
  DEFAULT_RATING_CONFIG,
  QUESTION_TYPE_META,
} from "./question-type-meta";

export interface FormPreviewProps {
  title: string;
  questions: Question[];
  onExit: () => void;
}

export function FormPreview({ title, questions, onExit }: FormPreviewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const total = questions.length;
  const currentQuestion = questions[currentIndex] ?? null;
  const progressPercent = isSubmitted
    ? 100
    : total > 0
      ? Math.round(((currentIndex + 1) / total) * 100)
      : 0;

  function setAnswer(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (error) setError("");
  }

  function validateCurrent(): boolean {
    if (!currentQuestion) return true;
    const rawValue = (answers[currentQuestion.id] ?? "").trim();

    if (currentQuestion.required && !rawValue) {
      setError("Please answer this question to continue.");
      return false;
    }

    if (
      currentQuestion.type === "email" &&
      rawValue &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawValue)
    ) {
      setError("Please enter a valid email address.");
      return false;
    }

    return true;
  }

  function handleNext(event?: FormEvent) {
    event?.preventDefault();
    if (!validateCurrent()) return;

    setError("");
    if (currentIndex < total - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsSubmitted(true);
    }
  }

  function handlePrevious() {
    setError("");
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }

  function handleRestart() {
    setAnswers({});
    setError("");
    setCurrentIndex(0);
    setIsSubmitted(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top preview bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="secondary" size="sm" onClick={onExit}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to editor</span>
            </Button>
            <span className="hidden truncate text-sm font-medium text-primary sm:inline">
              {title || "Untitled form"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {total > 0 && !isSubmitted && (
              <span className="text-xs font-medium text-secondary tabular-nums">
                {currentIndex + 1} of {total}
              </span>
            )}
            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-secondary">
              Preview mode
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 w-full bg-border">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main respondent canvas */}
      <main className="flex flex-1 items-center justify-center p-5 sm:p-10">
        {total === 0 ? (
          <div className="max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
            <h1 className="text-lg font-semibold text-primary">
              No questions to preview
            </h1>
            <p className="mt-2 text-sm text-secondary">
              Add at least one question in the editor to test the respondent
              experience.
            </p>
            <Button className="mt-6" onClick={onExit}>
              Back to editor
            </Button>
          </div>
        ) : isSubmitted ? (
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface px-8 py-12 text-center shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-success">
              <Check className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-primary">
              Thank you!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-secondary">
              Your preview submission for{" "}
              <span className="font-medium text-primary">
                {title || "Untitled form"}
              </span>{" "}
              is complete. Responses are not stored in preview mode.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button variant="secondary" onClick={handleRestart}>
                <RotateCcw className="h-4 w-4" />
                <span>Restart preview</span>
              </Button>
              <Button onClick={onExit}>Back to editor</Button>
            </div>
          </div>
        ) : currentQuestion ? (
          <form
            onSubmit={handleNext}
            className="w-full max-w-2xl rounded-2xl border border-border bg-surface px-6 py-10 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:px-12 sm:py-14"
          >
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary tabular-nums">
              <span>{currentIndex + 1}</span>
              <ArrowRight className="h-3 w-3 text-secondary" aria-hidden="true" />
            </div>

            <h1 className="mt-4 text-xl font-semibold tracking-tight text-primary sm:text-2xl">
              {currentQuestion.title || "Untitled question"}
              {currentQuestion.required && (
                <span className="ml-1 text-error" aria-label="Required">
                  *
                </span>
              )}
            </h1>

            {currentQuestion.description?.trim() && (
              <p className="mt-2 text-sm leading-relaxed text-secondary">
                {currentQuestion.description}
              </p>
            )}

            <div className="mt-8">
              <PreviewQuestionInput
                question={currentQuestion}
                value={answers[currentQuestion.id] ?? ""}
                onChange={(val) => setAnswer(currentQuestion.id, val)}
              />
            </div>

            {error && (
              <p role="alert" className="mt-3 text-xs font-medium text-error">
                {error}
              </p>
            )}

            <div className="mt-8 flex items-center justify-between gap-3">
              <div>
                {currentIndex > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handlePrevious}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </Button>
                )}
              </div>

              <Button type="submit">
                <span>{currentIndex === total - 1 ? "Submit" : "Next"}</span>
                {currentIndex < total - 1 && (
                  <ArrowRight className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>
        ) : null}
      </main>
    </div>
  );
}

function PreviewQuestionInput({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: string;
  onChange: (value: string) => void;
}) {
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
        className="w-full rounded-lg border border-border bg-background/40 px-3.5 py-2.5 text-sm text-primary placeholder:text-secondary/60 focus:border-primary focus:bg-surface focus:outline-none"
      />
    );
  }

  if (question.type === "multiple_choice") {
    const options = question.options ?? [];
    return (
      <div className="space-y-2.5">
        {options.map((option, idx) => {
          const isSelected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
                isSelected
                  ? "border-primary bg-hover text-primary font-medium"
                  : "border-border bg-background/50 text-primary hover:bg-hover/60"
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-semibold",
                    isSelected
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-secondary"
                  )}
                >
                  {String.fromCharCode(65 + (idx % 26))}
                </span>
                <span>{option.label}</span>
              </div>
              {isSelected && <Check className="h-4 w-4 text-primary" />}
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
        className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-primary focus:outline-none"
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
      <div className="flex items-center gap-3">
        {(["Yes", "No"] as const).map((choice, idx) => {
          const isSelected = value === choice;
          return (
            <button
              key={choice}
              type="button"
              onClick={() => onChange(choice)}
              className={cn(
                "inline-flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                isSelected
                  ? "border-primary bg-hover text-primary"
                  : "border-border bg-background/50 text-primary hover:bg-hover/60"
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded border text-[11px] font-semibold",
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-secondary"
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
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {values.map((num) => {
            const isSelected = value === String(num);
            return (
              <button
                key={num}
                type="button"
                onClick={() => onChange(String(num))}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-lg border text-sm font-medium tabular-nums transition-colors cursor-pointer",
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background/60 text-primary hover:bg-hover"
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
            ? "number"
            : "text"
      }
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full border-b border-border bg-transparent pb-2.5 text-base text-primary placeholder:text-secondary/60 focus:border-primary focus:outline-none"
    />
  );
}
