"use client";

import type { FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import type { Question } from "@/types/form";
import { AnswerInput } from "./answer-input";
import { RespondentNavigation } from "./respondent-navigation";

export interface QuestionScreenProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  value: string;
  error: string | null;
  isSubmitting: boolean;
  onChange: (value: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export function QuestionScreen({
  question,
  questionNumber,
  totalQuestions,
  value,
  error,
  isSubmitting,
  onChange,
  onNext,
  onBack,
}: QuestionScreenProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onNext();
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-8 sm:px-6 sm:py-10">
      <form
        key={question.id}
        onSubmit={handleSubmit}
        noValidate
        className="w-full animate-[fadeIn_200ms_ease-out]"
      >
        {/* Question number */}
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary tabular-nums">
          <span>{questionNumber}</span>
          <ArrowRight className="h-3 w-3 text-secondary" aria-hidden="true" />
        </div>

        {/* Title & description */}
        <h1 className="mt-4 break-words text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
          {question.title || "Untitled question"}
          {question.required && (
            <span className="ml-1 text-error" aria-label="Required">
              *
            </span>
          )}
        </h1>

        {question.description?.trim() && (
          <p className="mt-2.5 text-sm leading-relaxed text-secondary sm:text-base">
            {question.description}
          </p>
        )}

        {/* Answer input */}
        <div className="mt-8">
          <AnswerInput
            question={question}
            value={value}
            onChange={onChange}
            hasError={Boolean(error)}
          />
        </div>

        {/* Inline validation error */}
        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-error">
            {error}
          </p>
        )}

        {/* Navigation controls */}
        <RespondentNavigation
          isFirstQuestion={questionNumber === 1}
          isLastQuestion={questionNumber === totalQuestions}
          isSubmitting={isSubmitting}
          onBack={onBack}
        />
      </form>
    </main>
  );
}
