import { submitFormResponseApi } from "@/lib/api";
import type { Question } from "@/types/form";

export interface SubmissionAnswer {
  questionId: string;
  value: unknown;
}

export interface FormSubmissionPayload {
  formId: string;
  answers: SubmissionAnswer[];
  startedAt?: string;
  idempotencyKey?: string;
  submittedAt: string;
}

/**
 * Validates a single question's answer string against its type and required flag.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateQuestionAnswer(
  question: Question,
  rawValue: string
): string | null {
  const trimmed = rawValue.trim();

  if (question.required && !trimmed) {
    return "This question is required.";
  }

  if (!trimmed) {
    return null;
  }

  if (question.type === "email") {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(trimmed)) {
      return "Please enter a valid email address.";
    }
  }

  if (question.type === "number") {
    const parsed = Number(trimmed);
    if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
      return "Please enter a valid number.";
    }
  }

  return null;
}

/**
 * Formats answers into the payload structure expected by the FastAPI endpoint.
 */
export function buildSubmissionPayload(
  formId: string,
  questions: Question[],
  answersMap: Record<string, string>,
  options?: { startedAt?: string; idempotencyKey?: string }
): FormSubmissionPayload {
  const answers: SubmissionAnswer[] = questions.map((question) => {
    const raw = (answersMap[question.id] ?? "").trim();
    let value: unknown = raw || null;

    if (raw && (question.type === "number" || question.type === "rating")) {
      const numeric = Number(raw);
      value = Number.isNaN(numeric) ? raw : numeric;
    }

    return {
      questionId: question.id,
      value,
    };
  });

  return {
    formId,
    answers,
    startedAt: options?.startedAt,
    idempotencyKey: options?.idempotencyKey,
    submittedAt: new Date().toISOString(),
  };
}

/**
 * Submits the collected respondent answers to the FastAPI backend.
 */
export async function submitFormResponse(
  payload: FormSubmissionPayload
): Promise<FormSubmissionPayload> {
  const saved = await submitFormResponseApi(payload.formId, payload.answers, {
    startedAt: payload.startedAt,
    idempotencyKey: payload.idempotencyKey,
  });
  return {
    formId: saved.form_id,
    answers: saved.answers,
    startedAt: saved.started_at ?? undefined,
    submittedAt: saved.submitted_at,
  };
}
