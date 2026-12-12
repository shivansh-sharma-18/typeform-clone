"use client";

import {
  computeCompletionMetrics,
  formatDurationSeconds,
  formatResponseTimestamp,
  getQuestionAnswerValues,
} from "@/lib/results-analytics";
import { formatResponseCount } from "@/lib/utils";
import type { FormResponse, Question } from "@/types/form";

export interface ResultsOverviewProps {
  questions: Question[];
  responses: FormResponse[];
}

export function ResultsOverview({
  questions,
  responses,
}: ResultsOverviewProps) {
  const totalResponses = responses.length;
  const latestResponse = responses[0]?.submittedAt ?? null;
  const { averageCompletionRate, averageDurationSeconds } =
    computeCompletionMetrics(questions, responses);

  return (
    <section aria-label="Response overview" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-secondary">Total responses</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-primary tabular-nums">
            {formatResponseCount(totalResponses)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-secondary">Completion rate</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-primary tabular-nums">
            {averageCompletionRate !== null
              ? `${averageCompletionRate}%`
              : "—"}
          </p>
          <p className="mt-1 text-[11px] text-secondary">
            Avg. questions answered per submission
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-secondary">
            Avg. completion time
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-primary tabular-nums">
            {formatDurationSeconds(averageDurationSeconds)}
          </p>
          <p className="mt-1 text-[11px] text-secondary">
            Recorded from timed submissions
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs font-medium text-secondary">Latest response</p>
          <p className="mt-2 text-sm font-semibold text-primary">
            {latestResponse
              ? formatResponseTimestamp(latestResponse)
              : "No responses yet"}
          </p>
        </div>
      </div>

      {questions.length > 0 && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Response count by question
          </h2>
          <div className="mt-3 divide-y divide-border">
            {questions.map((question, idx) => {
              const answeredCount = getQuestionAnswerValues(
                responses,
                question.id
              ).length;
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
                    {answeredCount} / {totalResponses}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
