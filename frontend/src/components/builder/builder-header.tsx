"use client";

import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Eye,
  GitBranch,
  LayoutList,
  Loader2,
  Palette,
  Redo2,
  Undo2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FormStatus } from "@/types/form";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";
export type BuilderSection = "questions" | "design" | "logic";

export interface BuilderHeaderProps {
  formId: string;
  title: string;
  onTitleChange: (nextTitle: string) => void;
  status: FormStatus;
  hasUnpublishedChanges: boolean;
  saveStatus: SaveStatus;
  isPublishing: boolean;
  activeSection: BuilderSection;
  onSectionChange: (section: BuilderSection) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNavigate: (href: string) => void;
  onPreview: () => void;
  onPublish: () => void;
  onRequestUnpublish: () => void;
}

export function BuilderHeader({
  formId,
  title,
  onTitleChange,
  status,
  hasUnpublishedChanges,
  saveStatus,
  isPublishing,
  activeSection,
  onSectionChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNavigate,
  onPreview,
  onPublish,
  onRequestUnpublish,
}: BuilderHeaderProps) {
  const statusBadgeVariant =
    status === "published" && !hasUnpublishedChanges
      ? "published"
      : status === "published" && hasUnpublishedChanges
        ? "neutral"
        : "draft";
  const statusLabel =
    status === "published"
      ? hasUnpublishedChanges
        ? "Changes pending"
        : "Published"
      : status === "unpublished"
        ? "Unpublished"
        : "Draft";
  return (
    <header className="shrink-0 border-b border-border bg-surface">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5">
        {/* Left: Back to workspace + Editable form title */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-secondary transition-colors hover:bg-hover hover:text-primary cursor-pointer"
            aria-label="Back to workspace"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Workspace</span>
          </button>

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
            variant={statusBadgeVariant}
            className="hidden md:inline-flex shrink-0"
          >
            {statusLabel}
          </Badge>
        </div>

        {/* Center: Questions / Design / Logic tabs (desktop) */}
        <div
          role="tablist"
          aria-label="Builder sections"
          className="hidden md:inline-flex items-center rounded-lg border border-border bg-background p-0.5"
        >
          {(
            [
              { id: "questions", label: "Questions", icon: LayoutList },
              { id: "design", label: "Design", icon: Palette },
              { id: "logic", label: "Logic", icon: GitBranch },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSectionChange(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  isActive
                    ? "bg-surface text-primary shadow-xs"
                    : "text-secondary hover:text-primary"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Undo/Redo + Save indicator + Results + Preview + Publish */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-0.5 rounded-md border border-border bg-background p-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              title="Undo (Cmd/Ctrl+Z)"
              className="h-7 w-7"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              title="Redo (Cmd/Ctrl+Shift+Z)"
              className="h-7 w-7"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="hidden items-center gap-1.5 text-xs text-secondary lg:flex mx-1">
            {saveStatus === "saving" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-secondary" />
                <span>Saving...</span>
              </>
            ) : saveStatus === "unsaved" ? (
              <span className="text-secondary">Unsaved changes</span>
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

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate(`/forms/${formId}/results`)}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Results</span>
          </Button>

          <Button variant="secondary" size="sm" onClick={onPreview}>
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Button>

          {status === "published" && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRequestUnpublish}
              disabled={isPublishing}
            >
              Unpublish
            </Button>
          )}

          {(status !== "published" || hasUnpublishedChanges) && (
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
                    ? "Publish changes"
                    : "Publish"}
              </span>
            </Button>
          )}
        </div>
      </div>
      {/* Mobile section switcher */}
      <div className="flex items-center justify-center gap-1 border-t border-border bg-background/60 px-3 py-1.5 md:hidden">
        {(
          [
            { id: "questions", label: "Questions" },
            { id: "design", label: "Design" },
            { id: "logic", label: "Logic" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSectionChange(tab.id)}
            className={cn(
              "flex-1 rounded-md py-1 text-xs font-medium transition-colors cursor-pointer",
              activeSection === tab.id
                ? "bg-surface text-primary shadow-xs border border-border"
                : "text-secondary hover:text-primary"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </header>
  );
}
