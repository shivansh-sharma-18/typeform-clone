"use client";

import { ExternalLink } from "lucide-react";
import { QUESTION_TYPE_META } from "@/components/builder/question-type-meta";
import {
  computeChoiceDistribution,
  computeNumberStats,
  computeRatingStats,
  computeYesNoDistribution,
  formatResponseTimestamp,
  getQuestionAnswerValues,
  getTextAnswers,
} from "@/lib/results-analytics";
import type { FormResponse, Question } from "@/types/form";
import { AnswerDistributionChart } from "./answer-distribution-chart";

export interface QuestionAnalyticsProps {
  questions: Question[];
  responses: FormResponse[];
  onViewResponse: (responseId: string) => void;
}

export function QuestionAnalytics({
  questions,
  responses,
  onViewResponse,
}: QuestionAnalyticsProps) {
  if (questions.length === 0) {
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
      {questions.map((question, index) => {
        const meta = QUESTION_TYPE_META[question.type];
        const Icon = meta.icon;
        const answeredCount = getQuestionAnswerValues(
          responses,
          question.id
        ).length;

        return (
          <article
            key={question.id}
            className="rounded-xl border border-border bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-background px-1.5 text-[11px] font-semibold text-secondary tabular-nums border border-border">
                    {index + 1}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-secondary">
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                </div>
                <h3 className="text-[15px] font-semibold text-primary">
                  {question.title || "Untitled question"}
                </h3>
              </div>

              <span className="shrink-0 text-xs text-secondary tabular-nums">
                {answeredCount} of {responses.length}{" "}
                {responses.length === 1 ? "response" : "responses"}
              </span>
            </div>

            <div className="mt-5">
              <QuestionAnalyticsBody
                question={question}
                responses={responses}
                onViewResponse={onViewResponse}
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
  onViewResponse,
}: {
  question: Question;
  responses: FormResponse[];
  onViewResponse: (responseId: string) => void;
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

  // short_text, long_text, email
  const entries = getTextAnswers(question, responses);
  if (entries.length === 0) {
    return <p className="text-xs text-secondary">No answers submitted yet.</p>;
  }

  return (
    <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
      {entries.map((entry) => (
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
