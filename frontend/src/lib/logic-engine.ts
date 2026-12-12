import type {
  LogicCondition,
  LogicRule,
  Question,
} from "@/types/form";

export interface LogicValidationIssue {
  ruleId: string;
  level: "error" | "warning";
  message: string;
}

function isAnswered(value: string | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}

export function evaluateCondition(
  condition: LogicCondition,
  answers: Record<string, string>
): boolean {
  const actual = answers[condition.sourceQuestionId];
  const operator = condition.operator;

  if (operator === "is_answered") {
    return isAnswered(actual);
  }
  if (operator === "is_not_answered") {
    return !isAnswered(actual);
  }

  if (!isAnswered(actual)) {
    return false;
  }

  const actualStr = (actual ?? "").trim();
  const expectedStr = (condition.value ?? "").trim();

  if (operator === "equals") {
    return actualStr.toLowerCase() === expectedStr.toLowerCase();
  }
  if (operator === "not_equals") {
    return actualStr.toLowerCase() !== expectedStr.toLowerCase();
  }
  if (operator === "contains") {
    return actualStr.toLowerCase().includes(expectedStr.toLowerCase());
  }

  const actualNum = Number(actualStr);
  const expectedNum = Number(expectedStr);
  if (
    expectedStr === "" ||
    Number.isNaN(actualNum) ||
    Number.isNaN(expectedNum)
  ) {
    return false;
  }

  if (operator === "greater_than") {
    return actualNum > expectedNum;
  }
  if (operator === "less_than") {
    return actualNum < expectedNum;
  }

  return false;
}

export function evaluateRule(
  rule: LogicRule,
  answers: Record<string, string>
): boolean {
  if (rule.conditions.length === 0) return false;
  if (rule.combinator === "OR") {
    return rule.conditions.some((cond) => evaluateCondition(cond, answers));
  }
  return rule.conditions.every((cond) => evaluateCondition(cond, answers));
}

export function isQuestionVisible(
  questionId: string,
  rules: LogicRule[],
  answers: Record<string, string>
): boolean {
  const targeting = rules.filter(
    (r) =>
      r.targetQuestionId === questionId &&
      (r.action === "show" || r.action === "hide")
  );
  if (targeting.length === 0) return true;

  const hideRules = targeting.filter((r) => r.action === "hide");
  if (hideRules.some((r) => evaluateRule(r, answers))) {
    return false;
  }

  const showRules = targeting.filter((r) => r.action === "show");
  if (showRules.length > 0) {
    return showRules.some((r) => evaluateRule(r, answers));
  }

  return true;
}

/**
 * Computes the ordered list of reachable, visible question indices for the
 * current answers, guarding against cycles with a visited set.
 */
export function getReachableQuestionIndices(
  questions: Question[],
  rules: LogicRule[],
  answers: Record<string, string>
): number[] {
  const indexById = new Map<string, number>();
  questions.forEach((q, idx) => indexById.set(q.id, idx));

  const path: number[] = [];
  const visited = new Set<number>();
  const effectiveAnswers: Record<string, string> = {};

  let idx = 0;
  while (idx >= 0 && idx < questions.length) {
    if (visited.has(idx)) break;
    visited.add(idx);

    const question = questions[idx];
    if (!isQuestionVisible(question.id, rules, effectiveAnswers)) {
      idx += 1;
      continue;
    }

    path.push(idx);
    if (answers[question.id] !== undefined) {
      effectiveAnswers[question.id] = answers[question.id];
    }

    let jumped = false;
    for (const rule of rules) {
      if (rule.action !== "jump_to") continue;
      if (!rule.conditions.some((c) => c.sourceQuestionId === question.id)) {
        continue;
      }
      if (evaluateRule(rule, effectiveAnswers)) {
        const targetIdx = indexById.get(rule.targetQuestionId);
        if (
          targetIdx !== undefined &&
          targetIdx > idx &&
          isQuestionVisible(rule.targetQuestionId, rules, effectiveAnswers)
        ) {
          idx = targetIdx;
          jumped = true;
          break;
        }
      }
    }

    if (!jumped) {
      idx += 1;
    }
  }

  return path;
}

export function getNextQuestionIndex(
  questions: Question[],
  rules: LogicRule[],
  answers: Record<string, string>,
  currentIndex: number
): number | null {
  const path = getReachableQuestionIndices(questions, rules, answers);
  const pos = path.indexOf(currentIndex);
  if (pos >= 0 && pos + 1 < path.length) {
    return path[pos + 1];
  }
  const nextAfter = path.find((idx) => idx > currentIndex);
  return nextAfter ?? null;
}

export function getPreviousQuestionIndex(
  questions: Question[],
  rules: LogicRule[],
  answers: Record<string, string>,
  currentIndex: number
): number | null {
  const path = getReachableQuestionIndices(questions, rules, answers);
  const pos = path.indexOf(currentIndex);
  if (pos > 0) {
    return path[pos - 1];
  }
  for (let i = path.length - 1; i >= 0; i -= 1) {
    if (path[i] < currentIndex) return path[i];
  }
  return null;
}

export function filterRelevantAnswers(
  questions: Question[],
  rules: LogicRule[],
  answers: Record<string, string>
): Record<string, string> {
  const reachableIndices = new Set(
    getReachableQuestionIndices(questions, rules, answers)
  );
  const filtered: Record<string, string> = {};
  questions.forEach((q, idx) => {
    if (reachableIndices.has(idx) && answers[q.id] !== undefined) {
      filtered[q.id] = answers[q.id];
    }
  });
  return filtered;
}

export function validateLogicRules(
  questions: Question[],
  rules: LogicRule[]
): LogicValidationIssue[] {
  const issues: LogicValidationIssue[] = [];
  const indexById = new Map<string, number>();
  questions.forEach((q, idx) => indexById.set(q.id, idx));

  for (const rule of rules) {
    const targetIdx = indexById.get(rule.targetQuestionId);
    if (targetIdx === undefined) {
      issues.push({
        ruleId: rule.id,
        level: "error",
        message: "Target question no longer exists.",
      });
      continue;
    }

    if (rule.conditions.length === 0) {
      issues.push({
        ruleId: rule.id,
        level: "warning",
        message: "Rule has no conditions and will never trigger.",
      });
      continue;
    }

    for (const cond of rule.conditions) {
      const sourceIdx = indexById.get(cond.sourceQuestionId);
      if (sourceIdx === undefined) {
        issues.push({
          ruleId: rule.id,
          level: "error",
          message: "Condition references a deleted question.",
        });
        continue;
      }

      if (
        (rule.action === "show" || rule.action === "hide") &&
        sourceIdx >= targetIdx
      ) {
        issues.push({
          ruleId: rule.id,
          level: "error",
          message:
            "Visibility rules must depend on an earlier question to avoid circular paths.",
        });
      }

      if (rule.action === "jump_to" && targetIdx <= sourceIdx) {
        issues.push({
          ruleId: rule.id,
          level: "error",
          message:
            "Branching jump targets must come after the source question to prevent loops.",
        });
      }
    }
  }

  return issues;
}
