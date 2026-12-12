"use client";

import type { DistributionBucket } from "@/lib/results-analytics";

export interface AnswerDistributionChartProps {
  buckets: DistributionBucket[];
  emptyMessage?: string;
}

export function AnswerDistributionChart({
  buckets,
  emptyMessage = "No options configured.",
}: AnswerDistributionChartProps) {
  if (buckets.length === 0) {
    return <p className="text-xs text-secondary">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-3" role="list" aria-label="Answer distribution">
      {buckets.map((bucket) => (
        <div key={bucket.key} role="listitem" className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-4 text-[13px]">
            <span className="truncate font-medium text-primary">
              {bucket.label}
            </span>
            <span className="shrink-0 text-xs text-secondary tabular-nums">
              {bucket.count} ({bucket.percentage}%)
            </span>
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-full bg-background border border-border/70"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${bucket.percentage}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
