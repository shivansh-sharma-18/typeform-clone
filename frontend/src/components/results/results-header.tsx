"use client";

import Link from "next/link";
import { ArrowLeft, Pencil, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatResponseCount } from "@/lib/utils";
import type { FormSummary } from "@/types/form";

export interface ResultsHeaderProps {
  form: FormSummary;
  totalResponses: number;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function ResultsHeader({
  form,
  totalResponses,
  isRefreshing,
  onRefresh,
}: ResultsHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface">
      <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Back link + Form title + Status */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-secondary transition-colors hover:bg-hover hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Workspace</span>
          </Link>

          <span className="text-border select-none" aria-hidden="true">
            /
          </span>

          <h1 className="truncate text-[15px] font-semibold tracking-tight text-primary">
            {form.title || "Untitled form"}
          </h1>

          <Badge
            variant={form.status === "published" ? "published" : "draft"}
            className="hidden sm:inline-flex shrink-0"
          >
            {form.status === "published" ? "Published" : "Draft"}
          </Badge>
        </div>

        {/* Right: Total responses + Edit link + Refresh */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-primary tabular-nums">
            {formatResponseCount(totalResponses)}{" "}
            {totalResponses === 1 ? "response" : "responses"}
          </span>

          <Link
            href={`/forms/${form.id}/edit`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-[13px] font-medium text-primary transition-colors hover:bg-hover"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Edit form</span>
          </Link>

          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh results"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
            />
            <span className="hidden sm:inline">
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
}
