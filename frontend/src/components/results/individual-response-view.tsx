"use client";

import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { QUESTION_TYPE_META } from "@/components/builder/question-type-meta";
import { Button } from "@/components/ui/button";
import {
  formatAnswerValue,
  formatDurationSeconds,
  formatResponseTimestamp,
  getAnswerForQuestion,
  isNonEmptyAnswer,
} from "@/lib/results-analytics";
import type { FormResponse, Question } from "@/types/form";

export interface IndividualResponseViewProps {
  response: FormResponse;
  questions: Question[];
  currentIndex: number;
  totalResponses: number;
  onBack: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function IndividualResponseView({
  response,
  questions,
  currentIndex,
  totalResponses,
  onBack,
  onPrevious,
  onNext,
}: IndividualResponseViewProps) {
  // Use the exact question definitions from the published version this response
  // was submitted against, falling back to current form questions if unversioned.
  const displayQuestions =
    response.versionQuestions && response.versionQuestions.length > 0
      ? response.versionQuestions
      : questions;

  return (
    <section aria-label="Response details" className="space-y-5">
      {/* Top navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to responses</span>
          </Button>
          <div className="hidden sm:block">
            <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-primary">
              #{response.id.slice(0, 8)}
            </code>
            {response.versionNumber !== null &&
              response.versionNumber !== undefined && (
                <span className="ml-2 rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-secondary">
                  v{response.versionNumber}
                </span>
              )}
            <span className="ml-2.5 text-xs text-secondary">
              {formatResponseTimestamp(response.submittedAt)}
            </span>
            {response.durationSeconds !== null &&
              response.durationSeconds !== undefined && (
                <span className="ml-2.5 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-secondary tabular-nums">
                  {formatDurationSeconds(response.durationSeconds)}
                </span>
              )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-secondary tabular-nums mr-1">
            {currentIndex + 1} of {totalResponses}
          </span>
          <Button
            variant="secondary"
            size="icon"
            onClick={onPrevious}
            disabled={currentIndex <= 0}
            aria-label="Previous response"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={onNext}
            disabled={currentIndex >= totalResponses - 1}
            aria-label="Next response"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Mobile timestamp */}
      <div className="flex items-center gap-2 sm:hidden">
        <code className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-xs text-primary">
          #{response.id.slice(0, 8)}
        </code>
        <span className="text-xs text-secondary">
          {formatResponseTimestamp(response.submittedAt)}
        </span>
      </div>

      {/* All questions in original order */}
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
        {displayQuestions.map((question, idx) => {
          const meta = QUESTION_TYPE_META[question.type];
          const answer = getAnswerForQuestion(response, question.id);
          const hasAnswer = answer && isNonEmptyAnswer(answer.value);
          const formatted = hasAnswer
            ? formatAnswerValue(question, answer.value)
            : "";

          return (
            <div key={question.id} className="px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-secondary">
                  <span className="mr-1.5 font-semibold text-primary tabular-nums">
                    {idx + 1}.
                  </span>
                  {question.title || "Untitled question"}
                </p>
                <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-secondary">
                  {meta.label}
                </span>
              </div>

              <div className="mt-2">
                {hasAnswer ? (
                  <p className="break-words text-sm font-medium text-primary">
                    {formatted}
                  </p>
                ) : (
                  <p className="text-[13px] italic text-secondary">
                    {question.required
                      ? "No answer provided"
                      : "Skipped (optional)"}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
