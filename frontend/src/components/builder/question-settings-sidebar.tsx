"use client";

import { CheckCircle2, SlidersHorizontal, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { BuilderSelectedPage, Question, RatingConfig } from "@/types/form";
import { QUESTION_TYPE_META } from "./question-type-meta";
import { RatingConfigEditor } from "./rating-config-editor";

export interface QuestionSettingsSidebarProps {
  selectedPage: BuilderSelectedPage | null;
  welcomeEnabled: boolean;
  thankYouEnabled: boolean;
  onToggleWelcome: (enabled: boolean) => void;
  onToggleThankYou: (enabled: boolean) => void;
  question: Question | null;
  questionNumber: number | null;
  formDescription: string;
  onFormDescriptionChange: (description: string) => void;
  onToggleRequired: (questionId: string) => void;
  onDescriptionChange: (questionId: string, description: string) => void;
  onPlaceholderChange: (questionId: string, placeholder: string) => void;
  onRatingConfigChange: (questionId: string, config: RatingConfig) => void;
  className?: string;
}

export function QuestionSettingsSidebar({
  selectedPage,
  welcomeEnabled,
  thankYouEnabled,
  onToggleWelcome,
  onToggleThankYou,
  question,
  questionNumber,
  formDescription,
  onFormDescriptionChange,
  onToggleRequired,
  onDescriptionChange,
  onPlaceholderChange,
  onRatingConfigChange,
  className,
}: QuestionSettingsSidebarProps) {
  const meta = question ? QUESTION_TYPE_META[question.type] : null;
  const isSpecialPage =
    selectedPage?.kind === "welcome" || selectedPage?.kind === "thank_you";

  return (
    <aside
      aria-label="Question settings"
      className={cn(
        "flex flex-col border-t border-border bg-surface lg:w-72 xl:w-80 lg:shrink-0 lg:border-t-0 lg:border-l",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
          Settings
        </h2>
        {selectedPage?.kind === "welcome" ? (
          <span className="text-xs text-secondary">Welcome page</span>
        ) : selectedPage?.kind === "thank_you" ? (
          <span className="text-xs text-secondary">Thank You page</span>
        ) : (
          questionNumber !== null && (
            <span className="text-xs text-secondary tabular-nums">
              Question {questionNumber}
            </span>
          )
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {isSpecialPage ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-medium text-primary">
              {selectedPage?.kind === "welcome" ? (
                <>
                  <Sparkles className="h-4 w-4 text-secondary" aria-hidden="true" />
                  <span>Welcome screen</span>
                </>
              ) : (
                <>
                  <CheckCircle2
                    className="h-4 w-4 text-secondary"
                    aria-hidden="true"
                  />
                  <span>Thank You screen</span>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 px-3.5 py-3">
              <div>
                <p className="text-[13px] font-medium text-primary">
                  Show {selectedPage?.kind === "welcome" ? "Welcome" : "Thank You"}{" "}
                  screen
                </p>
                <p className="text-xs text-secondary">
                  {selectedPage?.kind === "welcome"
                    ? "Displayed before the first question"
                    : "Displayed after form submission"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={
                  selectedPage?.kind === "welcome"
                    ? welcomeEnabled
                    : thankYouEnabled
                }
                aria-label={
                  selectedPage?.kind === "welcome"
                    ? "Enable welcome screen"
                    : "Enable thank-you screen"
                }
                onClick={() =>
                  selectedPage?.kind === "welcome"
                    ? onToggleWelcome(!welcomeEnabled)
                    : onToggleThankYou(!thankYouEnabled)
                }
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                  (
                    selectedPage?.kind === "welcome"
                      ? welcomeEnabled
                      : thankYouEnabled
                  )
                    ? "bg-primary"
                    : "bg-border"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                    (
                      selectedPage?.kind === "welcome"
                        ? welcomeEnabled
                        : thankYouEnabled
                    )
                      ? "translate-x-4.5"
                      : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-secondary">
              Special pages are excluded from response analytics and CSV exports.
              Customize visual layout in the Design tab.
            </p>
          </div>
        ) : question && meta ? (
          <>
            {/* Question type summary */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-secondary">Type</span>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-medium text-primary">
                <meta.icon
                  className="h-4 w-4 text-secondary"
                  aria-hidden="true"
                />
                <span>{meta.label}</span>
              </div>
            </div>

            {/* Required toggle */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/50 px-3.5 py-3">
              <div>
                <p className="text-[13px] font-medium text-primary">Required</p>
                <p className="text-xs text-secondary">
                  Respondents must answer before continuing
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={question.required}
                aria-label="Required"
                onClick={() => onToggleRequired(question.id)}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                  question.required ? "bg-primary" : "bg-border"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                    question.required ? "translate-x-4.5" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            {/* Description / help text */}
            <div className="space-y-1.5">
              <label
                htmlFor="question-description"
                className="block text-[13px] font-medium text-primary"
              >
                Description / Help text
              </label>
              <textarea
                id="question-description"
                rows={3}
                value={question.description ?? ""}
                onChange={(e) =>
                  onDescriptionChange(question.id, e.target.value)
                }
                placeholder="Add extra context or instructions for respondents..."
                className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-[13px] text-primary placeholder:text-secondary/70 transition-colors focus:border-primary focus:outline-none"
              />
            </div>

            {/* Placeholder text (where applicable) */}
            {meta.supportsPlaceholder && (
              <Input
                label="Placeholder text"
                value={question.placeholder ?? ""}
                onChange={(e) =>
                  onPlaceholderChange(question.id, e.target.value)
                }
                placeholder={
                  meta.defaultPlaceholder ?? "Type your answer here..."
                }
                helperText="Shown inside the input before the respondent types."
              />
            )}

            {/* Type-specific settings: Rating */}
            {question.type === "rating" && (
              <RatingConfigEditor
                config={question.ratingConfig}
                onChange={(config) => onRatingConfigChange(question.id, config)}
              />
            )}

            {/* Type-specific note: Multiple choice / Dropdown */}
            {(question.type === "multiple_choice" ||
              question.type === "dropdown") && (
              <div className="rounded-lg border border-border bg-background/40 px-3.5 py-3 text-xs text-secondary">
                <p className="font-medium text-primary">
                  {question.options?.length ?? 0}{" "}
                  {(question.options?.length ?? 0) === 1
                    ? "option"
                    : "options"}{" "}
                  configured
                </p>
                <p className="mt-1 leading-relaxed">
                  Add, edit, reorder, or remove options directly in the center
                  workspace.
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-secondary">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <p className="mt-3 text-[13px] font-medium text-primary">
              No question selected
            </p>
            <p className="mt-1 text-xs text-secondary">
              Choose a question to configure its settings.
            </p>
          </div>
        )}

        {/* Form-level description */}
        <div className="border-t border-border pt-4 space-y-1.5">
          <label
            htmlFor="form-description"
            className="block text-xs font-semibold uppercase tracking-wider text-secondary"
          >
            Form details
          </label>
          <textarea
            id="form-description"
            rows={2}
            value={formDescription}
            onChange={(e) => onFormDescriptionChange(e.target.value)}
            placeholder="Welcome screen description (optional)..."
            className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-[13px] text-primary placeholder:text-secondary/70 transition-colors focus:border-primary focus:outline-none"
          />
        </div>
      </div>
    </aside>
  );
}
