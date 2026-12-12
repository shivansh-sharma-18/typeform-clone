"use client";

export interface RespondentProgressProps {
  currentIndex: number;
  totalQuestions: number;
}

export function RespondentProgress({
  currentIndex,
  totalQuestions,
}: RespondentProgressProps) {
  const progressPercent =
    totalQuestions > 0
      ? Math.round(((currentIndex + 1) / totalQuestions) * 100)
      : 0;

  return (
    <div className="w-full">
      <div className="h-1 w-full bg-border">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
          aria-label={`Question ${currentIndex + 1} of ${totalQuestions}`}
        />
      </div>
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-4 text-xs font-medium text-secondary sm:px-6">
        <span className="tabular-nums">
          Question {currentIndex + 1} of {totalQuestions}
        </span>
        <span className="tabular-nums">{progressPercent}%</span>
      </div>
    </div>
  );
}
