"use client";

import { AlertTriangle, GitBranch, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { validateLogicRules } from "@/lib/logic-engine";
import type {
  LogicActionType,
  LogicCombinator,
  LogicCondition,
  LogicOperator,
  LogicRule,
  Question,
} from "@/types/form";

export interface LogicEditorProps {
  questions: Question[];
  rules: LogicRule[];
  onChange: (nextRules: LogicRule[]) => void;
}

const OPERATOR_LABELS: Record<LogicOperator, string> = {
  equals: "Equals",
  not_equals: "Not equals",
  contains: "Contains",
  greater_than: "Greater than",
  less_than: "Less than",
  is_answered: "Is answered",
  is_not_answered: "Is not answered",
};

const ACTION_LABELS: Record<LogicActionType, string> = {
  show: "Show question",
  hide: "Hide question",
  jump_to: "Jump to question",
};

export function LogicEditor({
  questions,
  rules,
  onChange,
}: LogicEditorProps) {
  const issues = validateLogicRules(questions, rules);

  function handleAddRule() {
    if (questions.length < 2) return;
    const source = questions[0];
    const target = questions[1];
    const newRule: LogicRule = {
      id: `rule-${crypto.randomUUID().slice(0, 8)}`,
      combinator: "AND",
      action: "show",
      targetQuestionId: target.id,
      conditions: [
        {
          id: `cond-${crypto.randomUUID().slice(0, 8)}`,
          sourceQuestionId: source.id,
          operator: "is_answered",
          value: "",
        },
      ],
    };
    onChange([...rules, newRule]);
  }

  function handleDeleteRule(ruleId: string) {
    onChange(rules.filter((r) => r.id !== ruleId));
  }

  function updateRule(ruleId: string, updater: (r: LogicRule) => LogicRule) {
    onChange(rules.map((r) => (r.id === ruleId ? updater(r) : r)));
  }

  function handleAddCondition(ruleId: string) {
    const defaultSource = questions[0]?.id ?? "";
    const newCond: LogicCondition = {
      id: `cond-${crypto.randomUUID().slice(0, 8)}`,
      sourceQuestionId: defaultSource,
      operator: "equals",
      value: "",
    };
    updateRule(ruleId, (r) => ({
      ...r,
      conditions: [...r.conditions, newCond],
    }));
  }

  function handleRemoveCondition(ruleId: string, condId: string) {
    updateRule(ruleId, (r) => ({
      ...r,
      conditions: r.conditions.filter((c) => c.id !== condId),
    }));
  }

  function handleUpdateCondition(
    ruleId: string,
    condId: string,
    patch: Partial<LogicCondition>
  ) {
    updateRule(ruleId, (r) => ({
      ...r,
      conditions: r.conditions.map((c) =>
        c.id === condId ? { ...c, ...patch } : c
      ),
    }));
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-primary">
              Conditional Logic & Branching
            </h2>
            <p className="mt-1 text-[13px] text-secondary">
              Show, hide, or jump to questions based on earlier respondent
              answers.
            </p>
          </div>

          <Button
            onClick={handleAddRule}
            disabled={questions.length < 2}
            className="w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>Add rule</span>
          </Button>
        </div>

        {questions.length < 2 ? (
          <div className="rounded-xl border border-border bg-surface p-10 text-center">
            <GitBranch className="mx-auto h-8 w-8 text-secondary" />
            <p className="mt-3 text-sm font-medium text-primary">
              Add at least 2 questions to create logic rules
            </p>
            <p className="mt-1 text-xs text-secondary">
              Conditional visibility and branching connect earlier questions to
              later ones.
            </p>
          </div>
        ) : rules.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-10 text-center">
            <GitBranch className="mx-auto h-8 w-8 text-secondary" />
            <p className="mt-3 text-sm font-medium text-primary">
              No logic rules configured yet
            </p>
            <p className="mt-1 text-xs text-secondary">
              All questions are shown sequentially by default. Click &ldquo;Add
              rule&rdquo; to create conditional paths.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {rules.map((rule, ruleIdx) => {
              const ruleIssues = issues.filter((i) => i.ruleId === rule.id);
              return (
                <div
                  key={rule.id}
                  className="rounded-xl border border-border bg-surface p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded bg-background px-2 py-0.5 text-xs font-semibold text-secondary border border-border tabular-nums">
                        Rule {ruleIdx + 1}
                      </span>

                      <select
                        value={rule.action}
                        onChange={(e) =>
                          updateRule(rule.id, (r) => ({
                            ...r,
                            action: e.target.value as LogicActionType,
                          }))
                        }
                        aria-label="Rule action"
                        className="h-8 rounded-md border border-border bg-background px-2.5 text-[13px] font-medium text-primary focus:border-primary focus:outline-none"
                      >
                        {(
                          Object.keys(ACTION_LABELS) as LogicActionType[]
                        ).map((act) => (
                          <option key={act} value={act}>
                            {ACTION_LABELS[act]}
                          </option>
                        ))}
                      </select>

                      <select
                        value={rule.targetQuestionId}
                        onChange={(e) =>
                          updateRule(rule.id, (r) => ({
                            ...r,
                            targetQuestionId: e.target.value,
                          }))
                        }
                        aria-label="Target question"
                        className="h-8 max-w-xs rounded-md border border-border bg-background px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
                      >
                        {questions.map((q, idx) => (
                          <option key={q.id} value={q.id}>
                            {idx + 1}. {q.title || "Untitled question"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={rule.combinator}
                        onChange={(e) =>
                          updateRule(rule.id, (r) => ({
                            ...r,
                            combinator: e.target.value as LogicCombinator,
                          }))
                        }
                        aria-label="Condition combinator"
                        className="h-8 rounded-md border border-border bg-background px-2 text-xs font-semibold text-primary focus:border-primary focus:outline-none"
                      >
                        <option value="AND">Match ALL (AND)</option>
                        <option value="OR">Match ANY (OR)</option>
                      </select>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteRule(rule.id)}
                        aria-label="Delete rule"
                        className="h-8 w-8 hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Conditions */}
                  <div className="space-y-2.5 border-t border-border pt-3">
                    {rule.conditions.map((cond, condIdx) => {
                      const sourceQuestion = questions.find(
                        (q) => q.id === cond.sourceQuestionId
                      );
                      const needsValue =
                        cond.operator !== "is_answered" &&
                        cond.operator !== "is_not_answered";

                      return (
                        <div
                          key={cond.id}
                          className="flex flex-col gap-2 rounded-lg border border-border bg-background/50 p-3 sm:flex-row sm:items-center"
                        >
                          <span className="w-10 shrink-0 text-xs font-medium text-secondary">
                            {condIdx === 0 ? "If" : rule.combinator}
                          </span>

                          <select
                            value={cond.sourceQuestionId}
                            onChange={(e) =>
                              handleUpdateCondition(rule.id, cond.id, {
                                sourceQuestionId: e.target.value,
                                value: "",
                              })
                            }
                            aria-label="Source question"
                            className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
                          >
                            {questions.map((q, idx) => (
                              <option key={q.id} value={q.id}>
                                {idx + 1}. {q.title || "Untitled question"}
                              </option>
                            ))}
                          </select>

                          <select
                            value={cond.operator}
                            onChange={(e) =>
                              handleUpdateCondition(rule.id, cond.id, {
                                operator: e.target.value as LogicOperator,
                              })
                            }
                            aria-label="Operator"
                            className="h-8 rounded-md border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
                          >
                            {(
                              Object.keys(OPERATOR_LABELS) as LogicOperator[]
                            ).map((op) => (
                              <option key={op} value={op}>
                                {OPERATOR_LABELS[op]}
                              </option>
                            ))}
                          </select>

                          {needsValue && (
                            <ConditionValueInput
                              sourceQuestion={sourceQuestion}
                              value={cond.value ?? ""}
                              onChange={(val) =>
                                handleUpdateCondition(rule.id, cond.id, {
                                  value: val,
                                })
                              }
                            />
                          )}

                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleRemoveCondition(rule.id, cond.id)
                            }
                            disabled={rule.conditions.length <= 1}
                            aria-label="Remove condition"
                            className="h-8 w-8 shrink-0 hover:text-error"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      );
                    })}

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleAddCondition(rule.id)}
                      className="h-7 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add condition</span>
                    </Button>
                  </div>

                  {/* Rule validation messages */}
                  {ruleIssues.length > 0 && (
                    <div className="space-y-1 rounded-lg border border-error/30 bg-error-subtle px-3 py-2 text-xs text-error">
                      {ruleIssues.map((issue, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>{issue.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ConditionValueInput({
  sourceQuestion,
  value,
  onChange,
}: {
  sourceQuestion?: Question;
  value: string;
  onChange: (val: string) => void;
}) {
  if (
    sourceQuestion &&
    (sourceQuestion.type === "multiple_choice" ||
      sourceQuestion.type === "dropdown") &&
    sourceQuestion.options &&
    sourceQuestion.options.length > 0
  ) {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Comparison option"
        className="h-8 min-w-[140px] rounded-md border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
      >
        <option value="">Select option...</option>
        {sourceQuestion.options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }

  if (sourceQuestion?.type === "yes_no") {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Comparison value"
        className="h-8 min-w-[110px] rounded-md border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
      >
        <option value="">Select...</option>
        <option value="Yes">Yes</option>
        <option value="No">No</option>
      </select>
    );
  }

  return (
    <input
      type={
        sourceQuestion?.type === "number" || sourceQuestion?.type === "rating"
          ? "number"
          : "text"
      }
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Value..."
      aria-label="Comparison value"
      className="h-8 min-w-[120px] rounded-md border border-border bg-surface px-2.5 text-[13px] text-primary placeholder:text-secondary/60 focus:border-primary focus:outline-none"
    />
  );
}
