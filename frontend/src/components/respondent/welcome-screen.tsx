"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface WelcomeScreenProps {
  title: string;
  description: string;
  questionCount: number;
  onStart: () => void;
}

export function WelcomeScreen({
  title,
  description,
  questionCount,
  onStart,
}: WelcomeScreenProps) {
  const estimatedMinutes = Math.max(1, Math.ceil(questionCount * 0.5));

  return (
    <div className="flex min-h-screen flex-col justify-between bg-background px-6 py-10">
      {/* Minimal branding */}
      <header className="mx-auto flex w-full max-w-2xl items-center gap-2 text-primary">
        <span
          className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-white"
          aria-hidden="true"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="2" y="3" width="12" height="2.4" rx="1.2" fill="currentColor" />
            <rect x="6.8" y="5.4" width="2.4" height="8" rx="1.2" fill="currentColor" />
          </svg>
        </span>
        <span className="text-sm font-semibold tracking-tight">Typeform</span>
      </header>

      {/* Centered welcome content */}
      <main className="mx-auto my-auto w-full max-w-2xl py-12">
        <h1 className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-secondary sm:text-lg">
          {description}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button
            onClick={onStart}
            className="h-11 px-6 text-[15px] font-medium rounded-lg"
          >
            <span>Start</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
          <span className="text-xs text-secondary">
            press <kbd className="font-semibold text-primary">Enter ↵</kbd>
          </span>
        </div>

        <p className="mt-6 text-xs text-secondary tabular-nums">
          {questionCount} {questionCount === 1 ? "question" : "questions"} ·
          Takes about {estimatedMinutes}{" "}
          {estimatedMinutes === 1 ? "minute" : "minutes"}
        </p>
      </main>

      <footer className="mx-auto w-full max-w-2xl text-xs text-secondary/70">
        Powered by Typeform Clone
      </footer>
    </div>
  );
}
