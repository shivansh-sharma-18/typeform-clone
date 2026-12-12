"use client";

import { cn } from "@/lib/utils";

export type ResultsTab = "performance" | "summary" | "responses";

export interface ResultsTabsProps {
  activeTab: ResultsTab;
  responseCount: number;
  onChange: (tab: ResultsTab) => void;
}

export function ResultsTabs({
  activeTab,
  responseCount,
  onChange,
}: ResultsTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Results sections"
      className="inline-flex w-full sm:w-fit items-center rounded-lg border border-border bg-surface p-0.5 overflow-x-auto"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "performance"}
        onClick={() => onChange("performance")}
        className={cn(
          "whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
          activeTab === "performance"
            ? "bg-hover text-primary"
            : "text-secondary hover:text-primary"
        )}
      >
        Form performance
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "summary"}
        onClick={() => onChange("summary")}
        className={cn(
          "whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
          activeTab === "summary"
            ? "bg-hover text-primary"
            : "text-secondary hover:text-primary"
        )}
      >
        Response summary
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "responses"}
        onClick={() => onChange("responses")}
        className={cn(
          "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer",
          activeTab === "responses"
            ? "bg-hover text-primary"
            : "text-secondary hover:text-primary"
        )}
      >
        <span>Responses</span>
        <span className="rounded-full bg-background px-1.5 py-0.5 text-[11px] font-medium text-secondary tabular-nums border border-border">
          {responseCount}
        </span>
      </button>
    </div>
  );
}
