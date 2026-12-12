import { DEFAULT_RATING_CONFIG } from "@/components/builder/question-type-meta";
import { getReachableQuestionIndices } from "@/lib/logic-engine";
import type { FormAnswer, FormResponse, LogicRule, Question } from "@/types/form";

export const TEXT_ANSWER_PREVIEW_LIMIT = 3;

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
  questionId: string,
  questions?: Question[],
  logic?: LogicRule[]
): Array<{ responseId: string; submittedAt: string; value: unknown }> {
  const result: Array<{
    responseId: string;
    submittedAt: string;
    value: unknown;
  }> = [];

  for (const response of responses) {
    if (questions && logic && logic.length > 0) {
      const answersMap = responseAnswersToRecord(response);
      const reachable = getReachableQuestionIndices(
        questions,
        logic,
        answersMap
      );
      const qIdx = questions.findIndex((q) => q.id === questionId);
      if (qIdx === -1 || !reachable.includes(qIdx)) {
        continue;
      }
    }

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

export function responseAnswersToRecord(
  response: FormResponse
): Record<string, string> {
  const record: Record<string, string> = {};
  for (const ans of response.answers) {
    if (isNonEmptyAnswer(ans.value)) {
      record[ans.questionId] = String(ans.value);
    }
  }
  return record;
}

export function countReachableResponsesForQuestion(
  questionId: string,
  questions: Question[],
  logic: LogicRule[],
  responses: FormResponse[]
): number {
  if (logic.length === 0) return responses.length;
  const qIdx = questions.findIndex((q) => q.id === questionId);
  if (qIdx === -1) return 0;

  let count = 0;
  for (const response of responses) {
    const reachable = getReachableQuestionIndices(
      questions,
      logic,
      responseAnswersToRecord(response)
    );
    if (reachable.includes(qIdx)) {
      count += 1;
    }
  }
  return count;
}

export function getResponseCompletionStatus(
  response: FormResponse,
  questions: Question[],
  logic: LogicRule[] = []
): "Complete" | "Partial" {
  const answersMap = responseAnswersToRecord(response);
  const reachableIndices =
    logic.length > 0
      ? getReachableQuestionIndices(questions, logic, answersMap)
      : questions.map((_, i) => i);

  if (reachableIndices.length === 0) return "Complete";
  const allAnswered = reachableIndices.every((idx) => {
    const q = questions[idx];
    const ans = getAnswerForQuestion(response, q.id);
    return ans !== undefined && isNonEmptyAnswer(ans.value);
  });
  return allAnswered ? "Complete" : "Partial";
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

export interface CompletionMetrics {
  /**
   * Average percentage of form questions answered per submitted response.
   * Denominator: responses.length * questions.length (returns null when 0).
   */
  averageCompletionRate: number | null;
  /**
   * Average completion duration in seconds across responses with actual
   * `durationSeconds` recorded (returns null when unavailable).
   */
  averageDurationSeconds: number | null;
}

export function computeCompletionMetrics(
  questions: Question[],
  responses: FormResponse[]
): CompletionMetrics {
  if (responses.length === 0 || questions.length === 0) {
    return {
      averageCompletionRate: null,
      averageDurationSeconds: null,
    };
  }

  let totalAnswered = 0;
  for (const response of responses) {
    totalAnswered += countAnsweredQuestions(response, questions);
  }
  const denominator = responses.length * questions.length;
  const averageCompletionRate = Math.round((totalAnswered / denominator) * 100);

  const durations = responses
    .map((r) => r.durationSeconds)
    .filter((d): d is number => typeof d === "number" && Number.isFinite(d));

  const averageDurationSeconds =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : null;

  return {
    averageCompletionRate,
    averageDurationSeconds,
  };
}

export function formatDurationSeconds(
  seconds: number | null | undefined
): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return "—";
  }
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export function filterResponsesByDateRange(
  responses: FormResponse[],
  startDate: string,
  endDate: string
): FormResponse[] {
  const startMs = startDate
    ? new Date(`${startDate}T00:00:00.000Z`).getTime()
    : null;
  const endMs = endDate
    ? new Date(`${endDate}T23:59:59.999Z`).getTime()
    : null;

  if (startMs === null && endMs === null) {
    return responses;
  }

  return responses.filter((r) => {
    const time = parseIsoTimestamp(r.submittedAt).getTime();
    if (Number.isNaN(time)) return false;
    if (startMs !== null && time < startMs) return false;
    if (endMs !== null && time > endMs) return false;
    return true;
  });
}

export interface QuestionAnalyticsGroup {
  key: string;
  question: Question;
  displayNumber: number;
  versionNumbers: number[];
  isHistoricalOnly: boolean;
  hasMultipleVersions: boolean;
  applicableResponses: FormResponse[];
}

/**
 * Produces a deterministic compatibility signature for a question definition.
 * Versions with identical type, title, options, and rating bounds can be
 * aggregated together; incompatible changes split into separate groups.
 */
export function getQuestionCompatibilitySignature(question: Question): string {
  return JSON.stringify({
    type: question.type,
    title: question.title.trim(),
    options:
      question.options?.map((opt) => ({
        id: opt.id,
        label: opt.label.trim(),
      })) ?? null,
    ratingConfig: question.ratingConfig
      ? {
          min: question.ratingConfig.min,
          max: question.ratingConfig.max,
        }
      : null,
  });
}

/**
 * Builds version-aware, conditional-logic-aware question analytics groups
 * across all responses' published versions.
 */
export function buildVersionAwareQuestionGroups(
  currentQuestions: Question[],
  currentLogic: LogicRule[],
  responses: FormResponse[]
): QuestionAnalyticsGroup[] {
  if (responses.length === 0) {
    return currentQuestions.map((question, idx) => ({
      key: `${question.id}::${getQuestionCompatibilitySignature(question)}`,
      question,
      displayNumber: idx + 1,
      versionNumbers: [],
      isHistoricalOnly: false,
      hasMultipleVersions: false,
      applicableResponses: [],
    }));
  }

  const currentIds = new Set(currentQuestions.map((q) => q.id));

  interface InternalGroup {
    key: string;
    question: Question;
    versionNumbers: Set<number>;
    isHistoricalOnly: boolean;
    applicableResponses: FormResponse[];
  }

  const groupsMap = new Map<string, InternalGroup>();
  const keysByQuestionId = new Map<string, string[]>();

  function ensureGroup(
    question: Question,
    isHistoricalOnly: boolean
  ): InternalGroup {
    const sig = getQuestionCompatibilitySignature(question);
    const key = `${question.id}::${sig}`;
    let group = groupsMap.get(key);
    if (!group) {
      group = {
        key,
        question,
        versionNumbers: new Set<number>(),
        isHistoricalOnly,
        applicableResponses: [],
      };
      groupsMap.set(key, group);

      const list = keysByQuestionId.get(question.id) ?? [];
      list.push(key);
      keysByQuestionId.set(question.id, list);
    }
    return group;
  }

  // Register current questions first to preserve current form ordering
  for (const q of currentQuestions) {
    ensureGroup(q, false);
  }

  // Walk each response using its own published version questions & logic
  for (const response of responses) {
    const rQuestions =
      response.versionQuestions && response.versionQuestions.length > 0
        ? response.versionQuestions
        : currentQuestions;
    const rLogic = response.versionLogic ?? currentLogic;

    const answersMap = responseAnswersToRecord(response);
    const reachableIndices =
      rLogic.length > 0
        ? getReachableQuestionIndices(rQuestions, rLogic, answersMap)
        : rQuestions.map((_, i) => i);

    for (const idx of reachableIndices) {
      const q = rQuestions[idx];
      if (!q) continue;
      const group = ensureGroup(q, !currentIds.has(q.id));
      if (
        response.versionNumber !== null &&
        response.versionNumber !== undefined
      ) {
        group.versionNumbers.add(response.versionNumber);
      }
      group.applicableResponses.push(response);
    }
  }

  // Build final ordered list: current question IDs (and any older incompatible
  // versions of those IDs), followed by deleted historical-only question IDs.
  const orderedKeys: string[] = [];
  const emittedIds = new Set<string>();

  for (const q of currentQuestions) {
    if (emittedIds.has(q.id)) continue;
    emittedIds.add(q.id);
    const keys = keysByQuestionId.get(q.id) ?? [];
    for (const k of keys) orderedKeys.push(k);
  }

  for (const [qId, keys] of keysByQuestionId.entries()) {
    if (emittedIds.has(qId)) continue;
    emittedIds.add(qId);
    for (const k of keys) orderedKeys.push(k);
  }

  const result: QuestionAnalyticsGroup[] = [];
  let displayNum = 0;
  for (const key of orderedKeys) {
    const group = groupsMap.get(key);
    if (!group) continue;
    // Skip unreferenced historical variants with 0 responses if current exists
    if (group.applicableResponses.length === 0 && group.isHistoricalOnly) {
      continue;
    }
    // If a current question was modified across versions and has 0 responses on
    // the new version while older versions have responses, keep both visible
    displayNum += 1;
    const siblingCount = (keysByQuestionId.get(group.question.id) ?? []).length;
    result.push({
      key: group.key,
      question: group.question,
      displayNumber: displayNum,
      versionNumbers: Array.from(group.versionNumbers).sort((a, b) => a - b),
      isHistoricalOnly: group.isHistoricalOnly,
      hasMultipleVersions: siblingCount > 1,
      applicableResponses: group.applicableResponses,
    });
  }

  return result;
}
