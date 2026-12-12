"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, FileWarning, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError, fetchPublicFormById } from "@/lib/api";
import {
  applyAppearanceToDocument,
  getStoredAppearanceMode,
} from "@/lib/appearance";
import {
  DEFAULT_THANK_YOU_SCREEN,
  DEFAULT_THEME,
  DEFAULT_WELCOME_SCREEN,
} from "@/lib/form-theme";
import { submitFormResponse } from "@/lib/respondent-submission";
import type { FormSummary } from "@/types/form";
import { RespondentFlow } from "./respondent-flow";

export function RespondentView({ formId }: { formId: string }) {
  const [form, setForm] = useState<FormSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Keep public respondent pages isolated from the creator's global app dark mode
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "light";
    return () => {
      applyAppearanceToDocument(getStoredAppearanceMode());
    };
  }, []);

  const fetchPublicForm = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setNotFound(false);
    try {
      const loaded = await fetchPublicFormById(formId);
      setForm(loaded);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
        setForm(null);
      } else {
        setLoadError(
          err instanceof Error ? err.message : "Unable to load this form."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    let cancelled = false;
    fetchPublicFormById(formId)
      .then((loaded) => {
        if (cancelled) return;
        setNotFound(false);
        setForm(loaded);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setForm(null);
        } else {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load this form."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [formId]);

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
            We couldn&apos;t find a published form with ID{" "}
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

  return (
    <RespondentFlow
      formId={form.id}
      title={form.title || "Untitled form"}
      description={form.description}
      questions={form.questions}
      theme={form.theme ?? DEFAULT_THEME}
      welcomeScreen={form.welcomeScreen ?? DEFAULT_WELCOME_SCREEN}
      thankYouScreen={form.thankYouScreen ?? DEFAULT_THANK_YOU_SCREEN}
      logic={form.logic ?? []}
      mode="live"
      onSubmitAnswers={submitFormResponse}
    />
  );
}
