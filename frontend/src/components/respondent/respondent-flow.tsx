"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordPublicEventApi } from "@/lib/api";
import {
  getThemeContainerStyle,
  getThemePrimaryButtonStyle,
  resolvePageTheme,
} from "@/lib/form-theme";
import { filterRelevantAnswers } from "@/lib/logic-engine";
import {
  getPageLayoutMode,
  getReachableFormPages,
} from "@/lib/page-layout";
import {
  buildSubmissionPayload,
  validateQuestionAnswer,
  type FormSubmissionPayload,
} from "@/lib/respondent-submission";
import type {
  FormTheme,
  LogicRule,
  Question,
  ThankYouScreenConfig,
  WelcomeScreenConfig,
} from "@/types/form";
import { AnswerInput } from "./answer-input";
import { ThankYouCard } from "./thank-you-card";

type Stage = "welcome" | "questions" | "thank-you";

export interface RespondentFlowProps {
  formId: string;
  title: string;
  description?: string;
  questions: Question[];
  theme: FormTheme;
  welcomeScreen: WelcomeScreenConfig;
  thankYouScreen: ThankYouScreenConfig;
  logic: LogicRule[];
  mode: "live" | "preview";
  onExitPreview?: () => void;
  onSubmitAnswers?: (
    payload: FormSubmissionPayload
  ) => Promise<FormSubmissionPayload>;
}

export function RespondentFlow({
  formId,
  title,
  description,
  questions,
  theme,
  welcomeScreen,
  thankYouScreen,
  logic,
  mode,
  onExitPreview,
  onSubmitAnswers,
}: RespondentFlowProps) {
  const [stage, setStage] = useState<Stage>(() =>
    welcomeScreen.enabled ? "welcome" : "questions"
  );
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<FormSubmissionPayload | null>(
    null
  );
  const startedAtRef = useRef<string | undefined>(undefined);
  const idempotencyKeyRef = useRef<string | undefined>(undefined);
  const visitIdRef = useRef<string | undefined>(undefined);
  const trackedViewRef = useRef(false);
  const trackedStartRef = useRef(false);

  const getOrCreateVisitId = useCallback((): string => {
    if (visitIdRef.current) return visitIdRef.current;
    const storageKey = `tf_visit_${formId}`;
    try {
      const existing = window.sessionStorage.getItem(storageKey);
      if (existing) {
        visitIdRef.current = existing;
        return existing;
      }
      const created = crypto.randomUUID();
      window.sessionStorage.setItem(storageKey, created);
      visitIdRef.current = created;
      return created;
    } catch {
      const fallback = crypto.randomUUID();
      visitIdRef.current = fallback;
      return fallback;
    }
  }, [formId]);

  useEffect(() => {
    if (mode !== "live" || trackedViewRef.current) return;
    trackedViewRef.current = true;
    const visitId = getOrCreateVisitId();
    void recordPublicEventApi(formId, "view", visitId);

    if (!welcomeScreen.enabled) {
      startedAtRef.current = new Date().toISOString();
      idempotencyKeyRef.current = crypto.randomUUID();
      if (!trackedStartRef.current) {
        trackedStartRef.current = true;
        void recordPublicEventApi(formId, "start", visitId);
      }
    }
  }, [formId, getOrCreateVisitId, mode, welcomeScreen.enabled]);

  const reachablePages = useMemo(
    () => getReachableFormPages(questions, logic, answers, theme.pageLayout),
    [questions, logic, answers, theme.pageLayout]
  );

  const rawPagePos = currentPageId
    ? reachablePages.findIndex((p) => p.id === currentPageId)
    : -1;
  const activePagePos = rawPagePos >= 0 ? rawPagePos : 0;
  const activePage = reachablePages[activePagePos] ?? null;
  const totalPages = reachablePages.length;
  const totalVisibleQuestions = useMemo(
    () => reachablePages.reduce((sum, p) => sum + p.questions.length, 0),
    [reachablePages]
  );
  const isFirstStep = activePagePos <= 0;
  const nextPage =
    activePagePos + 1 < totalPages ? reachablePages[activePagePos + 1] : null;
  const isLastStep = nextPage === null;
  const layoutMode = getPageLayoutMode(theme.pageLayout);

  const progressPercent =
    stage === "thank-you"
      ? 100
      : totalPages > 0
        ? Math.round(((activePagePos + 1) / totalPages) * 100)
        : 0;

  const activePageKey =
    stage === "welcome"
      ? "welcome"
      : stage === "thank-you"
        ? "thank_you"
        : (activePage?.pageKey ?? "welcome");
  const activePageTheme = useMemo(
    () => resolvePageTheme(theme, activePageKey),
    [theme, activePageKey]
  );

  const containerStyle = useMemo(
    () => getThemeContainerStyle(activePageTheme),
    [activePageTheme]
  );
  const primaryBtnStyle = useMemo(
    () => getThemePrimaryButtonStyle(activePageTheme),
    [activePageTheme]
  );

  const handleStart = useCallback(() => {
    startedAtRef.current = new Date().toISOString();
    idempotencyKeyRef.current = crypto.randomUUID();
    if (mode === "live" && !trackedStartRef.current) {
      trackedStartRef.current = true;
      void recordPublicEventApi(formId, "start", getOrCreateVisitId());
    }
    setFieldErrors({});
    setSubmitError(null);
    setCurrentPageId(reachablePages[0]?.id ?? null);
    setStage("questions");
  }, [formId, getOrCreateVisitId, mode, reachablePages]);

  const handleBack = useCallback(() => {
    setFieldErrors({});
    setSubmitError(null);
    if (activePagePos > 0) {
      setCurrentPageId(reachablePages[activePagePos - 1]?.id ?? null);
    }
  }, [activePagePos, reachablePages]);

  const handleNext = useCallback(async () => {
    if (!activePage || isSubmitting) return;

    const pageValidationErrors: Record<string, string> = {};
    for (const q of activePage.questions) {
      const err = validateQuestionAnswer(q, answers[q.id] ?? "");
      if (err) {
        pageValidationErrors[q.id] = err;
      }
    }

    if (Object.keys(pageValidationErrors).length > 0) {
      setFieldErrors(pageValidationErrors);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);

    if (nextPage !== null) {
      setCurrentPageId(nextPage.id);
      return;
    }

    for (const page of reachablePages) {
      for (const q of page.questions) {
        const err = validateQuestionAnswer(q, answers[q.id] ?? "");
        if (err) {
          setCurrentPageId(page.id);
          setFieldErrors({ [q.id]: err });
          return;
        }
      }
    }

    const relevantAnswers = filterRelevantAnswers(questions, logic, answers);
    const visibleQuestions = reachablePages.flatMap((p) => p.questions);
    const payload = buildSubmissionPayload(
      formId,
      visibleQuestions,
      relevantAnswers,
      {
        startedAt: startedAtRef.current,
        idempotencyKey: idempotencyKeyRef.current,
      }
    );

    if (mode === "preview" || !onSubmitAnswers) {
      setSubmission(payload);
      setStage("thank-you");
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await onSubmitAnswers(payload);
      setSubmission(saved);
      setStage("thank-you");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to submit your response. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    activePage,
    answers,
    formId,
    isSubmitting,
    logic,
    mode,
    nextPage,
    onSubmitAnswers,
    questions,
    reachablePages,
  ]);

  const handleRestart = useCallback(() => {
    setAnswers({});
    setFieldErrors({});
    setSubmitError(null);
    setCurrentPageId(reachablePages[0]?.id ?? null);
    setSubmission(null);
    if (welcomeScreen.enabled) {
      setStage("welcome");
    } else {
      startedAtRef.current = new Date().toISOString();
      idempotencyKeyRef.current = crypto.randomUUID();
      setStage("questions");
    }
  }, [reachablePages, welcomeScreen.enabled]);

  useEffect(() => {
    if (questions.length === 0) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName ?? "";
      const isTypingField =
        tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT";

      if (stage === "welcome" && event.key === "Enter" && !isTypingField) {
        event.preventDefault();
        handleStart();
        return;
      }

      if (stage !== "questions" || isTypingField) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        void handleNext();
      } else if (event.key === "ArrowLeft" && !isFirstStep) {
        event.preventDefault();
        handleBack();
      } else if (event.key === "Enter" && tagName !== "BUTTON") {
        event.preventDefault();
        void handleNext();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    handleBack,
    handleNext,
    handleStart,
    isFirstStep,
    questions.length,
    stage,
  ]);

  const previewTopBar =
    mode === "preview" && onExitPreview ? (
      <header className="sticky top-0 z-20 border-b border-border bg-surface text-primary">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="secondary" size="sm" onClick={onExitPreview}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to editor</span>
            </Button>
            <span className="hidden truncate text-sm font-medium sm:inline">
              {title || "Untitled form"}
            </span>
          </div>
          <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-secondary">
            Preview mode
          </span>
        </div>
      </header>
    ) : null;

  if (questions.length === 0) {
    return (
      <div
        className="flex min-h-screen flex-col"
        style={containerStyle}
      >
        {previewTopBar}
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-md rounded-2xl border border-black/10 bg-surface p-8 text-center text-primary">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-secondary">
              <FileText className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-lg font-semibold tracking-tight">
              {title || "Untitled form"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-secondary">
              This form doesn&apos;t have any questions yet.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {mode === "preview" && onExitPreview ? (
                <Button onClick={onExitPreview}>Back to editor</Button>
              ) : (
                <Link
                  href="/"
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary hover:bg-hover"
                >
                  Back to workspace
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "welcome") {
    const heading =
      welcomeScreen.heading?.trim() || title || "Untitled form";
    const welcomeDesc =
      welcomeScreen.description?.trim() ||
      description?.trim() ||
      `Please take a moment to answer ${totalVisibleQuestions} ${
        totalVisibleQuestions === 1 ? "question" : "questions"
      }.`;
    const startLabel = welcomeScreen.buttonText.trim() || "Start";

    const welcomeAlign = welcomeScreen.alignment ?? "left";
    const welcomeSpacing =
      welcomeScreen.spacing ?? activePageTheme.layoutSpacing ?? "comfortable";
    const headingScale = activePageTheme.headingScale ?? "md";
    const welcomePadClass =
      welcomeSpacing === "compact"
        ? "py-8"
        : welcomeSpacing === "spacious"
          ? "py-16 sm:py-20"
          : "py-12";
    const welcomeHeadingClass =
      headingScale === "sm"
        ? "text-2xl sm:text-3xl"
        : headingScale === "lg"
          ? "text-4xl sm:text-5xl"
          : "text-3xl sm:text-4xl";

    return (
      <div
        className="flex min-h-screen flex-col justify-between"
        style={containerStyle}
      >
        {previewTopBar}

        <main
          className={`mx-auto my-auto w-full max-w-2xl px-6 ${welcomePadClass} ${
            welcomeAlign === "center" ? "text-center" : "text-left"
          }`}
        >
          <h1 className={`font-semibold tracking-tight ${welcomeHeadingClass}`}>
            {heading}
          </h1>
          <p className="mt-4 text-base leading-relaxed opacity-80 sm:text-lg">
            {welcomeDesc}
          </p>

          <div
            className={`mt-8 flex flex-wrap items-center gap-4 ${
              welcomeAlign === "center" ? "justify-center" : "justify-start"
            }`}
          >
            <button
              type="button"
              onClick={handleStart}
              style={primaryBtnStyle}
              className="inline-flex h-11 items-center gap-2 px-6 text-[15px] font-medium transition-opacity hover:opacity-90 cursor-pointer"
            >
              <span>{startLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-xs opacity-70">
              press <kbd className="font-semibold">Enter ↵</kbd>
            </span>
          </div>
        </main>

        <footer className="mx-auto w-full max-w-2xl px-6 pb-8 text-xs opacity-60">
          Powered by Typeform Clone
        </footer>
      </div>
    );
  }

  if (stage === "thank-you") {
    if (!thankYouScreen.enabled) {
      return (
        <div className="flex min-h-screen flex-col" style={containerStyle}>
          {previewTopBar}
          <div className="flex flex-1 items-center justify-center px-6 py-12">
            <div className="w-full max-w-md rounded-2xl border border-black/10 bg-surface px-8 py-10 text-center text-primary shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#ECFDF3] text-success">
                <Check className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-lg font-semibold tracking-tight">
                Submitted
              </h1>
              <p className="mt-1.5 text-sm text-secondary">
                Your response has been recorded.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button variant="secondary" onClick={handleRestart}>
                  <RotateCcw className="h-4 w-4" />
                  <span>Submit another response</span>
                </Button>
                {mode === "preview" && onExitPreview && (
                  <Button onClick={onExitPreview}>Back to editor</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    const tyDesc =
      thankYouScreen.description?.trim() ||
      (mode === "preview"
        ? "Your preview submission is complete. Responses are not stored in preview mode."
        : "Your response has been recorded.");
    const answeredCount =
      submission?.answers.filter((a) => a.value !== null && a.value !== "")
        .length ?? 0;

    return (
      <div className="flex min-h-screen flex-col" style={containerStyle}>
        {previewTopBar}
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <ThankYouCard
            thankYouScreen={thankYouScreen}
            effectiveTheme={activePageTheme}
            descriptionText={tyDesc}
            answeredSummary={`${answeredCount} of ${totalVisibleQuestions} ${
              totalVisibleQuestions === 1 ? "question" : "questions"
            } answered`}
            onAction={handleRestart}
            showBackToEditor={mode === "preview"}
            onExitPreview={onExitPreview}
          />
        </div>
      </div>
    );
  }

  if (!activePage) return null;

  function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    void handleNext();
  }

  const isMultiQuestionPage =
    layoutMode !== "one_per_page" || activePage.questions.length > 1;
  const globalQuestionOrder = new Map<string, number>();
  let runningNum = 0;
  for (const page of reachablePages) {
    for (const q of page.questions) {
      runningNum += 1;
      globalQuestionOrder.set(q.id, runningNum);
    }
  }

  return (
    <div className="flex min-h-screen flex-col" style={containerStyle}>
      {previewTopBar}

      {/* Progress bar */}
      <div className="w-full">
        <div className="h-1 w-full bg-black/10">
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: activePageTheme.accentColor,
            }}
            role="progressbar"
            aria-valuenow={Math.max(1, activePagePos + 1)}
            aria-valuemin={1}
            aria-valuemax={Math.max(1, totalPages)}
          />
        </div>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-4 text-xs font-medium opacity-75 sm:px-6">
          <span className="tabular-nums">
            {isMultiQuestionPage
              ? `Page ${Math.max(1, activePagePos + 1)} of ${totalPages}`
              : `Question ${Math.max(1, activePagePos + 1)} of ${totalPages}`}
          </span>
          <span className="tabular-nums">{progressPercent}%</span>
        </div>
      </div>

      {/* Centered page */}
      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 items-center px-4 sm:px-6 ${
          activePageTheme.layoutSpacing === "compact"
            ? "py-5 sm:py-6"
            : activePageTheme.layoutSpacing === "spacious"
              ? "py-12 sm:py-16"
              : "py-8 sm:py-10"
        }`}
      >
        <form
          key={activePage.id}
          onSubmit={handleFormSubmit}
          noValidate
          className="w-full animate-[fadeIn_200ms_ease-out]"
        >
          {isMultiQuestionPage && layoutMode === "custom" && (
            <p className="mb-6 text-xs font-semibold uppercase tracking-wider opacity-65">
              {activePage.title}
            </p>
          )}

          <div className="space-y-10">
            {activePage.questions.map((questionItem) => {
              const qNumber = globalQuestionOrder.get(questionItem.id) ?? 1;
              const qError = fieldErrors[questionItem.id];
              return (
                <div key={questionItem.id}>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                    <span>{qNumber}</span>
                    <ArrowRight
                      className="h-3 w-3 opacity-70"
                      aria-hidden="true"
                    />
                  </div>

                  <h1
                    className={`mt-3 break-words font-semibold tracking-tight ${
                      (activePageTheme.questionTitleSize ??
                        activePageTheme.headingScale ??
                        "md") === "sm"
                        ? "text-xl sm:text-2xl"
                        : (activePageTheme.questionTitleSize ??
                              activePageTheme.headingScale ??
                              "md") === "lg"
                          ? "text-3xl sm:text-4xl"
                          : "text-2xl sm:text-3xl"
                    }`}
                  >
                    {questionItem.title || "Untitled question"}
                    {questionItem.required && (
                      <span className="ml-1 text-error" aria-label="Required">
                        *
                      </span>
                    )}
                  </h1>

                  {questionItem.description?.trim() && (
                    <p
                      className={`mt-2 leading-relaxed opacity-80 ${
                        activePageTheme.questionDescriptionSize === "sm"
                          ? "text-xs sm:text-sm"
                          : activePageTheme.questionDescriptionSize === "lg"
                            ? "text-base sm:text-lg"
                            : "text-sm sm:text-base"
                      }`}
                    >
                      {questionItem.description}
                    </p>
                  )}

                  <div className="mt-6">
                    <AnswerInput
                      question={questionItem}
                      value={answers[questionItem.id] ?? ""}
                      onChange={(value) => {
                        setAnswers((prev) => ({
                          ...prev,
                          [questionItem.id]: value,
                        }));
                        if (fieldErrors[questionItem.id]) {
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next[questionItem.id];
                            return next;
                          });
                        }
                        if (submitError) setSubmitError(null);
                      }}
                      hasError={Boolean(qError)}
                      theme={activePageTheme}
                      disabled={isSubmitting}
                    />
                  </div>

                  {qError && (
                    <p
                      role="alert"
                      className="mt-2.5 text-xs font-medium text-error"
                    >
                      {qError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {submitError && (
            <p role="alert" className="mt-4 text-xs font-medium text-error">
              {submitError}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 sm:mt-10">
            <Button
              type="button"
              variant="secondary"
              onClick={handleBack}
              disabled={isFirstStep || isSubmitting}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>

            <div className="flex items-center gap-3">
              <span className="hidden text-xs opacity-70 sm:inline">
                press <kbd className="font-semibold">Enter ↵</kbd>
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                style={primaryBtnStyle}
                className="inline-flex h-10 items-center gap-2 px-5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <span>
                  {isSubmitting
                    ? "Submitting..."
                    : isLastStep
                      ? "Submit"
                      : "Next"}
                </span>
                {isLastStep ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
