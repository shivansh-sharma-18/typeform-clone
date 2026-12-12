"use client";

import {
  computeCompletionMetrics,
  countReachableResponsesForQuestion,
  formatDurationSeconds,
  getQuestionAnswerValues,
} from "@/lib/results-analytics";
import { formatResponseCount } from "@/lib/utils";
import type { FormResponse, FormSummary } from "@/types/form";

export interface ResultsPerformanceProps {
  form: FormSummary;
  responses: FormResponse[];
}

export function ResultsPerformance({
  form,
  responses,
}: ResultsPerformanceProps) {
  const views = form.viewCount ?? 0;
  const starts = form.startCount ?? 0;
  const submissions = responses.length;
  const logic = form.logic ?? [];

  const { averageCompletionRate, averageDurationSeconds } =
    computeCompletionMetrics(form.questions, responses);

  // Use Submissions / Starts when actual start events exist; otherwise fall back
  // to documented question-level completion rate across submitted responses.
  const hasStartEvents = starts > 0;
  const completionPct = hasStartEvents
    ? Math.min(100, Math.round((submissions / starts) * 100))
    : averageCompletionRate;
  const completionCaption = hasStartEvents
    ? `Submissions / Starts (${submissions} / ${starts})`
    : "Avg. questions answered per submission";

  const funnelBase = Math.max(views, starts, submissions, 1);

  return (
    <section aria-label="Form performance" className="space-y-6">
      {/* 5 Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          label="Views"
          value={formatResponseCount(views)}
          caption="All-time deduplicated visits"
        />
        <MetricCard
          label="Starts"
          value={formatResponseCount(starts)}
          caption="All-time unique starts"
        />
        <MetricCard
          label="Submissions"
          value={formatResponseCount(submissions)}
        />
        <MetricCard
          label="Completion rate"
          value={completionPct !== null ? `${completionPct}%` : "—"}
          caption={completionCaption}
        />
        <MetricCard
          label="Avg. time"
          value={formatDurationSeconds(averageDurationSeconds)}
          caption="Timed submissions"
        />
      </div>

      {/* Performance Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Funnel */}
        <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Engagement funnel
          </h2>
          <p className="mt-1 text-xs text-secondary">
            All-time public views, starts, and total submissions (not filtered
            by date).
          </p>

          <div className="mt-5 space-y-4">
            {[
              { label: "Views", count: views },
              { label: "Starts", count: starts },
              { label: "Submissions", count: submissions },
            ].map((step) => {
              const pct = Math.round((step.count / funnelBase) * 100);
              return (
                <div key={step.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="font-medium text-primary">
                      {step.label}
                    </span>
                    <span className="text-xs text-secondary tabular-nums">
                      {formatResponseCount(step.count)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full border border-border/70 bg-background">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${step.count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Question-level reach & answer rates */}
        <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Question answer rates
          </h2>
          <p className="mt-1 text-xs text-secondary">
            Denominator excludes responses where conditional logic hid the
            question.
          </p>

          {form.questions.length === 0 ? (
            <p className="mt-6 text-xs text-secondary">
              No questions in this form yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {form.questions.map((question, idx) => {
                const reachableCount = countReachableResponsesForQuestion(
                  question.id,
                  form.questions,
                  logic,
                  responses
                );
                const answeredCount = getQuestionAnswerValues(
                  responses,
                  question.id,
                  form.questions,
                  logic
                ).length;
                const rate =
                  reachableCount > 0
                    ? Math.round((answeredCount / reachableCount) * 100)
                    : 0;

                return (
                  <div
                    key={question.id}
                    className="flex min-w-0 items-center justify-between gap-4 py-2.5 text-[13px]"
                  >
                    <span className="min-w-0 truncate text-primary">
                      <span className="mr-2 text-xs font-semibold text-secondary tabular-nums">
                        {idx + 1}.
                      </span>
                      {question.title || "Untitled question"}
                    </span>
                    <span className="shrink-0 text-xs text-secondary tabular-nums">
                      {answeredCount} / {reachableCount} ({rate}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  caption,
}: {
  label: string;
  value: string;
  caption?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="text-xs font-medium text-secondary">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-primary tabular-nums">
        {value}
      </p>
      {caption && (
        <p className="mt-1 text-[11px] leading-snug text-secondary">
          {caption}
        </p>
      )}
    </div>
  );
}

