"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, FileWarning, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  fetchFormById,
  fetchFormResponsesApi,
} from "@/lib/api";
import {
  formatAnswerValue,
  parseIsoTimestamp,
} from "@/lib/results-analytics";
import type { FormResponse, FormSummary } from "@/types/form";
import { IndividualResponseView } from "./individual-response-view";
import { QuestionAnalytics } from "./question-analytics";
import { ResponseList, type ResponseSortOrder } from "./response-list";
import { ResultsHeader } from "./results-header";
import { ResultsOverview } from "./results-overview";
import { ResultsTabs, type ResultsTab } from "./results-tabs";

export function ResultsView({ formId }: { formId: string }) {
  const [form, setForm] = useState<FormSummary | null>(null);
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ResultsTab>("summary");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<ResponseSortOrder>("newest");
  const [selectedResponseId, setSelectedResponseId] = useState<string | null>(
    null
  );

  const loadData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);
      setNotFound(false);

      try {
        const [loadedForm, loadedResponses] = await Promise.all([
          fetchFormById(formId),
          fetchFormResponsesApi(formId),
        ]);
        setForm(loadedForm);
        setResponses(loadedResponses);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setForm(null);
          setResponses([]);
        } else {
          setError(
            err instanceof Error ? err.message : "Failed to load form results."
          );
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [formId]
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchFormById(formId), fetchFormResponsesApi(formId)])
      .then(([loadedForm, loadedResponses]) => {
        if (cancelled) return;
        setForm(loadedForm);
        setResponses(loadedResponses);
        setError(null);
        setNotFound(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setForm(null);
          setResponses([]);
        } else {
          setError(
            err instanceof Error ? err.message : "Failed to load form results."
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

  const filteredAndSortedResponses = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    const idQuery = rawQuery.startsWith("#") ? rawQuery.slice(1) : rawQuery;
    const questions = form?.questions ?? [];

    const filtered = responses.filter((response) => {
      if (!rawQuery) return true;
      if (idQuery && response.id.toLowerCase().includes(idQuery)) return true;

      return response.answers.some((answer) => {
        const question = questions.find((q) => q.id === answer.questionId);
        const text = question
          ? formatAnswerValue(question, answer.value)
          : String(answer.value ?? "");
        return text.toLowerCase().includes(rawQuery);
      });
    });

    return [...filtered].sort((a, b) => {
      const timeA = parseIsoTimestamp(a.submittedAt).getTime();
      const timeB = parseIsoTimestamp(b.submittedAt).getTime();
      return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });
  }, [form?.questions, responses, searchQuery, sortOrder]);

  const selectedResponseIndex = useMemo(() => {
    if (!selectedResponseId) return -1;
    return filteredAndSortedResponses.findIndex(
      (r) => r.id === selectedResponseId
    );
  }, [filteredAndSortedResponses, selectedResponseId]);

  const selectedResponse =
    selectedResponseIndex >= 0
      ? filteredAndSortedResponses[selectedResponseIndex]
      : null;

  function handleViewResponse(responseId: string) {
    setSearchQuery("");
    setSelectedResponseId(responseId);
    setActiveTab("responses");
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-secondary">
        Loading results...
      </div>
    );
  }

  if (notFound) {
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
            was found.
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

  if (error || !form) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-xl border border-border bg-surface p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-error/30 bg-[#FEF2F2] text-error">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-primary">
            Unable to load results
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-secondary">
            {error ?? "An unexpected error occurred."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={() => void loadData(false)}>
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

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <ResultsHeader
        form={form}
        totalResponses={responses.length}
        isRefreshing={isRefreshing}
        onRefresh={() => void loadData(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ResultsTabs
            activeTab={activeTab}
            responseCount={responses.length}
            onChange={(tab) => {
              setActiveTab(tab);
              if (tab === "summary") {
                setSelectedResponseId(null);
              }
            }}
          />

          <Link
            href={`/forms/${form.id}`}
            className="text-[13px] font-medium text-secondary underline-offset-4 hover:text-primary hover:underline"
          >
            Open public form
          </Link>
        </div>

        {responses.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface px-6 py-16 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-secondary">
              <Inbox className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-medium text-primary">
              No responses collected yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-secondary">
              Once respondents submit this form, summary metrics, charts, and
              individual answers will appear here.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/forms/${form.id}`}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-action px-4 text-sm font-medium text-white transition-colors hover:bg-[#3A3A3C]"
              >
                Open respondent view
              </Link>
              <Link
                href={`/forms/${form.id}/edit`}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-primary hover:bg-hover"
              >
                Edit questions
              </Link>
            </div>
          </div>
        ) : activeTab === "summary" ? (
          <div className="space-y-6">
            <ResultsOverview
              questions={form.questions}
              responses={responses}
            />
            <QuestionAnalytics
              questions={form.questions}
              responses={responses}
              onViewResponse={handleViewResponse}
            />
          </div>
        ) : selectedResponse ? (
          <IndividualResponseView
            response={selectedResponse}
            questions={form.questions}
            currentIndex={selectedResponseIndex}
            totalResponses={filteredAndSortedResponses.length}
            onBack={() => setSelectedResponseId(null)}
            onPrevious={() => {
              const prev =
                filteredAndSortedResponses[selectedResponseIndex - 1];
              if (prev) setSelectedResponseId(prev.id);
            }}
            onNext={() => {
              const next =
                filteredAndSortedResponses[selectedResponseIndex + 1];
              if (next) setSelectedResponseId(next.id);
            }}
          />
        ) : (
          <ResponseList
            questions={form.questions}
            responses={filteredAndSortedResponses}
            searchQuery={searchQuery}
            sortOrder={sortOrder}
            onSearchChange={setSearchQuery}
            onToggleSort={() =>
              setSortOrder((prev) =>
                prev === "newest" ? "oldest" : "newest"
              )
            }
            onSelectResponse={setSelectedResponseId}
          />
        )}
      </main>
    </div>
  );
}
