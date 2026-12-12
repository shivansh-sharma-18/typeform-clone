import { DEFAULT_RATING_CONFIG } from "@/components/builder/question-type-meta";
import type { FormAnswer, FormResponse, Question } from "@/types/form";

export interface DistributionBucket {
  key: string;
  label: string;
  count: number;
  percentage: number;
}

export interface NumberStats {
  count: number;
  average: number | null;
  min: number | null;
  max: number | null;
}

export interface RatingStats {
  count: number;
  average: number | null;
  minConfig: number;
  maxConfig: number;
  minLabel?: string;
  maxLabel?: string;
  distribution: DistributionBucket[];
}

export interface TextAnswerEntry {
  responseId: string;
  submittedAt: string;
  text: string;
}

export function isNonEmptyAnswer(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  return true;
}

export function getAnswerForQuestion(
  response: FormResponse,
  questionId: string
): FormAnswer | undefined {
  return response.answers.find((a) => a.questionId === questionId);
}

export function countAnsweredQuestions(
  response: FormResponse,
  questions: Question[]
): number {
  const validIds = new Set(questions.map((q) => q.id));
  return response.answers.filter(
    (a) => validIds.has(a.questionId) && isNonEmptyAnswer(a.value)
  ).length;
}

/**
 * Formats an answer value into a human-readable string, resolving option IDs
 * to their configured labels for multiple_choice and dropdown questions.
 */
export function formatAnswerValue(question: Question, value: unknown): string {
  if (!isNonEmptyAnswer(value)) return "";

  if (
    (question.type === "multiple_choice" || question.type === "dropdown") &&
    question.options
  ) {
    const matched = question.options.find((opt) => opt.id === String(value));
    if (matched) return matched.label;
  }

  return String(value);
}

/**
 * Parses an ISO 8601 timestamp safely.
 * Preserves explicit timezone designators (Z or ±HH:MM) and treats naive
 * ISO datetime strings (e.g. legacy SQLite outputs) as UTC.
 */
export function parseIsoTimestamp(isoString: string): Date {
  const trimmed = isoString.trim();
  if (!trimmed) return new Date(Number.NaN);

  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  if (hasTimezone) {
    return new Date(trimmed);
  }

  // Normalize space separator to 'T' if present and append 'Z' for UTC.
  const normalized = trimmed.includes(" ")
    ? trimmed.replace(" ", "T")
    : trimmed;
  return new Date(`${normalized}Z`);
}

export function formatResponseTimestamp(
  isoString: string,
  timeZone?: string
): string {
  const date = parseIsoTimestamp(isoString);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

export function getQuestionAnswerValues(
  responses: FormResponse[],
  questionId: string
): Array<{ responseId: string; submittedAt: string; value: unknown }> {
  const result: Array<{
    responseId: string;
    submittedAt: string;
    value: unknown;
  }> = [];

  for (const response of responses) {
    const answer = getAnswerForQuestion(response, questionId);
    if (answer && isNonEmptyAnswer(answer.value)) {
      result.push({
        responseId: response.id,
        submittedAt: response.submittedAt,
        value: answer.value,
      });
    }
  }
  return result;
}

export function computeChoiceDistribution(
  question: Question,
  responses: FormResponse[]
): { totalAnswered: number; buckets: DistributionBucket[] } {
  const entries = getQuestionAnswerValues(responses, question.id);
  const totalAnswered = entries.length;
  const counts = new Map<string, number>();

  for (const entry of entries) {
    const key = String(entry.value);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const options = question.options ?? [];
  const buckets: DistributionBucket[] = options.map((opt) => {
    const count = counts.get(opt.id) ?? 0;
    const percentage =
      totalAnswered > 0 ? Math.round((count / totalAnswered) * 100) : 0;
    return {
      key: opt.id,
      label: opt.label,
      count,
      percentage,
    };
  });

  return { totalAnswered, buckets };
}

export function computeYesNoDistribution(
  question: Question,
  responses: FormResponse[]
): { totalAnswered: number; buckets: DistributionBucket[] } {
  const entries = getQuestionAnswerValues(responses, question.id);
  const totalAnswered = entries.length;
  let yesCount = 0;
  let noCount = 0;

  for (const entry of entries) {
    const normalized = String(entry.value).trim().toLowerCase();
    if (normalized === "yes") yesCount += 1;
    else if (normalized === "no") noCount += 1;
  }

  const makePct = (count: number) =>
    totalAnswered > 0 ? Math.round((count / totalAnswered) * 100) : 0;

  return {
    totalAnswered,
    buckets: [
      {
        key: "Yes",
        label: "Yes",
        count: yesCount,
        percentage: makePct(yesCount),
      },
      {
        key: "No",
        label: "No",
        count: noCount,
        percentage: makePct(noCount),
      },
    ],
  };
}

export function computeNumberStats(
  question: Question,
  responses: FormResponse[]
): NumberStats {
  const entries = getQuestionAnswerValues(responses, question.id);
  const numbers: number[] = [];

  for (const entry of entries) {
    const parsed = Number(entry.value);
    if (Number.isFinite(parsed)) {
      numbers.push(parsed);
    }
  }

  if (numbers.length === 0) {
    return { count: 0, average: null, min: null, max: null };
  }

  const sum = numbers.reduce((acc, n) => acc + n, 0);
  return {
    count: numbers.length,
    average: Number((sum / numbers.length).toFixed(2)),
    min: Math.min(...numbers),
    max: Math.max(...numbers),
  };
}

export function computeRatingStats(
  question: Question,
  responses: FormResponse[]
): RatingStats {
  const config = question.ratingConfig ?? DEFAULT_RATING_CONFIG;
  const entries = getQuestionAnswerValues(responses, question.id);
  const counts = new Map<number, number>();
  const validValues: number[] = [];

  for (const entry of entries) {
    const parsed = Number(entry.value);
    if (Number.isFinite(parsed)) {
      validValues.push(parsed);
      counts.set(parsed, (counts.get(parsed) ?? 0) + 1);
    }
  }

  const totalAnswered = validValues.length;
  const average =
    totalAnswered > 0
      ? Number(
          (
            validValues.reduce((acc, n) => acc + n, 0) / totalAnswered
          ).toFixed(2)
        )
      : null;

  const distribution: DistributionBucket[] = [];
  for (let val = config.min; val <= config.max; val += 1) {
    const count = counts.get(val) ?? 0;
    const percentage =
      totalAnswered > 0 ? Math.round((count / totalAnswered) * 100) : 0;
    distribution.push({
      key: String(val),
      label: String(val),
      count,
      percentage,
    });
  }

  return {
    count: totalAnswered,
    average,
    minConfig: config.min,
    maxConfig: config.max,
    minLabel: config.minLabel,
    maxLabel: config.maxLabel,
    distribution,
  };
}

export function getTextAnswers(
  question: Question,
  responses: FormResponse[]
): TextAnswerEntry[] {
  return getQuestionAnswerValues(responses, question.id).map((entry) => ({
    responseId: entry.responseId,
    submittedAt: entry.submittedAt,
    text: String(entry.value),
  }));
}
