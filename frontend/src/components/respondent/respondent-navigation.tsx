"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface RespondentNavigationProps {
  isFirstQuestion: boolean;
  isLastQuestion: boolean;
  isSubmitting: boolean;
  onBack: () => void;
}

export function RespondentNavigation({
  isFirstQuestion,
  isLastQuestion,
  isSubmitting,
  onBack,
}: RespondentNavigationProps) {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
      <Button
        type="button"
        variant="secondary"
        onClick={onBack}
        disabled={isFirstQuestion || isSubmitting}
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </Button>

      <div className="flex items-center gap-3">
        <span className="hidden text-xs text-secondary sm:inline">
          press <kbd className="font-semibold text-primary">Enter ↵</kbd>
        </span>
        <Button type="submit" disabled={isSubmitting}>
          <span>
            {isSubmitting
              ? "Submitting..."
              : isLastQuestion
                ? "Submit"
                : "Next"}
          </span>
          {isLastQuestion ? (
            <Check className="h-4 w-4" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
