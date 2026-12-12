"use client";

import { useState, type DragEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  type DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Question } from "@/types/form";
import { QUESTION_TYPE_META } from "./question-type-meta";

export interface QuestionListSidebarProps {
  questions: Question[];
  selectedQuestionId: string | null;
  onSelectQuestion: (questionId: string) => void;
  onOpenAddModal: () => void;
  onDuplicateQuestion: (questionId: string) => void;
  onRequestDeleteQuestion: (question: Question) => void;
  onReorderQuestions: (fromIndex: number, toIndex: number) => void;
  className?: string;
}

export function QuestionListSidebar({
  questions,
  selectedQuestionId,
  onSelectQuestion,
  onOpenAddModal,
  onDuplicateQuestion,
  onRequestDeleteQuestion,
  onReorderQuestions,
  className,
}: QuestionListSidebarProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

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

  function handleDrop(
    event: DragEvent<HTMLLIElement>,
    targetQuestionId: string
  ) {
    event.preventDefault();
    const sourceId = draggedId ?? event.dataTransfer.getData("text/plain");
    setDraggedId(null);
    setDragOverId(null);

    if (!sourceId || sourceId === targetQuestionId) return;
    const fromIndex = questions.findIndex((q) => q.id === sourceId);
    const toIndex = questions.findIndex((q) => q.id === targetQuestionId);
    if (fromIndex === -1 || toIndex === -1) return;

    onReorderQuestions(fromIndex, toIndex);
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
  }

  return (
    <aside
      aria-label="Form content"
      className={cn(
        "flex flex-col border-b border-border bg-surface lg:w-64 xl:w-72 lg:shrink-0 lg:border-b-0 lg:border-r",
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

      <div className="max-h-72 flex-1 overflow-y-auto p-2.5 lg:max-h-none">
        {questions.length > 0 ? (
          <ul className="space-y-1" role="listbox" aria-label="Questions">
            {questions.map((question, index) => {
              const isSelected = question.id === selectedQuestionId;
              const isDragging = question.id === draggedId;
              const isDragOver =
                question.id === dragOverId && draggedId !== question.id;
              const meta = QUESTION_TYPE_META[question.type];
              const Icon = meta.icon;

              const menuItems: DropdownMenuItem[] = [
                {
                  id: "move-up",
                  label: "Move up",
                  icon: <ArrowUp className="h-3.5 w-3.5" />,
                  disabled: index === 0,
                  onClick: () => onReorderQuestions(index, index - 1),
                },
                {
                  id: "move-down",
                  label: "Move down",
                  icon: <ArrowDown className="h-3.5 w-3.5" />,
                  disabled: index === questions.length - 1,
                  onClick: () => onReorderQuestions(index, index + 1),
                },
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
                  onDrop={(e) => handleDrop(e, question.id)}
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
                    title="Drag to reorder"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>

                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => onSelectQuestion(question.id)}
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
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-[13px] leading-snug",
                          isSelected
                            ? "font-medium text-primary"
                            : "font-normal"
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
                    ariaLabel={`Actions for question ${index + 1}`}
                    items={menuItems}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`More actions for question ${index + 1}`}
                        className="h-8 w-8 lg:h-7 lg:w-7 opacity-100 lg:opacity-60 transition-opacity lg:group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </Button>
                    }
                  />
                </li>
              );
            })}
          </ul>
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
      </div>
    </aside>
  );
}
