"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, FileText, FileWarning, RefreshCw } from "lucide-react";
import { useForms } from "@/components/providers/forms-provider";
import { Button } from "@/components/ui/button";
import {
  buildSubmissionPayload,
  submitFormResponse,
  validateQuestionAnswer,
  type FormSubmissionPayload,
} from "@/lib/respondent-submission";
import type { FormSummary } from "@/types/form";
import { QuestionScreen } from "./question-screen";
import { RespondentProgress } from "./respondent-progress";
import { ThankYouScreen } from "./thank-you-screen";
import { WelcomeScreen } from "./welcome-screen";

type RespondentStage = "welcome" | "questions" | "thank-you";

export function RespondentView({ formId }: { formId: string }) {
  const { getFormById, loadFormById, refreshForms } = useForms();
  const cachedForm = getFormById(formId);

  const [form, setForm] = useState<FormSummary | null>(cachedForm ?? null);
  const [isLoading, setIsLoading] = useState(!cachedForm);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [stage, setStage] = useState<RespondentStage>("welcome");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<FormSubmissionPayload | null>(
    null
  );

  const fetchPublicForm = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setNotFound(false);
    try {
      const loaded = await loadFormById(formId);
      if (!loaded) {
        setNotFound(true);
        setForm(null);
      } else {
        setForm(loaded);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Unable to load this form."
      );
    } finally {
      setIsLoading(false);
    }
  }, [formId, loadFormById]);

  useEffect(() => {
    let cancelled = false;
    loadFormById(formId)
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setNotFound(true);
          setForm(null);
        } else {
          setNotFound(false);
          setForm(loaded);
        }
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : "Unable to load this form."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [formId, loadFormById]);

  const questions = useMemo(() => form?.questions ?? [], [form]);
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex] ?? null;

  const handleStart = useCallback(() => {
    setError(null);
    setCurrentIndex(0);
    setStage("questions");
  }, []);

  const handleBack = useCallback(() => {
    setError(null);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNext = useCallback(async () => {
    if (!form || !currentQuestion || isSubmitting) return;

    const validationError = validateQuestionAnswer(
      currentQuestion,
      answers[currentQuestion.id] ?? ""
    );
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);

    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildSubmissionPayload(form.id, questions, answers);
      const result = await submitFormResponse(payload);
      setSubmission(result);
      setStage("thank-you");
      void refreshForms();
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
    currentIndex,
    currentQuestion,
    form,
    isSubmitting,
    questions,
    refreshForms,
    totalQuestions,
  ]);

  const handleRestart = useCallback(() => {
    setAnswers({});
    setError(null);
    setCurrentIndex(0);
    setSubmission(null);
    setStage("welcome");
  }, []);

  useEffect(() => {
    if (!form || totalQuestions === 0) return;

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

      if (stage !== "questions") return;

      if (isTypingField) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        void handleNext();
      } else if (event.key === "ArrowLeft" && currentIndex > 0) {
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
    currentIndex,
    form,
    handleBack,
    handleNext,
    handleStart,
    stage,
    totalQuestions,
  ]);

  if (isLoading && !form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
        Loading form...
      </div>
    );
  }

  if (loadError && !form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-error/30 bg-[#FEF2F2] text-error">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            Unable to load form
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            {loadError}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => void fetchPublicForm()}>
              <RefreshCw className="h-4 w-4" />
              <span>Retry</span>
            </Button>
            <Link
              href="/"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary hover:bg-hover"
            >
              Back to workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-secondary">
            <FileWarning className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            Form not found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            We couldn&apos;t find a form with ID{" "}
            <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-primary">
              {formId}
            </code>
            .
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-action px-4 text-sm font-medium text-white transition-colors hover:bg-[#3A3A3C]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to workspace</span>
          </Link>
        </div>
      </div>
    );
  }

  if (totalQuestions === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-secondary">
            <FileText className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            {form.title || "Untitled form"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            This form doesn&apos;t have any questions yet. Add questions in the
            form builder before sharing it with respondents.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/forms/${form.id}/edit`}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-action px-4 text-sm font-medium text-white transition-colors hover:bg-[#3A3A3C]"
            >
              Open in builder
            </Link>
            <Link
              href="/"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary transition-colors hover:bg-hover"
            >
              Back to workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (stage === "welcome") {
    return (
      <WelcomeScreen
        title={form.title || "Untitled form"}
        description={
          form.description?.trim() ||
          `Please take a moment to answer ${totalQuestions} ${
            totalQuestions === 1 ? "question" : "questions"
          }.`
        }
        questionCount={totalQuestions}
        onStart={handleStart}
      />
    );
  }

  if (stage === "thank-you") {
    const answeredCount =
      submission?.answers.filter((a) => a.value !== null && a.value !== "")
        .length ?? 0;

    return (
      <ThankYouScreen
        formTitle={form.title || "Untitled form"}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        onRestart={handleRestart}
      />
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <RespondentProgress
        currentIndex={currentIndex}
        totalQuestions={totalQuestions}
      />

      <QuestionScreen
        question={currentQuestion}
        questionNumber={currentIndex + 1}
        totalQuestions={totalQuestions}
        value={answers[currentQuestion.id] ?? ""}
        error={error}
        isSubmitting={isSubmitting}
        onChange={(value) => {
          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
          if (error) setError(null);
        }}
        onNext={() => void handleNext()}
        onBack={handleBack}
      />
    </div>
  );
}
