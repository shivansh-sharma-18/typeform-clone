"use client";

import { Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ThankYouScreenProps {
  formTitle: string;
  answeredCount: number;
  totalQuestions: number;
  onRestart: () => void;
}

export function ThankYouScreen({
  formTitle,
  answeredCount,
  totalQuestions,
  onRestart,
}: ThankYouScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface px-8 py-12 text-center shadow-[0_2px_16px_rgba(0,0,0,0.04)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-success">
          <Check className="h-6 w-6" />
        </div>

        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
          Thank you!
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-secondary">
          Your response to{" "}
          <span className="font-medium text-primary">{formTitle}</span> has
          been recorded for this session ({answeredCount} of {totalQuestions}{" "}
          answered).
        </p>

        <p className="mt-4 rounded-lg border border-border bg-background px-3.5 py-2 text-xs text-secondary">
          Session preview only — permanent backend storage will be added in a
          future module.
        </p>

        <div className="mt-8 flex justify-center">
          <Button variant="secondary" onClick={onRestart}>
            <RotateCcw className="h-4 w-4" />
            <span>Back to start</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
