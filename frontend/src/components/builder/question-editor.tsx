"use client";

import { ArrowRight, ChevronDown, FileQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Question, QuestionOption } from "@/types/form";
import { OptionsEditor } from "./options-editor";
import {
  DEFAULT_RATING_CONFIG,
  QUESTION_TYPE_META,
} from "./question-type-meta";

export interface QuestionEditorProps {
  question: Question | null;
  questionNumber: number | null;
  onTitleChange: (questionId: string, title: string) => void;
  onDescriptionChange: (questionId: string, description: string) => void;
  onOptionsChange: (questionId: string, options: QuestionOption[]) => void;
  className?: string;
}

export function QuestionEditor({
  question,
  questionNumber,
  onTitleChange,
  onDescriptionChange,
  onOptionsChange,
  className,
}: QuestionEditorProps) {
  if (!question || questionNumber === null) {
    return (
      <main
        className={cn(
          "flex min-w-0 flex-1 items-center justify-center bg-background p-4 sm:p-10",
          className
        )}
      >
        <div className="max-w-sm rounded-xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-secondary">
            <FileQuestion className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-sm font-medium text-primary">
            No question selected
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-secondary">
            Select a question from the Content panel on the left, or add a new
            question to start editing.
          </p>
        </div>
      </main>
    );
  }

  const meta = QUESTION_TYPE_META[question.type];
  const TypeIcon = meta.icon;

  return (
    <main
      className={cn(
        "flex min-w-0 flex-1 items-center justify-center overflow-y-auto bg-background p-4 sm:p-8 lg:p-12",
        className
      )}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-surface px-5 py-7 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:px-12 sm:py-14">
        {/* Question number + Type indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary tabular-nums">
            <span>{questionNumber}</span>
            <ArrowRight className="h-3 w-3 text-secondary" aria-hidden="true" />
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-secondary">
            <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{meta.label}</span>
          </span>
        </div>

        {/* Editable Question title & description */}
        <div className="mt-6 space-y-2">
          <div className="flex items-baseline gap-1.5">
            <input
              type="text"
              value={question.title}
              onChange={(e) => onTitleChange(question.id, e.target.value)}
              placeholder="Your question here..."
              aria-label="Question title"
              className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-xl font-semibold tracking-tight text-primary placeholder:text-secondary/50 transition-colors hover:border-border focus:border-primary focus:outline-none sm:text-2xl"
            />
            {question.required && (
              <span
                className="shrink-0 text-xl font-semibold text-error"
                aria-label="Required"
              >
                *
              </span>
            )}
          </div>

          <input
            type="text"
            value={question.description ?? ""}
            onChange={(e) => onDescriptionChange(question.id, e.target.value)}
            placeholder="Description (optional)"
            aria-label="Question description"
            className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm text-secondary placeholder:text-secondary/50 transition-colors hover:border-border focus:border-primary focus:text-primary focus:outline-none"
          />
        </div>

        {/* Interactive answer configuration & preview */}
        <div className="mt-8">
          <QuestionAnswerArea
            question={question}
            onOptionsChange={(options) => onOptionsChange(question.id, options)}
          />
        </div>
      </div>
    </main>
  );
}

function QuestionAnswerArea({
  question,
  onOptionsChange,
}: {
  question: Question;
  onOptionsChange: (options: QuestionOption[]) => void;
}) {
  if (question.type === "multiple_choice") {
    return (
      <OptionsEditor
        type="multiple_choice"
        options={question.options ?? []}
        onChange={onOptionsChange}
      />
    );
  }

  if (question.type === "dropdown") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3.5 py-2.5 text-sm text-secondary">
          <span>
            {question.placeholder?.trim() || "Choose an option..."}
          </span>
          <ChevronDown className="h-4 w-4 text-secondary" aria-hidden="true" />
        </div>
        <OptionsEditor
          type="dropdown"
          options={question.options ?? []}
          onChange={onOptionsChange}
        />
      </div>
    );
  }

  if (question.type === "yes_no") {
    return (
      <div className="flex items-center gap-3">
        {["Yes", "No"].map((choice, idx) => (
          <div
            key={choice}
            className="inline-flex items-center gap-2.5 rounded-lg border border-border bg-background/60 px-4 py-2.5 text-sm font-medium text-primary"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded border border-border bg-surface text-[11px] font-semibold text-secondary">
              {idx === 0 ? "Y" : "N"}
            </span>
            <span>{choice}</span>
          </div>
        ))}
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
          {values.map((value) => (
            <div
              key={value}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background/60 text-sm font-medium text-primary tabular-nums"
            >
              {value}
            </div>
          ))}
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

  if (question.type === "long_text") {
    return (
      <div className="rounded-lg border border-border bg-background/40 px-3.5 py-3 text-sm text-secondary/75 min-h-[84px]">
        {question.placeholder?.trim() || "Share your thoughts..."}
      </div>
    );
  }

  const fallbackPlaceholder =
    QUESTION_TYPE_META[question.type].defaultPlaceholder ??
    "Type your answer here...";

  return (
    <div className="border-b border-border pb-2.5 text-sm text-secondary/75">
      {question.placeholder?.trim() || fallbackPlaceholder}
    </div>
  );
}
