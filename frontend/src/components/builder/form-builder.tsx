"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useForms } from "@/components/providers/forms-provider";
import type {
  FormSummary,
  Question,
  QuestionOption,
  QuestionType,
  RatingConfig,
} from "@/types/form";
import { BuilderHeader } from "./builder-header";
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
  const { updateForm } = useForms();
  const [title, setTitle] = useState(initialForm.title);
  const [questions, setQuestions] = useState<Question[]>(initialForm.questions);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    initialForm.questions[0]?.id ?? null
  );

  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(
    null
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

  function syncQuestions(nextQuestions: Question[]) {
    setQuestions(nextQuestions);
    updateForm(initialForm.id, (current) => ({
      ...current,
      questions: nextQuestions,
      questionCount: nextQuestions.length,
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    updateForm(initialForm.id, (current) => ({
      ...current,
      title: nextTitle,
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleAddQuestion(type: QuestionType) {
    const newQuestion = createQuestionFromType(type);
    const nextQuestions = [...questions, newQuestion];
    syncQuestions(nextQuestions);
    setSelectedQuestionId(newQuestion.id);
    setIsAddModalOpen(false);
    toast.success(`Added ${QUESTION_TYPE_META[type].label} question`);
  }

  function handleDuplicateQuestion(questionId: string) {
    const sourceIndex = questions.findIndex((q) => q.id === questionId);
    if (sourceIndex === -1) return;

    const copy = duplicateQuestion(questions[sourceIndex]);
    const nextQuestions = [...questions];
    nextQuestions.splice(sourceIndex + 1, 0, copy);
    syncQuestions(nextQuestions);
    setSelectedQuestionId(copy.id);
    toast.success("Question duplicated");
  }

  function handleConfirmDelete(questionId: string) {
    const deletedIndex = questions.findIndex((q) => q.id === questionId);
    if (deletedIndex === -1) {
      setQuestionToDelete(null);
      return;
    }

    const nextQuestions = questions.filter((q) => q.id !== questionId);
    syncQuestions(nextQuestions);
    setQuestionToDelete(null);

    if (selectedQuestionId === questionId) {
      if (nextQuestions.length === 0) {
        setSelectedQuestionId(null);
      } else {
        const neighborIndex = Math.min(deletedIndex, nextQuestions.length - 1);
        setSelectedQuestionId(nextQuestions[neighborIndex].id);
      }
    }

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
    syncQuestions(nextQuestions);
  }

  function updateSingleQuestion(
    questionId: string,
    updater: (q: Question) => Question
  ) {
    syncQuestions(
      questions.map((q) => (q.id === questionId ? updater(q) : q))
    );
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
        title={title}
        onTitleChange={handleTitleChange}
        status={initialForm.status}
        onPreview={() => setIsPreviewMode(true)}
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
            updateSingleQuestion(id, (q) => ({ ...q, required: !q.required }))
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
