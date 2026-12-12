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
import { ArrowLeft, ArrowRight, Check, FileText, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordPublicEventApi } from "@/lib/api";
import {
  getThemeContainerStyle,
  getThemePrimaryButtonStyle,
} from "@/lib/form-theme";
import {
  filterRelevantAnswers,
  getNextQuestionIndex,
  getPreviousQuestionIndex,
  getReachableQuestionIndices,
} from "@/lib/logic-engine";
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
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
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

  const reachableIndices = useMemo(
    () => getReachableQuestionIndices(questions, logic, answers),
    [questions, logic, answers]
  );

  const rawStepPos = reachableIndices.indexOf(currentIndex);
  const activeIndex =
    rawStepPos >= 0 ? currentIndex : (reachableIndices[0] ?? 0);
  const currentQuestion = questions[activeIndex] ?? null;
  const currentStepPos = reachableIndices.indexOf(activeIndex);
  const totalSteps = reachableIndices.length;
  const isFirstStep = currentStepPos <= 0;
  const nextQuestionIndex = useMemo(
    () => getNextQuestionIndex(questions, logic, answers, activeIndex),
    [questions, logic, answers, activeIndex]
  );
  const isLastStep = nextQuestionIndex === null;

  const progressPercent =
    stage === "thank-you"
      ? 100
      : totalSteps > 0 && currentStepPos >= 0
        ? Math.round(((currentStepPos + 1) / totalSteps) * 100)
        : 0;

  const containerStyle = useMemo(() => getThemeContainerStyle(theme), [theme]);
  const primaryBtnStyle = useMemo(
    () => getThemePrimaryButtonStyle(theme),
    [theme]
  );

  const handleStart = useCallback(() => {
    const firstIdx = reachableIndices[0] ?? 0;
    startedAtRef.current = new Date().toISOString();
    idempotencyKeyRef.current = crypto.randomUUID();
    if (mode === "live" && !trackedStartRef.current) {
      trackedStartRef.current = true;
      void recordPublicEventApi(formId, "start", getOrCreateVisitId());
    }
    setError(null);
    setCurrentIndex(firstIdx);
    setStage("questions");
  }, [formId, getOrCreateVisitId, mode, reachableIndices]);

  const handleBack = useCallback(() => {
    setError(null);
    const prevIdx = getPreviousQuestionIndex(
      questions,
      logic,
      answers,
      activeIndex
    );
    if (prevIdx !== null) {
      setCurrentIndex(prevIdx);
    }
  }, [activeIndex, answers, logic, questions]);

  const handleNext = useCallback(async () => {
    if (!currentQuestion || isSubmitting) return;

    const validationError = validateQuestionAnswer(
      currentQuestion,
      answers[currentQuestion.id] ?? ""
    );
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);

    if (nextQuestionIndex !== null) {
      setCurrentIndex(nextQuestionIndex);
      return;
    }

    for (const idx of reachableIndices) {
      const q = questions[idx];
      if (!q) continue;
      const err = validateQuestionAnswer(q, answers[q.id] ?? "");
      if (err) {
        setCurrentIndex(idx);
        setError(err);
        return;
      }
    }

    const relevantAnswers = filterRelevantAnswers(questions, logic, answers);
    const visibleQuestions = reachableIndices.map((idx) => questions[idx]);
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
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit your response. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [
    answers,
    currentQuestion,
    formId,
    isSubmitting,
    logic,
    mode,
    nextQuestionIndex,
    onSubmitAnswers,
    questions,
    reachableIndices,
  ]);

  const handleRestart = useCallback(() => {
    setAnswers({});
    setError(null);
    setCurrentIndex(reachableIndices[0] ?? 0);
    setSubmission(null);
    if (welcomeScreen.enabled) {
      setStage("welcome");
    } else {
      startedAtRef.current = new Date().toISOString();
      idempotencyKeyRef.current = crypto.randomUUID();
      setStage("questions");
    }
  }, [reachableIndices, welcomeScreen.enabled]);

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
      `Please take a moment to answer ${totalSteps} ${
        totalSteps === 1 ? "question" : "questions"
      }.`;
    const startLabel = welcomeScreen.buttonText.trim() || "Start";

    return (
      <div
        className="flex min-h-screen flex-col justify-between"
        style={containerStyle}
      >
        {previewTopBar}

        <main className="mx-auto my-auto w-full max-w-2xl px-6 py-12">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-4 text-base leading-relaxed opacity-80 sm:text-lg">
            {welcomeDesc}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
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

    const tyHeading = thankYouScreen.heading.trim() || "Thank you!";
    const tyDesc =
      thankYouScreen.description?.trim() ||
      (mode === "preview"
        ? "Your preview submission is complete. Responses are not stored in preview mode."
        : "Your response has been recorded.");
    const tyButton = thankYouScreen.buttonText.trim() || "Back to start";
    const answeredCount =
      submission?.answers.filter((a) => a.value !== null && a.value !== "")
        .length ?? 0;

    return (
      <div className="flex min-h-screen flex-col" style={containerStyle}>
        {previewTopBar}
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-lg rounded-2xl border border-black/10 bg-surface px-8 py-12 text-center text-primary shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-success">
              <Check className="h-6 w-6" />
            </div>
            <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">
              {tyHeading}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-secondary">
              {tyDesc}
            </p>
            <p className="mt-2 text-xs text-secondary tabular-nums">
              {answeredCount} of {totalSteps} questions answered
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleRestart}
                style={primaryBtnStyle}
                className="inline-flex h-10 items-center gap-2 px-5 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{tyButton}</span>
              </button>
              {mode === "preview" && onExitPreview && (
                <Button variant="secondary" onClick={onExitPreview}>
                  Back to editor
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    void handleNext();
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
              backgroundColor: theme.accentColor,
            }}
            role="progressbar"
            aria-valuenow={Math.max(1, currentStepPos + 1)}
            aria-valuemin={1}
            aria-valuemax={Math.max(1, totalSteps)}
          />
        </div>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-4 text-xs font-medium opacity-75 sm:px-6">
          <span className="tabular-nums">
            Question {Math.max(1, currentStepPos + 1)} of {totalSteps}
          </span>
          <span className="tabular-nums">{progressPercent}%</span>
        </div>
      </div>

      {/* Centered question */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-8 sm:px-6 sm:py-10">
        <form
          key={currentQuestion.id}
          onSubmit={handleFormSubmit}
          noValidate
          className="w-full animate-[fadeIn_200ms_ease-out]"
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums">
            <span>{Math.max(1, currentStepPos + 1)}</span>
            <ArrowRight className="h-3 w-3 opacity-70" aria-hidden="true" />
          </div>

          <h1 className="mt-4 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
            {currentQuestion.title || "Untitled question"}
            {currentQuestion.required && (
              <span className="ml-1 text-error" aria-label="Required">
                *
              </span>
            )}
          </h1>

          {currentQuestion.description?.trim() && (
            <p className="mt-2.5 text-sm leading-relaxed opacity-80 sm:text-base">
              {currentQuestion.description}
            </p>
          )}

          {/* Answer input card surface keeps high contrast regardless of dark/colorful background */}
          <div className="mt-8 rounded-2xl border border-black/10 bg-surface p-5 text-primary shadow-[0_2px_12px_rgba(0,0,0,0.04)] sm:p-6">
            <AnswerInput
              question={currentQuestion}
              value={answers[currentQuestion.id] ?? ""}
              onChange={(value) => {
                setAnswers((prev) => ({
                  ...prev,
                  [currentQuestion.id]: value,
                }));
                if (error) setError(null);
              }}
              hasError={Boolean(error)}
            />
          </div>

          {error && (
            <p role="alert" className="mt-3 text-xs font-medium text-error">
              {error}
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
