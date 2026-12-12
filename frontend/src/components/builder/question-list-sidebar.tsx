"use client";

import { useState, type DragEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  GripVertical,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  type DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { getPageLayoutMode, resolveFormPages } from "@/lib/page-layout";
import { cn } from "@/lib/utils";
import type {
  BuilderSelectedPage,
  PageLayoutConfig,
  PageLayoutMode,
  Question,
} from "@/types/form";
import { QUESTION_TYPE_META } from "./question-type-meta";

export interface QuestionListSidebarProps {
  questions: Question[];
  pageLayout?: PageLayoutConfig;
  selectedPage: BuilderSelectedPage | null;
  welcomeEnabled: boolean;
  welcomeTitle?: string | null;
  thankYouEnabled: boolean;
  thankYouTitle?: string | null;
  onSelectPage: (page: BuilderSelectedPage) => void;
  onToggleWelcome: (enabled: boolean) => void;
  onToggleThankYou: (enabled: boolean) => void;
  onChangeLayoutMode: (mode: PageLayoutMode) => void;
  onAddCustomPage: () => void;
  onRenameCustomPage: (pageId: string, title: string) => void;
  onDeleteCustomPage: (pageId: string) => void;
  onReorderCustomPages: (fromIndex: number, toIndex: number) => void;
  onMoveQuestionToPage: (
    questionId: string,
    targetPageId: string,
    targetIndex?: number
  ) => void;
  onOpenAddModal: () => void;
  onDuplicateQuestion: (questionId: string) => void;
  onRequestDeleteQuestion: (question: Question) => void;
  onReorderQuestions: (fromIndex: number, toIndex: number) => void;
  className?: string;
}

export function QuestionListSidebar({
  questions,
  pageLayout,
  selectedPage,
  welcomeEnabled,
  welcomeTitle,
  thankYouEnabled,
  thankYouTitle,
  onSelectPage,
  onToggleWelcome,
  onToggleThankYou,
  onChangeLayoutMode,
  onAddCustomPage,
  onRenameCustomPage,
  onDeleteCustomPage,
  onReorderCustomPages,
  onMoveQuestionToPage,
  onOpenAddModal,
  onDuplicateQuestion,
  onRequestDeleteQuestion,
  onReorderQuestions,
  className,
}: QuestionListSidebarProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dragOverPageId, setDragOverPageId] = useState<string | null>(null);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  const layoutMode = getPageLayoutMode(pageLayout);
  const customPages =
    layoutMode === "custom"
      ? resolveFormPages(questions, pageLayout, { includeEmptyCustom: true })
      : [];

  function handleDragStart(
    event: DragEvent<HTMLLIElement>,
    questionId: string
  ) {
    setDraggedId(questionId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", questionId);
  }

  function handleDragOver(
    event: DragEvent<HTMLLIElement>,
    questionId: string
  ) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverId !== questionId) {
      setDragOverId(questionId);
    }
  }

  function handleDropOnQuestion(
    event: DragEvent<HTMLLIElement>,
    targetQuestionId: string,
    targetPageId?: string,
    targetIndexInPage?: number
  ) {
    event.preventDefault();
    event.stopPropagation();
    const sourceId = draggedId ?? event.dataTransfer.getData("text/plain");
    setDraggedId(null);
    setDragOverId(null);
    setDragOverPageId(null);

    if (!sourceId || sourceId === targetQuestionId) return;

    if (layoutMode === "custom" && targetPageId) {
      onMoveQuestionToPage(sourceId, targetPageId, targetIndexInPage);
      return;
    }

    const fromIndex = questions.findIndex((q) => q.id === sourceId);
    const toIndex = questions.findIndex((q) => q.id === targetQuestionId);
    if (fromIndex === -1 || toIndex === -1) return;

    onReorderQuestions(fromIndex, toIndex);
  }

  function handleDropOnPage(
    event: DragEvent<HTMLDivElement>,
    targetPageId: string
  ) {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData("text/plain");
    setDraggedId(null);
    setDragOverId(null);
    setDragOverPageId(null);
    if (!sourceId) return;
    onMoveQuestionToPage(sourceId, targetPageId);
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
    setDragOverPageId(null);
  }

  function renderQuestionRow(
    question: Question,
    globalIndex: number,
    options?: {
      pageId?: string;
      indexInPage?: number;
      pageCount?: number;
    }
  ) {
    const isSelected =
      selectedPage?.kind === "question" &&
      selectedPage.questionId === question.id;
    const isDragging = question.id === draggedId;
    const isDragOver = question.id === dragOverId && draggedId !== question.id;
    const meta = QUESTION_TYPE_META[question.type];
    const Icon = meta.icon;

    const moveTargets =
      layoutMode === "custom" && options?.pageId
        ? customPages.filter((p) => p.id !== options.pageId)
        : [];

    const menuItems: DropdownMenuItem[] = [
      {
        id: "move-up",
        label: "Move up",
        icon: <ArrowUp className="h-3.5 w-3.5" />,
        disabled: globalIndex === 0,
        onClick: () => onReorderQuestions(globalIndex, globalIndex - 1),
      },
      {
        id: "move-down",
        label: "Move down",
        icon: <ArrowDown className="h-3.5 w-3.5" />,
        disabled: globalIndex === questions.length - 1,
        onClick: () => onReorderQuestions(globalIndex, globalIndex + 1),
      },
      ...moveTargets.map((targetPage) => ({
        id: `move-page-${targetPage.id}`,
        label: `Move to ${targetPage.title}`,
        icon: <Layers className="h-3.5 w-3.5" />,
        onClick: () => onMoveQuestionToPage(question.id, targetPage.id),
      })),
      {
        id: "duplicate",
        label: "Duplicate",
        icon: <Copy className="h-3.5 w-3.5" />,
        dividerBefore: true,
        onClick: () => onDuplicateQuestion(question.id),
      },
      {
        id: "delete",
        label: "Delete",
        icon: <Trash2 className="h-3.5 w-3.5" />,
        variant: "danger",
        dividerBefore: true,
        onClick: () => onRequestDeleteQuestion(question),
      },
    ];

    return (
      <li
        key={question.id}
        draggable
        onDragStart={(e) => handleDragStart(e, question.id)}
        onDragOver={(e) => handleDragOver(e, question.id)}
        onDrop={(e) =>
          handleDropOnQuestion(
            e,
            question.id,
            options?.pageId,
            options?.indexInPage
          )
        }
        onDragEnd={handleDragEnd}
        className={cn(
          "group flex items-center gap-0.5 rounded-lg pl-1 pr-1 transition-colors",
          isSelected
            ? "bg-hover text-primary ring-1 ring-border"
            : "text-secondary hover:bg-hover/60 hover:text-primary",
          isDragging && "opacity-50",
          isDragOver && "ring-2 ring-primary/40 bg-hover/80"
        )}
      >
        <span
          className="flex h-6 w-4 shrink-0 items-center justify-center text-secondary/50 opacity-0 transition-opacity group-hover:opacity-100 cursor-grab active:cursor-grabbing"
          aria-hidden="true"
          title="Drag to reorder or move between pages"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </span>

        <button
          type="button"
          role="option"
          aria-selected={isSelected}
          onClick={() =>
            onSelectPage({ kind: "question", questionId: question.id })
          }
          className="flex min-w-0 flex-1 items-start gap-2 px-1.5 py-2 text-left cursor-pointer"
        >
          <span
            className={cn(
              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold tabular-nums",
              isSelected
                ? "bg-primary text-action-fg"
                : "bg-background text-secondary border border-border"
            )}
          >
            {globalIndex + 1}
          </span>

          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "truncate text-[13px] leading-snug",
                isSelected ? "font-medium text-primary" : "font-normal"
              )}
            >
              {question.title || "Untitled question"}
            </p>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-secondary">
              <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{meta.label}</span>
            </div>
          </div>
        </button>

        <DropdownMenu
          align="right"
          ariaLabel={`Actions for question ${globalIndex + 1}`}
          items={menuItems}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`More actions for question ${globalIndex + 1}`}
              className="h-8 w-8 lg:h-7 lg:w-7 opacity-100 lg:opacity-60 transition-opacity lg:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          }
        />
      </li>
    );
  }

  return (
    <aside
      aria-label="Form content"
      className={cn(
        "flex flex-col border-b border-border bg-surface lg:w-72 xl:w-76 lg:shrink-0 lg:border-b-0 lg:border-r",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Content
          </h2>
          <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-secondary tabular-nums border border-border">
            {questions.length}
          </span>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={onOpenAddModal}
          className="h-7 px-2.5 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </Button>
      </div>

      {/* Page Layout Mode Selector */}
      <div className="border-b border-border px-3 py-2.5 space-y-1.5 bg-background/40">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="page-layout-mode"
            className="text-[11px] font-semibold uppercase tracking-wider text-secondary"
          >
            Page layout
          </label>
          {layoutMode === "custom" && (
            <button
              type="button"
              onClick={onAddCustomPage}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Add page</span>
            </button>
          )}
        </div>
        <select
          id="page-layout-mode"
          value={layoutMode}
          onChange={(e) =>
            onChangeLayoutMode(e.target.value as PageLayoutMode)
          }
          className="h-8 w-full rounded-md border border-border bg-surface px-2 text-xs font-medium text-primary focus:border-primary focus:outline-none"
        >
          <option value="one_per_page">One question per page</option>
          <option value="all_in_one">All questions on one page</option>
          <option value="custom">Custom page grouping</option>
        </select>
      </div>

      <div className="max-h-72 flex-1 space-y-2.5 overflow-y-auto p-2.5 lg:max-h-none">
        {/* Welcome screen special page (always first) */}
        <SpecialPageRow
          label="Welcome screen"
          subtitle={welcomeTitle?.trim() || "Start page"}
          enabled={welcomeEnabled}
          isSelected={selectedPage?.kind === "welcome"}
          icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          onSelect={() => onSelectPage({ kind: "welcome" })}
          onToggle={() => onToggleWelcome(!welcomeEnabled)}
          toggleLabel="Enable welcome screen"
        />

        {layoutMode === "custom" ? (
          <div className="space-y-2.5">
            {customPages.map((page, pageIdx) => {
              const isPageSelected =
                selectedPage?.kind === "page" &&
                selectedPage.pageId === page.id;
              const isEditingThis = editingPageId === page.id;
              const isDropTarget = dragOverPageId === page.id;

              return (
                <div
                  key={page.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverPageId !== page.id) {
                      setDragOverPageId(page.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverPageId === page.id) {
                      setDragOverPageId(null);
                    }
                  }}
                  onDrop={(e) => handleDropOnPage(e, page.id)}
                  className={cn(
                    "rounded-xl border bg-background/40 p-1.5 transition-colors",
                    isPageSelected
                      ? "border-primary/50 bg-hover/40"
                      : "border-border/80",
                    isDropTarget && "ring-2 ring-primary/40"
                  )}
                >
                  {/* Custom Page Header */}
                  <div className="flex items-center justify-between gap-1 px-1.5 py-1">
                    {isEditingThis ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              onRenameCustomPage(
                                page.id,
                                editingTitle.trim() || `Page ${pageIdx + 1}`
                              );
                              setEditingPageId(null);
                            } else if (e.key === "Escape") {
                              setEditingPageId(null);
                            }
                          }}
                          autoFocus
                          aria-label="Page title"
                          className="h-6 min-w-0 flex-1 rounded border border-primary bg-surface px-1.5 text-xs font-medium text-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onRenameCustomPage(
                              page.id,
                              editingTitle.trim() || `Page ${pageIdx + 1}`
                            );
                            setEditingPageId(null);
                          }}
                          aria-label="Save page title"
                          className="flex h-6 w-6 items-center justify-center rounded text-primary hover:bg-hover cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectPage({ kind: "page", pageId: page.id })
                        }
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer"
                      >
                        <Layers
                          className="h-3 w-3 shrink-0 text-secondary"
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-semibold text-primary">
                          {page.title}
                        </span>
                        <span className="shrink-0 rounded-full border border-border bg-surface px-1.5 py-0 text-[10px] font-medium text-secondary tabular-nums">
                          {page.questions.length}
                        </span>
                      </button>
                    )}

                    {!isEditingThis && (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPageId(page.id);
                            setEditingTitle(page.title);
                          }}
                          aria-label={`Rename ${page.title}`}
                          className="flex h-6 w-6 items-center justify-center rounded text-secondary hover:bg-hover hover:text-primary cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={pageIdx === 0}
                          onClick={() =>
                            onReorderCustomPages(pageIdx, pageIdx - 1)
                          }
                          aria-label={`Move ${page.title} up`}
                          className="flex h-6 w-6 items-center justify-center rounded text-secondary hover:bg-hover hover:text-primary disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={pageIdx === customPages.length - 1}
                          onClick={() =>
                            onReorderCustomPages(pageIdx, pageIdx + 1)
                          }
                          aria-label={`Move ${page.title} down`}
                          className="flex h-6 w-6 items-center justify-center rounded text-secondary hover:bg-hover hover:text-primary disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        {customPages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomPage(page.id)}
                            aria-label={`Delete ${page.title}`}
                            className="flex h-6 w-6 items-center justify-center rounded text-secondary hover:bg-error-subtle hover:text-error cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Questions inside this page */}
                  {page.questions.length > 0 ? (
                    <ul
                      className="mt-1 space-y-1"
                      role="listbox"
                      aria-label={page.title}
                    >
                      {page.questions.map((q, idxInPage) =>
                        renderQuestionRow(q, page.questionIndices[idxInPage], {
                          pageId: page.id,
                          indexInPage: idxInPage,
                          pageCount: customPages.length,
                        })
                      )}
                    </ul>
                  ) : (
                    <p className="px-2 py-2 text-center text-[11px] text-secondary">
                      Drag a question here
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : questions.length > 0 ? (
          <div className="space-y-1.5">
            {layoutMode === "all_in_one" && (
              <div className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-2.5 py-1.5 text-[11px] text-secondary">
                <span>All questions on 1 page</span>
                <span className="tabular-nums font-medium">
                  {questions.length}
                </span>
              </div>
            )}
            <ul className="space-y-1" role="listbox" aria-label="Questions">
              {questions.map((question, index) =>
                renderQuestionRow(question, index)
              )}
            </ul>
          </div>
        ) : (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-secondary">
              No questions in this form yet.
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={onOpenAddModal}
              className="mt-3 h-7 px-2.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add first question</span>
            </Button>
          </div>
        )}

        {/* Thank You screen special page (always last) */}
        <SpecialPageRow
          label="Thank You screen"
          subtitle={thankYouTitle?.trim() || "Completion page"}
          enabled={thankYouEnabled}
          isSelected={selectedPage?.kind === "thank_you"}
          icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
          onSelect={() => onSelectPage({ kind: "thank_you" })}
          onToggle={() => onToggleThankYou(!thankYouEnabled)}
          toggleLabel="Enable thank-you screen"
        />
      </div>
    </aside>
  );
}

function SpecialPageRow({
  label,
  subtitle,
  enabled,
  isSelected,
  icon,
  onSelect,
  onToggle,
  toggleLabel,
}: {
  label: string;
  subtitle: string;
  enabled: boolean;
  isSelected: boolean;
  icon: React.ReactNode;
  onSelect: () => void;
  onToggle: () => void;
  toggleLabel: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors",
        isSelected
          ? "border-primary/40 bg-hover text-primary"
          : "border-border/70 bg-background/40 text-secondary hover:bg-hover/60 hover:text-primary",
        !enabled && "opacity-65"
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
      >
        <span
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
            isSelected
              ? "border-primary bg-primary text-action-fg"
              : "border-border bg-surface text-secondary"
          )}
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-primary">{label}</p>
          <p className="truncate text-[11px] text-secondary">
            {enabled ? subtitle : "Disabled"}
          </p>
        </div>
      </button>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={toggleLabel}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={cn(
          "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors cursor-pointer",
          enabled ? "bg-primary" : "bg-border"
        )}
      >
        <span
          className={cn(
            "inline-block h-3 w-3 rounded-full bg-surface transition-transform",
            enabled ? "translate-x-3.5" : "translate-x-0.5"
          )}
        />
      </button>
    </div>
  );
}
