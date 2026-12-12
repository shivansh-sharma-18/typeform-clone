"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Eye,
  Loader2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FormStatus } from "@/types/form";

export type SaveStatus = "saved" | "saving" | "error";

export interface BuilderHeaderProps {
  formId: string;
  title: string;
  onTitleChange: (nextTitle: string) => void;
  status: FormStatus;
  saveStatus: SaveStatus;
  isPublishing: boolean;
  onPreview: () => void;
  onPublish: () => void;
}

export function BuilderHeader({
  formId,
  title,
  onTitleChange,
  status,
  saveStatus,
  isPublishing,
  onPreview,
  onPublish,
}: BuilderHeaderProps) {
  return (
    <header className="shrink-0 border-b border-border bg-surface">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-5">
        {/* Left: Back to workspace + Editable form title */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-secondary transition-colors hover:bg-hover hover:text-primary"
            aria-label="Back to workspace"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Workspace</span>
          </Link>

          <span className="text-border select-none" aria-hidden="true">
            /
          </span>

          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Untitled form"
            aria-label="Form title"
            className="min-w-0 flex-1 max-w-sm rounded-md border border-transparent bg-transparent px-2 py-1 text-[14px] font-semibold tracking-tight text-primary transition-colors hover:border-border focus:border-primary focus:bg-surface focus:outline-none"
          />

          <Badge
            variant={status === "published" ? "published" : "draft"}
            className="hidden md:inline-flex shrink-0"
          >
            {status === "published" ? "Published" : "Draft"}
          </Badge>
        </div>

        {/* Right: Save indicator + Preview + Publish */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center gap-1.5 text-xs text-secondary lg:flex mr-1">
            {saveStatus === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-secondary" />
                <span>Saving...</span>
              </>
            ) : saveStatus === "error" ? (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-error" />
                <span className="text-error">Save failed</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                <span>Saved</span>
              </>
            )}
          </div>

          <Link
            href={`/forms/${formId}/results`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-[13px] font-medium text-primary transition-colors hover:bg-hover"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Results</span>
          </Link>

          <Button variant="secondary" size="sm" onClick={onPreview}>
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onPublish}
            disabled={isPublishing}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>
              {isPublishing
                ? "Publishing..."
                : status === "published"
                  ? "Published"
                  : "Publish"}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
}
