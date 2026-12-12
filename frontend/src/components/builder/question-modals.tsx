"use client";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { Question, QuestionType } from "@/types/form";
import { QUESTION_TYPES } from "./question-type-meta";

export interface AddQuestionModalProps {
  open: boolean;
  onClose: () => void;
  onSelectType: (type: QuestionType) => void;
}

export function AddQuestionModal({
  open,
  onClose,
  onSelectType,
}: AddQuestionModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a question"
      description="Choose a question type to append to your form."
      className="max-w-lg"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {QUESTION_TYPES.map((meta) => {
          const Icon = meta.icon;
          return (
            <button
              key={meta.type}
              type="button"
              onClick={() => onSelectType(meta.type)}
              className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3 text-left transition-colors hover:border-primary/40 hover:bg-hover/60 cursor-pointer"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-primary">
                  {meta.label}
                </p>
                <p className="mt-0.5 text-xs text-secondary">
                  {meta.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

export interface DeleteQuestionModalProps {
  question: Question | null;
  questionNumber: number | null;
  onClose: () => void;
  onConfirm: (questionId: string) => void;
}

export function DeleteQuestionModal({
  question,
  questionNumber,
  onClose,
  onConfirm,
}: DeleteQuestionModalProps) {
  return (
    <Modal
      open={Boolean(question)}
      onClose={onClose}
      title="Delete question"
      description={
        question
          ? `Are you sure you want to remove Question ${questionNumber ?? ""}: "${question.title || "Untitled question"}"?`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (question) onConfirm(question.id);
            }}
          >
            Delete question
          </Button>
        </>
      }
    >
      <p className="text-[13px] text-secondary">
        Remaining questions will automatically be renumbered.
      </p>
    </Modal>
  );
}
