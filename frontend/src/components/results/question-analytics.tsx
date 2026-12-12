"use client";

import { useMemo } from "react";
import { ExternalLink, Search } from "lucide-react";
import { QUESTION_TYPE_META } from "@/components/builder/question-type-meta";
import { Button } from "@/components/ui/button";
import {
  TEXT_ANSWER_PREVIEW_LIMIT,
  buildVersionAwareQuestionGroups,
  computeChoiceDistribution,
  computeNumberStats,
  computeRatingStats,
  computeYesNoDistribution,
  formatResponseTimestamp,
  getQuestionAnswerValues,
  getTextAnswers,
} from "@/lib/results-analytics";
import type { FormResponse, LogicRule, Question } from "@/types/form";
import { AnswerDistributionChart } from "./answer-distribution-chart";

export interface QuestionAnalyticsProps {
  questions: Question[];
  logic?: LogicRule[];
  responses: FormResponse[];
  textSearch: string;
  onTextSearchChange: (value: string) => void;
  onViewResponse: (responseId: string) => void;
  onViewAllResponses: (questionId: string) => void;
}

export function QuestionAnalytics({
  questions,
  logic = [],
  responses,
  textSearch,
  onTextSearchChange,
  onViewResponse,
  onViewAllResponses,
}: QuestionAnalyticsProps) {
  const groups = useMemo(
    () => buildVersionAwareQuestionGroups(questions, logic, responses),
    [questions, logic, responses]
  );

  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <p className="text-sm font-medium text-primary">
          This form has no questions yet
        </p>
        <p className="mt-1 text-xs text-secondary">
          Add questions in the builder to see question-level analytics.
        </p>
      </div>
    );
  }

  return (
    <section aria-label="Question analytics" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={textSearch}
            onChange={(e) => onTextSearchChange(e.target.value)}
            placeholder="Filter text answers..."
            aria-label="Filter text answers"
            className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-[13px] text-primary placeholder:text-secondary/70 transition-colors focus:border-primary focus:outline-none"
          />
        </div>
        <span className="text-xs text-secondary tabular-nums">
          {responses.length}{" "}
          {responses.length === 1 ? "response" : "responses"} in range
        </span>
      </div>

      {groups.map((group) => {
        const { question, applicableResponses } = group;
        const meta = QUESTION_TYPE_META[question.type];
        const Icon = meta.icon;
        const answeredCount = getQuestionAnswerValues(
          applicableResponses,
          question.id
        ).length;

        return (
          <article
            key={group.key}
            className="rounded-xl border border-border bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1.5 text-[11px] font-semibold text-secondary tabular-nums">
                    {group.displayNumber}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-secondary">
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>

                  {(group.hasMultipleVersions || group.isHistoricalOnly) &&
                    group.versionNumbers.length > 0 && (
                      <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-secondary tabular-nums">
                        {group.versionNumbers.map((v) => `v${v}`).join(", ")}
                      </span>
                    )}

                  {group.isHistoricalOnly && (
                    <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-secondary">
                      Removed in latest
                    </span>
                  )}
                </div>
                <h3 className="text-[15px] font-semibold text-primary">
                  {question.title || "Untitled question"}
                </h3>
              </div>

              <span className="shrink-0 text-xs text-secondary tabular-nums">
                {answeredCount} of {applicableResponses.length} encountered
              </span>
            </div>

            <div className="mt-5">
              <QuestionAnalyticsBody
                question={question}
                responses={applicableResponses}
                textSearch={textSearch}
                onViewResponse={onViewResponse}
                onViewAllResponses={onViewAllResponses}
              />
            </div>
          </article>
        );
      })}
    </section>
  );
}

function QuestionAnalyticsBody({
  question,
  responses,
  textSearch,
  onViewResponse,
  onViewAllResponses,
}: {
  question: Question;
  responses: FormResponse[];
  textSearch: string;
  onViewResponse: (responseId: string) => void;
  onViewAllResponses: (questionId: string) => void;
}) {
  if (question.type === "multiple_choice" || question.type === "dropdown") {
    const { buckets } = computeChoiceDistribution(question, responses);
    return <AnswerDistributionChart buckets={buckets} />;
  }

  if (question.type === "yes_no") {
    const { buckets } = computeYesNoDistribution(question, responses);
    return <AnswerDistributionChart buckets={buckets} />;
  }

  if (question.type === "number") {
    const stats = computeNumberStats(question, responses);
    if (stats.count === 0) {
      return (
        <p className="text-xs text-secondary">No numeric answers yet.</p>
      );
    }

    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricTile label="Count" value={String(stats.count)} />
        <MetricTile
          label="Average"
          value={stats.average !== null ? String(stats.average) : "—"}
        />
        <MetricTile
          label="Minimum"
          value={stats.min !== null ? String(stats.min) : "—"}
        />
        <MetricTile
          label="Maximum"
          value={stats.max !== null ? String(stats.max) : "—"}
        />
      </div>
    );
  }

  if (question.type === "rating") {
    const stats = computeRatingStats(question, responses);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <MetricTile
            label="Average rating"
            value={
              stats.average !== null
                ? `${stats.average} / ${stats.maxConfig}`
                : "—"
            }
          />
          <MetricTile
            label="Configured range"
            value={`${stats.minConfig} – ${stats.maxConfig}`}
          />
          <MetricTile label="Answered" value={String(stats.count)} />
        </div>

        <AnswerDistributionChart buckets={stats.distribution} />

        {(stats.minLabel || stats.maxLabel) && (
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>
              {stats.minConfig}: {stats.minLabel || "Min"}
            </span>
            <span>
              {stats.maxConfig}: {stats.maxLabel || "Max"}
            </span>
          </div>
        )}
      </div>
    );
  }

  // short_text, long_text, email -> show at most 3 preview cards
  const allEntries = getTextAnswers(question, responses);
  const query = textSearch.trim().toLowerCase();
  const filteredEntries = query
    ? allEntries.filter((e) => e.text.toLowerCase().includes(query))
    : allEntries;

  if (filteredEntries.length === 0) {
    return (
      <p className="text-xs text-secondary">
        {query ? "No answers match your search." : "No answers submitted yet."}
      </p>
    );
  }

  const visibleEntries = filteredEntries.slice(0, TEXT_ANSWER_PREVIEW_LIMIT);
  const hasMore = filteredEntries.length > TEXT_ANSWER_PREVIEW_LIMIT;

  return (
    <div className="space-y-2">
      {visibleEntries.map((entry) => (
        <div
          key={`${question.id}-${entry.responseId}`}
          className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/50 px-3.5 py-2.5"
        >
          <div className="min-w-0">
            <p className="break-words text-[13px] text-primary">{entry.text}</p>
            <p className="mt-1 text-[11px] text-secondary">
              {formatResponseTimestamp(entry.submittedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onViewResponse(entry.responseId)}
            className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-secondary transition-colors hover:bg-hover hover:text-primary cursor-pointer"
            title="View full response"
          >
            <span>View</span>
            <ExternalLink className="h-3 w-3" />
          </button>
        </div>
      ))}

      {hasMore && (
        <div className="pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onViewAllResponses(question.id)}
            className="h-8 text-xs"
          >
            View all {filteredEntries.length} responses
          </Button>
        </div>
      )}
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/50 px-3.5 py-2.5">
      <p className="text-[11px] font-medium text-secondary">{label}</p>
      <p className="mt-1 text-base font-semibold text-primary tabular-nums">
        {value}
      </p>
    </div>
  );
}
