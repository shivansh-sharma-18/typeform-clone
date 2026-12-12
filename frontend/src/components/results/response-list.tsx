"use client";

import { ArrowUpDown, Eye, Inbox, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  countAnsweredQuestions,
  formatResponseTimestamp,
} from "@/lib/results-analytics";
import type { FormResponse, Question } from "@/types/form";

export type ResponseSortOrder = "newest" | "oldest";

export interface ResponseListProps {
  questions: Question[];
  responses: FormResponse[];
  searchQuery: string;
  sortOrder: ResponseSortOrder;
  onSearchChange: (value: string) => void;
  onToggleSort: () => void;
  onSelectResponse: (responseId: string) => void;
}

export function ResponseList({
  questions,
  responses,
  searchQuery,
  sortOrder,
  onSearchChange,
  onToggleSort,
  onSelectResponse,
}: ResponseListProps) {
  return (
    <section aria-label="Individual responses" className="space-y-4">
      {/* Search & Sort bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by ID or answer..."
            aria-label="Search responses"
            className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-[13px] text-primary placeholder:text-secondary/70 transition-colors focus:border-primary focus:outline-none"
          />
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={onToggleSort}
          className="w-full sm:w-fit"
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
          <span>{sortOrder === "newest" ? "Newest first" : "Oldest first"}</span>
        </Button>
      </div>

      {/* Response rows */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        {responses.length > 0 ? (
          <div className="divide-y divide-border">
            {responses.map((response) => {
              const answered = countAnsweredQuestions(response, questions);
              return (
                <div
                  key={response.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-hover/50 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2.5">
                      <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs font-medium text-primary">
                        #{response.id.slice(0, 8)}
                      </code>
                      <span className="text-[13px] text-primary">
                        {formatResponseTimestamp(response.submittedAt)}
                      </span>
                    </div>
                    <p className="text-xs text-secondary tabular-nums">
                      {answered} of {questions.length}{" "}
                      {questions.length === 1 ? "question" : "questions"}{" "}
                      answered
                    </p>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onSelectResponse(response.id)}
                    className="w-full sm:w-fit shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View response</span>
                  </Button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-secondary">
              <Inbox className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-sm font-medium text-primary">
              {searchQuery ? "No matching responses" : "No responses yet"}
            </h2>
            <p className="mt-1 max-w-sm text-[13px] text-secondary">
              {searchQuery
                ? "Try adjusting your search term."
                : "Share your form link to start collecting submissions."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
