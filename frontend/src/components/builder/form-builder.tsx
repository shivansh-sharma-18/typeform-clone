"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useForms } from "@/components/providers/forms-provider";
import type {
  FormStatus,
  FormSummary,
  Question,
  QuestionOption,
  QuestionType,
  RatingConfig,
} from "@/types/form";
import { BuilderHeader, type SaveStatus } from "./builder-header";
import { FormPreview } from "./form-preview";
import { QuestionEditor } from "./question-editor";
import { QuestionListSidebar } from "./question-list-sidebar";
import { AddQuestionModal, DeleteQuestionModal } from "./question-modals";
import { QuestionSettingsSidebar } from "./question-settings-sidebar";
import {
  QUESTION_TYPE_META,
  createQuestionFromType,
  duplicateQuestion,
} from "./question-type-meta";

export interface FormBuilderProps {
  initialForm: FormSummary;
}

export function FormBuilder({ initialForm }: FormBuilderProps) {
  const { saveForm } = useForms();
  const [title, setTitle] = useState(initialForm.title);
  const [status, setStatus] = useState<FormStatus>(initialForm.status);
  const [questions, setQuestions] = useState<Question[]>(initialForm.questions);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    initialForm.questions[0]?.id ?? null
  );

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(
    null
  );

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSequenceRef = useRef(0);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const persistChanges = useCallback(
    (nextTitle: string, nextQuestions: Question[], immediate = false) => {
      const trimmedTitle = nextTitle.trim() || "Untitled form";
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      const seq = ++saveSequenceRef.current;
      setSaveStatus("saving");

      const runSave = async () => {
        try {
          await saveForm(initialForm.id, {
            title: trimmedTitle,
            questions: nextQuestions,
          });
          if (seq === saveSequenceRef.current) {
            setSaveStatus("saved");
          }
        } catch (err) {
          if (seq === saveSequenceRef.current) {
            setSaveStatus("error");
            toast.error(
              err instanceof Error ? err.message : "Failed to save changes."
            );
          }
        }
      };

      if (immediate) {
        void runSave();
      } else {
        saveTimerRef.current = setTimeout(() => {
          void runSave();
        }, 400);
      }
    },
    [initialForm.id, saveForm]
  );

  const selectedIndex = useMemo(() => {
    if (!selectedQuestionId) return -1;
    return questions.findIndex((q) => q.id === selectedQuestionId);
  }, [questions, selectedQuestionId]);

  const selectedQuestion =
    selectedIndex >= 0 ? questions[selectedIndex] : null;

  const deleteQuestionNumber = useMemo(() => {
    if (!questionToDelete) return null;
    const idx = questions.findIndex((q) => q.id === questionToDelete.id);
    return idx >= 0 ? idx + 1 : null;
  }, [questions, questionToDelete]);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    persistChanges(nextTitle, questions, false);
  }

  function handleAddQuestion(type: QuestionType) {
    const newQuestion = createQuestionFromType(type);
    const nextQuestions = [...questions, newQuestion];
    setQuestions(nextQuestions);
    setSelectedQuestionId(newQuestion.id);
    setIsAddModalOpen(false);
    persistChanges(title, nextQuestions, true);
    toast.success(`Added ${QUESTION_TYPE_META[type].label} question`);
  }

  function handleDuplicateQuestion(questionId: string) {
    const sourceIndex = questions.findIndex((q) => q.id === questionId);
    if (sourceIndex === -1) return;

    const copy = duplicateQuestion(questions[sourceIndex]);
    const nextQuestions = [...questions];
    nextQuestions.splice(sourceIndex + 1, 0, copy);
    setQuestions(nextQuestions);
    setSelectedQuestionId(copy.id);
    persistChanges(title, nextQuestions, true);
    toast.success("Question duplicated");
  }

  function handleConfirmDelete(questionId: string) {
    const deletedIndex = questions.findIndex((q) => q.id === questionId);
    if (deletedIndex === -1) {
      setQuestionToDelete(null);
      return;
    }

    const nextQuestions = questions.filter((q) => q.id !== questionId);
    setQuestions(nextQuestions);
    setQuestionToDelete(null);

    if (selectedQuestionId === questionId) {
      if (nextQuestions.length === 0) {
        setSelectedQuestionId(null);
      } else {
        const neighborIndex = Math.min(deletedIndex, nextQuestions.length - 1);
        setSelectedQuestionId(nextQuestions[neighborIndex].id);
      }
    }

    persistChanges(title, nextQuestions, true);
    toast.success("Question deleted");
  }

  function handleReorderQuestions(fromIndex: number, toIndex: number) {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= questions.length ||
      toIndex >= questions.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const nextQuestions = [...questions];
    const [moved] = nextQuestions.splice(fromIndex, 1);
    nextQuestions.splice(toIndex, 0, moved);
    setQuestions(nextQuestions);
    persistChanges(title, nextQuestions, true);
  }

  function updateSingleQuestion(
    questionId: string,
    updater: (q: Question) => Question,
    immediate = false
  ) {
    const nextQuestions = questions.map((q) =>
      q.id === questionId ? updater(q) : q
    );
    setQuestions(nextQuestions);
    persistChanges(title, nextQuestions, immediate);
  }

  async function handlePublish() {
    if (isPublishing) return;
    setIsPublishing(true);
    const nextStatus: FormStatus =
      status === "published" ? "draft" : "published";
    try {
      const updated = await saveForm(initialForm.id, {
        title: title.trim() || "Untitled form",
        questions,
        status: nextStatus,
      });
      setStatus(updated.status);
      toast.success(
        updated.status === "published"
          ? "Form published and ready to share"
          : "Form reverted to draft"
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update publish status."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  if (isPreviewMode) {
    return (
      <FormPreview
        title={title}
        questions={questions}
        onExit={() => setIsPreviewMode(false)}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background lg:h-screen lg:overflow-hidden">
      <BuilderHeader
        formId={initialForm.id}
        title={title}
        onTitleChange={handleTitleChange}
        status={status}
        saveStatus={saveStatus}
        isPublishing={isPublishing}
        onPreview={() => setIsPreviewMode(true)}
        onPublish={() => void handlePublish()}
      />

      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <QuestionListSidebar
          questions={questions}
          selectedQuestionId={selectedQuestionId}
          onSelectQuestion={setSelectedQuestionId}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          onDuplicateQuestion={handleDuplicateQuestion}
          onRequestDeleteQuestion={setQuestionToDelete}
          onReorderQuestions={handleReorderQuestions}
        />

        <QuestionEditor
          question={selectedQuestion}
          questionNumber={selectedIndex >= 0 ? selectedIndex + 1 : null}
          onTitleChange={(id, nextTitle) =>
            updateSingleQuestion(id, (q) => ({ ...q, title: nextTitle }))
          }
          onDescriptionChange={(id, description) =>
            updateSingleQuestion(id, (q) => ({ ...q, description }))
          }
          onOptionsChange={(id, options: QuestionOption[]) =>
            updateSingleQuestion(id, (q) => ({ ...q, options }))
          }
        />

        <QuestionSettingsSidebar
          question={selectedQuestion}
          questionNumber={selectedIndex >= 0 ? selectedIndex + 1 : null}
          onToggleRequired={(id) =>
            updateSingleQuestion(
              id,
              (q) => ({ ...q, required: !q.required }),
              true
            )
          }
          onDescriptionChange={(id, description) =>
            updateSingleQuestion(id, (q) => ({ ...q, description }))
          }
          onPlaceholderChange={(id, placeholder) =>
            updateSingleQuestion(id, (q) => ({ ...q, placeholder }))
          }
          onRatingConfigChange={(id, ratingConfig: RatingConfig) =>
            updateSingleQuestion(id, (q) => ({ ...q, ratingConfig }))
          }
        />
      </div>

      <AddQuestionModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSelectType={handleAddQuestion}
      />

      <DeleteQuestionModal
        question={questionToDelete}
        questionNumber={deleteQuestionNumber}
        onClose={() => setQuestionToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
