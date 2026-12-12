"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, FileWarning, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useForms } from "@/components/providers/forms-provider";
import { Button } from "@/components/ui/button";
import type { FormSummary } from "@/types/form";
import { FormBuilder } from "./form-builder";

export function EditFormView({ formId }: { formId: string }) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { getFormById, loadFormById } = useForms();
  const cachedForm = getFormById(formId);

  const [fetchedForm, setFetchedForm] = useState<FormSummary | null>(
    cachedForm ?? null
  );
  const [isLoading, setIsLoading] = useState(!cachedForm);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  const fetchForm = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const form = await loadFormById(formId);
      if (!form) {
        setNotFound(true);
        setFetchedForm(null);
      } else {
        setFetchedForm(form);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load form from server."
      );
    } finally {
      setIsLoading(false);
    }
  }, [formId, loadFormById]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    loadFormById(formId)
      .then((form) => {
        if (cancelled) return;
        if (!form) {
          setNotFound(true);
          setFetchedForm(null);
        } else {
          setNotFound(false);
          setFetchedForm(form);
        }
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load form from server."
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
  }, [formId, loadFormById, user]);

  if (authLoading || !user || (isLoading && !fetchedForm)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
        Loading form builder...
      </div>
    );
  }

  if (error && !fetchedForm) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-error/30 bg-error-subtle text-error">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            Failed to load form
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-secondary">
            {error}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => void fetchForm()}>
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

  if (notFound || !fetchedForm) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-secondary">
            <FileWarning className="h-5 w-5" />
          </div>

          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            Form not found
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-secondary">
            No form with ID{" "}
            <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-primary">
              {formId}
            </code>{" "}
            exists in the database.
          </p>

          <Link
            href="/"
            className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-action px-4 text-sm font-medium text-action-fg transition-colors hover:bg-action-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to workspace
          </Link>
        </div>
      </div>
    );
  }

  return <FormBuilder key={fetchedForm.id} initialForm={fetchedForm} />;
}
