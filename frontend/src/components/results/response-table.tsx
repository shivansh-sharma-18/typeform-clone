"use client";

import { useMemo } from "react";
import { ArrowUpDown, Download, Inbox, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatAnswerValue,
  formatDurationSeconds,
  formatResponseTimestamp,
  getAnswerForQuestion,
  getResponseCompletionStatus,
  isNonEmptyAnswer,
} from "@/lib/results-analytics";
import { cn } from "@/lib/utils";
import type { FormResponse, LogicRule, Question } from "@/types/form";

export type ResponseSortOrder = "newest" | "oldest";
export type ResponseStatusFilter = "all" | "Complete" | "Partial";

export interface ResponseTableProps {
  questions: Question[];
  logic?: LogicRule[];
  responses: FormResponse[];
  searchQuery: string;
  statusFilter: ResponseStatusFilter;
  sortOrder: ResponseSortOrder;
  highlightedQuestionId: string | null;
  hasActiveFilters: boolean;
  isExporting: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (status: ResponseStatusFilter) => void;
  onToggleSort: () => void;
  onClearHighlightedQuestion: () => void;
  onClearFilters: () => void;
  onExportCsv: (filteredOnly: boolean) => void;
  onSelectResponse: (responseId: string) => void;
}

export function ResponseTable({
  questions,
  logic = [],
  responses,
  searchQuery,
  statusFilter,
  sortOrder,
  highlightedQuestionId,
  hasActiveFilters,
  isExporting,
  onSearchChange,
  onStatusFilterChange,
  onToggleSort,
  onClearHighlightedQuestion,
  onClearFilters,
  onExportCsv,
  onSelectResponse,
}: ResponseTableProps) {
  // Include current questions plus any historical-only questions from older
  // published versions so historical answers remain visible in the table.
  const allColumns = useMemo(() => {
    const map = new Map<string, Question>();
    for (const q of questions) {
      map.set(q.id, q);
    }
    for (const resp of responses) {
      for (const hq of resp.versionQuestions ?? []) {
        if (!map.has(hq.id)) {
          map.set(hq.id, hq);
        }
      }
    }
    return Array.from(map.values());
  }, [questions, responses]);

  const highlightedQuestion = highlightedQuestionId
    ? allColumns.find((q) => q.id === highlightedQuestionId)
    : null;

  return (
    <section aria-label="Responses table" className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ID or answers..."
              aria-label="Search responses"
              className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-[13px] text-primary placeholder:text-secondary/70 transition-colors focus:border-primary focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as ResponseStatusFilter)
            }
            aria-label="Filter by completion status"
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="Complete">Complete</option>
            <option value="Partial">Partial</option>
          </select>

          <Button variant="secondary" size="sm" onClick={onToggleSort}>
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>
              {sortOrder === "newest" ? "Newest first" : "Oldest first"}
            </span>
          </Button>

          {highlightedQuestion && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-hover px-2.5 py-1 text-xs font-medium text-primary">
              <span className="max-w-[160px] truncate">
                Focused: {highlightedQuestion.title || "Untitled"}
              </span>
              <button
                type="button"
                onClick={onClearHighlightedQuestion}
                aria-label="Clear highlighted question"
                className="rounded-full p-0.5 hover:bg-surface cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-secondary tabular-nums mr-1">
            {responses.length}{" "}
            {responses.length === 1 ? "response" : "responses"}
          </span>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onExportCsv(hasActiveFilters)}
            disabled={isExporting}
          >
            <Download className="h-3.5 w-3.5" />
            <span>
              {hasActiveFilters ? "Export filtered CSV" : "Export CSV"}
            </span>
          </Button>
        </div>
      </div>

      {/* Spreadsheet-style table */}
      {responses.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 border-b border-border bg-background/95 text-xs font-semibold text-secondary backdrop-blur-xs">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Response</th>
                <th className="whitespace-nowrap px-4 py-3">Submitted at</th>
                <th className="whitespace-nowrap px-4 py-3">Duration</th>
                <th className="whitespace-nowrap px-4 py-3">Status</th>
                {allColumns.map((q, idx) => {
                  const isHighlighted = q.id === highlightedQuestionId;
                  return (
                    <th
                      key={q.id}
                      className={cn(
                        "min-w-[180px] max-w-[260px] truncate px-4 py-3",
                        isHighlighted && "bg-hover text-primary"
                      )}
                      title={q.title || "Untitled question"}
                    >
                      <span className="mr-1 text-secondary/80 tabular-nums">
                        {idx + 1}.
                      </span>
                      {q.title || "Untitled question"}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {responses.map((response) => {
                const rowQuestions =
                  response.versionQuestions &&
                  response.versionQuestions.length > 0
                    ? response.versionQuestions
                    : questions;
                const status = getResponseCompletionStatus(
                  response,
                  rowQuestions,
                  logic
                );

                return (
                  <tr
                    key={response.id}
                    onClick={() => onSelectResponse(response.id)}
                    className="transition-colors hover:bg-hover/50 cursor-pointer"
                  >
                    <td className="whitespace-nowrap px-4 py-3">
                      <code className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs text-primary">
                        #{response.id.slice(0, 8)}
                      </code>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-primary">
                      {formatResponseTimestamp(response.submittedAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-secondary tabular-nums">
                      {formatDurationSeconds(response.durationSeconds)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge
                        variant={status === "Complete" ? "published" : "draft"}
                      >
                        {status}
                      </Badge>
                    </td>
                    {allColumns.map((colQuestion) => {
                      const versionQuestion =
                        rowQuestions.find((vq) => vq.id === colQuestion.id) ??
                        colQuestion;
                      const ans = getAnswerForQuestion(
                        response,
                        colQuestion.id
                      );
                      const hasVal = ans && isNonEmptyAnswer(ans.value);
                      const display = hasVal
                        ? formatAnswerValue(versionQuestion, ans.value)
                        : "—";
                      const isHighlighted =
                        colQuestion.id === highlightedQuestionId;

                      return (
                        <td
                          key={`${response.id}-${colQuestion.id}`}
                          className={cn(
                            "max-w-[260px] truncate px-4 py-3 text-primary",
                            isHighlighted && "bg-hover/60"
                          )}
                          title={hasVal ? display : "Unanswered or hidden"}
                        >
                          {hasVal ? (
                            display
                          ) : (
                            <span className="text-secondary/60">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 py-16 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-secondary">
            <Inbox className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-sm font-medium text-primary">
            {hasActiveFilters ? "No matching responses" : "No responses yet"}
          </h2>
          <p className="mt-1 max-w-sm text-[13px] text-secondary">
            {hasActiveFilters
              ? "Try clearing your search or adjusting the date/status filters."
              : "Share your form link to start collecting submissions."}
          </p>
        </div>
      )}
    </section>
  );
}
