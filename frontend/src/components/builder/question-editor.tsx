"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileQuestion,
  Sparkles,
} from "lucide-react";
import { AnswerInput } from "@/components/respondent/answer-input";
import { ThankYouCard } from "@/components/respondent/thank-you-card";
import { Input } from "@/components/ui/input";
import {
  getPageKey,
  getThemeContainerStyle,
  getThemePrimaryButtonStyle,
  resolvePageTheme,
} from "@/lib/form-theme";
import {
  findPageForSelected,
  getPageLayoutMode,
  resolveFormPages,
} from "@/lib/page-layout";
import { cn } from "@/lib/utils";
import type {
  BuilderSelectedPage,
  FormTheme,
  Question,
  QuestionOption,
  ThankYouScreenConfig,
  WelcomeScreenConfig,
} from "@/types/form";
import { OptionsEditor } from "./options-editor";
import { QUESTION_TYPE_META } from "./question-type-meta";

export interface QuestionEditorProps {
  selectedPage: BuilderSelectedPage | null;
  formTitle: string;
  theme: FormTheme;
  welcomeScreen: WelcomeScreenConfig;
  thankYouScreen: ThankYouScreenConfig;
  questions: Question[];
  question: Question | null;
  questionNumber: number | null;
  onSelectQuestion?: (questionId: string) => void;
  onWelcomeChange: (nextWelcome: WelcomeScreenConfig) => void;
  onWelcomeToggle: (enabled: boolean) => void;
  onThankYouChange: (nextThankYou: ThankYouScreenConfig) => void;
  onThankYouToggle: (enabled: boolean) => void;
  onTitleChange: (questionId: string, title: string) => void;
  onDescriptionChange: (questionId: string, description: string) => void;
  onOptionsChange: (questionId: string, options: QuestionOption[]) => void;
  className?: string;
}

export function QuestionEditor({
  selectedPage,
  formTitle,
  theme,
  welcomeScreen,
  thankYouScreen,
  questions,
  question,
  questionNumber,
  onSelectQuestion,
  onWelcomeChange,
  onWelcomeToggle,
  onThankYouChange,
  onThankYouToggle,
  onTitleChange,
  onDescriptionChange,
  onOptionsChange,
  className,
}: QuestionEditorProps) {
  // Local-only preview answers for visual testing; never persisted or submitted
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string>>(
    {}
  );

  const resolvedPages = resolveFormPages(questions, theme.pageLayout, {
    includeEmptyCustom: true,
  });
  const activePage = findPageForSelected(resolvedPages, selectedPage);
  const activePageKey = activePage?.pageKey ?? getPageKey(selectedPage);
  const effectiveTheme = resolvePageTheme(theme, activePageKey);
  const containerStyle = getThemeContainerStyle(effectiveTheme);
  const primaryButtonStyle = getThemePrimaryButtonStyle(effectiveTheme);

  if (selectedPage?.kind === "welcome") {
    const welcomeAlign = welcomeScreen.alignment ?? "left";
    const welcomeSpacing =
      welcomeScreen.spacing ?? effectiveTheme.layoutSpacing ?? "comfortable";
    const headingScale = effectiveTheme.headingScale ?? "md";
    const padClass =
      welcomeSpacing === "compact"
        ? "py-6 sm:py-8"
        : welcomeSpacing === "spacious"
          ? "py-10 sm:py-16"
          : "py-8 sm:py-12";
    const headingClass =
      headingScale === "sm"
        ? "text-2xl sm:text-3xl"
        : headingScale === "lg"
          ? "text-3xl sm:text-4xl"
          : "text-2xl sm:text-3xl";

    return (
      <main
        className={cn(
          "flex min-w-0 flex-1 items-center justify-center overflow-y-auto bg-background p-4 sm:p-8 lg:p-12",
          className
        )}
      >
        <div
          style={containerStyle}
          className={cn(
            "w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-2xl border border-black/10 px-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:px-12",
            padClass
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 bg-surface/90 px-3.5 py-2 text-primary backdrop-blur-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Welcome screen · Shown before Question 1</span>
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={welcomeScreen.enabled}
              aria-label="Enable welcome screen"
              onClick={() => onWelcomeToggle(!welcomeScreen.enabled)}
              className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer"
            >
              <span>{welcomeScreen.enabled ? "Enabled" : "Disabled"}</span>
              <span
                className={cn(
                  "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                  welcomeScreen.enabled ? "bg-primary" : "bg-border"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                    welcomeScreen.enabled ? "translate-x-4.5" : "translate-x-1"
                  )}
                />
              </span>
            </button>
          </div>

          {!welcomeScreen.enabled && (
            <div className="mt-3 rounded-xl border border-black/10 bg-surface/90 px-4 py-2.5 text-xs text-secondary">
              Welcome screen is currently disabled. Respondents start directly
              at the first applicable question. Your content below is preserved.
            </div>
          )}

          <div
            className={cn(
              "mt-6",
              welcomeAlign === "center" ? "text-center" : "text-left"
            )}
          >
            <input
              type="text"
              value={welcomeScreen.heading ?? ""}
              onChange={(e) =>
                onWelcomeChange({ ...welcomeScreen, heading: e.target.value })
              }
              placeholder={formTitle || "Form title (default)"}
              aria-label="Welcome heading"
              className={cn(
                "w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 font-semibold tracking-tight transition-colors",
                "placeholder:text-current placeholder:opacity-45 hover:border-current/25 focus:border-current/50 focus:outline-none",
                welcomeAlign === "center" && "text-center",
                headingClass
              )}
            />

            <textarea
              rows={2}
              value={welcomeScreen.description ?? ""}
              onChange={(e) =>
                onWelcomeChange({
                  ...welcomeScreen,
                  description: e.target.value,
                })
              }
              placeholder="Optional welcome description..."
              aria-label="Welcome description"
              className={cn(
                "mt-3 w-full resize-none rounded-md border border-transparent bg-transparent px-1 py-1 text-base leading-relaxed opacity-85 transition-colors sm:text-lg",
                "placeholder:text-current placeholder:opacity-45 hover:border-current/25 focus:border-current/50 focus:outline-none",
                welcomeAlign === "center" && "text-center"
              )}
            />

            <div
              className={cn(
                "mt-7 flex flex-wrap items-center gap-3",
                welcomeAlign === "center" ? "justify-center" : "justify-start"
              )}
            >
              <span
                style={primaryButtonStyle}
                className="inline-flex h-11 items-center gap-2 px-6 text-[15px] font-medium"
              >
                <input
                  type="text"
                  value={welcomeScreen.buttonText}
                  onChange={(e) =>
                    onWelcomeChange({
                      ...welcomeScreen,
                      buttonText: e.target.value,
                    })
                  }
                  aria-label="Start button text"
                  placeholder="Start"
                  size={Math.max(
                    5,
                    (welcomeScreen.buttonText || "Start").length
                  )}
                  className="bg-transparent text-center text-inherit placeholder:text-inherit placeholder:opacity-60 focus:outline-none"
                />
                <ArrowRight className="h-4 w-4 shrink-0" />
              </span>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (selectedPage?.kind === "thank_you") {
    return (
      <main
        className={cn(
          "flex min-w-0 flex-1 items-center justify-center overflow-y-auto bg-background p-4 sm:p-8 lg:p-12",
          className
        )}
      >
        <div
          style={containerStyle}
          className="w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-2xl border border-black/10 px-5 py-7 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:px-10 sm:py-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 bg-surface/90 px-3.5 py-2 text-primary backdrop-blur-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thank You screen · Shown after submission</span>
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={thankYouScreen.enabled}
              aria-label="Enable thank-you screen"
              onClick={() => onThankYouToggle(!thankYouScreen.enabled)}
              className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer"
            >
              <span>{thankYouScreen.enabled ? "Enabled" : "Disabled"}</span>
              <span
                className={cn(
                  "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                  thankYouScreen.enabled ? "bg-primary" : "bg-border"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                    thankYouScreen.enabled ? "translate-x-4.5" : "translate-x-1"
                  )}
                />
              </span>
            </button>
          </div>

          {!thankYouScreen.enabled && (
            <div className="mt-3 rounded-xl border border-black/10 bg-surface/90 px-4 py-2.5 text-xs text-secondary">
              Thank You screen is currently disabled. Respondents will see a
              simple confirmation after submitting. Your content below is
              preserved.
            </div>
          )}

          <div className="mt-5 flex justify-center">
            <ThankYouCard
              thankYouScreen={thankYouScreen}
              effectiveTheme={effectiveTheme}
              descriptionText={
                thankYouScreen.description?.trim() ||
                "Your response has been recorded."
              }
            />
          </div>

          <div className="mt-5 rounded-xl border border-black/10 bg-surface/95 p-4 text-primary shadow-xs backdrop-blur-xs">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Thank You content
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Heading"
                value={thankYouScreen.heading}
                onChange={(e) =>
                  onThankYouChange({
                    ...thankYouScreen,
                    heading: e.target.value,
                  })
                }
                placeholder="Thank you!"
              />
              <Input
                label="Completion button text"
                value={thankYouScreen.buttonText}
                onChange={(e) =>
                  onThankYouChange({
                    ...thankYouScreen,
                    buttonText: e.target.value,
                  })
                }
                placeholder="Back to start"
              />
            </div>
            <div className="mt-3 space-y-1">
              <label
                htmlFor="editor-thankyou-desc"
                className="block text-[13px] font-medium text-primary"
              >
                Description
              </label>
              <textarea
                id="editor-thankyou-desc"
                rows={2}
                value={thankYouScreen.description ?? ""}
                onChange={(e) =>
                  onThankYouChange({
                    ...thankYouScreen,
                    description: e.target.value,
                  })
                }
                placeholder="Your response has been recorded."
                className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-[13px] text-primary placeholder:text-secondary/70 focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!activePage && (!question || questionNumber === null)) {
    return (
      <main
        className={cn(
          "flex min-w-0 flex-1 items-center justify-center bg-background p-4 sm:p-10",
          className
        )}
      >
        <div className="max-w-sm rounded-xl border border-border bg-surface p-8 text-center text-primary">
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

  const pageQuestions = activePage
    ? activePage.questions
    : question
      ? [question]
      : [];
  const isMultiQuestionPage =
    pageQuestions.length > 1 ||
    (activePage !== null && getPageLayoutMode(theme.pageLayout) !== "one_per_page");

  const titleSize =
    effectiveTheme.questionTitleSize ?? effectiveTheme.headingScale ?? "md";
  const descSize = effectiveTheme.questionDescriptionSize ?? "md";

  const cardPad =
    effectiveTheme.layoutSpacing === "compact"
      ? "py-6 sm:py-8"
      : effectiveTheme.layoutSpacing === "spacious"
        ? "py-10 sm:py-16"
        : "py-7 sm:py-12";

  return (
    <main
      className={cn(
        "flex min-w-0 flex-1 items-center justify-center overflow-y-auto bg-background p-4 sm:p-8 lg:p-12",
        className
      )}
    >
      <div
        style={containerStyle}
        className={cn(
          "w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-2xl border border-black/10 px-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:px-12",
          cardPad
        )}
      >
        {isMultiQuestionPage && activePage && (
          <div className="mb-6 flex items-center justify-between gap-2 border-b border-current/15 pb-3 text-xs font-medium opacity-75">
            <span>{activePage.title}</span>
            <span className="tabular-nums">
              {pageQuestions.length}{" "}
              {pageQuestions.length === 1 ? "question" : "questions"}
            </span>
          </div>
        )}

        {pageQuestions.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium">This page has no questions yet</p>
            <p className="mt-1 text-xs opacity-75">
              Drag a question into this page or use a question menu in the
              Content panel to move questions here.
            </p>
          </div>
        ) : (
          <div className={cn(isMultiQuestionPage ? "space-y-8" : "")}>
            {pageQuestions.map((q) => {
              const qIdx = questions.findIndex((item) => item.id === q.id);
              const displayNumber =
                qIdx >= 0 ? qIdx + 1 : (questionNumber ?? 1);
              const meta = QUESTION_TYPE_META[q.type];
              const TypeIcon = meta.icon;
              const isFocusedQuestion =
                question?.id === q.id && isMultiQuestionPage;

              return (
                <div
                  key={q.id}
                  onClick={() => {
                    if (isMultiQuestionPage && onSelectQuestion) {
                      onSelectQuestion(q.id);
                    }
                  }}
                  className={cn(
                    isMultiQuestionPage &&
                      "rounded-xl p-3 transition-colors cursor-pointer",
                    isFocusedQuestion &&
                      "ring-2 ring-current/25 bg-black/[0.02]"
                  )}
                >
                  {/* Question number + Type badge */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                      <span>{displayNumber}</span>
                      <ArrowRight
                        className="h-3 w-3 opacity-70"
                        aria-hidden="true"
                      />
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-surface/90 px-2.5 py-1 text-xs font-medium text-secondary">
                      <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  {/* Editable Question title & description */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-baseline gap-1.5">
                      <input
                        type="text"
                        value={q.title}
                        onChange={(e) => onTitleChange(q.id, e.target.value)}
                        placeholder="Your question here..."
                        aria-label="Question title"
                        className={cn(
                          "w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 font-semibold tracking-tight transition-colors",
                          "placeholder:text-current placeholder:opacity-45 hover:border-current/25 focus:border-current/50 focus:outline-none",
                          titleSize === "sm"
                            ? "text-xl sm:text-2xl"
                            : titleSize === "lg"
                              ? "text-3xl sm:text-4xl"
                              : "text-2xl sm:text-3xl"
                        )}
                      />
                      {q.required && (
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
                      value={q.description ?? ""}
                      onChange={(e) =>
                        onDescriptionChange(q.id, e.target.value)
                      }
                      placeholder="Description (optional)"
                      aria-label="Question description"
                      className={cn(
                        "w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 opacity-80 transition-colors",
                        "placeholder:text-current placeholder:opacity-45 hover:border-current/25 focus:border-current/50 focus:outline-none",
                        descSize === "sm"
                          ? "text-xs sm:text-sm"
                          : descSize === "lg"
                            ? "text-base sm:text-lg"
                            : "text-sm sm:text-base"
                      )}
                    />
                  </div>

                  {/* Live themed respondent input / inline options */}
                  {q.type === "multiple_choice" || q.type === "dropdown" ? (
                    <div className="mt-6">
                      <OptionsEditor
                        type={q.type}
                        options={q.options ?? []}
                        onChange={(options) => onOptionsChange(q.id, options)}
                        theme={effectiveTheme}
                      />
                    </div>
                  ) : (
                    <div className="mt-6">
                      <AnswerInput
                        question={q}
                        value={previewAnswers[q.id] ?? ""}
                        onChange={(val) =>
                          setPreviewAnswers((prev) => ({
                            ...prev,
                            [q.id]: val,
                          }))
                        }
                        theme={effectiveTheme}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
