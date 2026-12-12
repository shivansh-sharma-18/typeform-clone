import { describe, expect, it } from "vitest";
import type { LogicRule, Question } from "@/types/form";
import {
  buildSubmissionPayload,
  validateQuestionAnswer,
} from "./respondent-submission";
import {
  evaluateCondition,
  evaluateRule,
  filterRelevantAnswers,
  getNextQuestionIndex,
  getPreviousQuestionIndex,
  getReachableQuestionIndices,
  isQuestionVisible,
  validateLogicRules,
} from "./logic-engine";

const QUESTIONS: Question[] = [
  { id: "q1", type: "yes_no", title: "Are you a developer?", required: true },
  {
    id: "q2",
    type: "multiple_choice",
    title: "Primary language?",
    required: true,
    options: [
      { id: "opt-ts", label: "TypeScript" },
      { id: "opt-py", label: "Python" },
    ],
  },
  { id: "q3", type: "rating", title: "Experience rating", required: false },
  { id: "q4", type: "short_text", title: "Additional notes", required: false },
];

describe("logic-engine", () => {
  it("evaluates all supported operators", () => {
    const answers = {
      q1: "Yes",
      q2: "opt-ts",
      q3: "4",
      q4: "Hello Typeform",
    };

    expect(
      evaluateCondition(
        { id: "c1", sourceQuestionId: "q1", operator: "equals", value: "Yes" },
        answers
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { id: "c2", sourceQuestionId: "q1", operator: "not_equals", value: "No" },
        answers
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { id: "c3", sourceQuestionId: "q4", operator: "contains", value: "typeform" },
        answers
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { id: "c4", sourceQuestionId: "q3", operator: "greater_than", value: "3" },
        answers
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { id: "c5", sourceQuestionId: "q3", operator: "less_than", value: "5" },
        answers
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { id: "c6", sourceQuestionId: "q2", operator: "is_answered" },
        answers
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { id: "c7", sourceQuestionId: "q2", operator: "is_not_answered" },
        {}
      )
    ).toBe(true);
  });

  it("supports AND and OR combinators", () => {
    const answers = { q1: "Yes", q3: "2" };
    const andRule: LogicRule = {
      id: "r-and",
      combinator: "AND",
      action: "show",
      targetQuestionId: "q4",
      conditions: [
        { id: "c1", sourceQuestionId: "q1", operator: "equals", value: "Yes" },
        { id: "c2", sourceQuestionId: "q3", operator: "greater_than", value: "3" },
      ],
    };
    const orRule: LogicRule = { ...andRule, id: "r-or", combinator: "OR" };

    expect(evaluateRule(andRule, answers)).toBe(false);
    expect(evaluateRule(orRule, answers)).toBe(true);
  });

  it("hides and shows dependent questions and filters irrelevant answers", () => {
    const rules: LogicRule[] = [
      {
        id: "r1",
        combinator: "AND",
        action: "show",
        targetQuestionId: "q2",
        conditions: [
          { id: "c1", sourceQuestionId: "q1", operator: "equals", value: "Yes" },
        ],
      },
    ];

    expect(isQuestionVisible("q2", rules, { q1: "No" })).toBe(false);
    expect(isQuestionVisible("q2", rules, { q1: "Yes" })).toBe(true);

    const pathWhenNo = getReachableQuestionIndices(QUESTIONS, rules, { q1: "No" });
    expect(pathWhenNo).toEqual([0, 2, 3]);

    const filtered = filterRelevantAnswers(QUESTIONS, rules, {
      q1: "No",
      q2: "opt-ts",
      q3: "5",
    });
    expect(filtered).toEqual({ q1: "No", q3: "5" });
  });

  it("supports forward jump_to branching and backward navigation", () => {
    const rules: LogicRule[] = [
      {
        id: "r-jump",
        combinator: "AND",
        action: "jump_to",
        targetQuestionId: "q4",
        conditions: [
          { id: "c1", sourceQuestionId: "q1", operator: "equals", value: "No" },
        ],
      },
    ];

    expect(getNextQuestionIndex(QUESTIONS, rules, { q1: "No" }, 0)).toBe(3);
    expect(getPreviousQuestionIndex(QUESTIONS, rules, { q1: "No" }, 3)).toBe(0);
    expect(getNextQuestionIndex(QUESTIONS, rules, { q1: "Yes" }, 0)).toBe(1);
  });

  it("detects invalid references and circular/backward rules", () => {
    const badRules: LogicRule[] = [
      {
        id: "r-missing",
        combinator: "AND",
        action: "show",
        targetQuestionId: "q-nonexistent",
        conditions: [{ id: "c1", sourceQuestionId: "q1", operator: "is_answered" }],
      },
      {
        id: "r-circular",
        combinator: "AND",
        action: "show",
        targetQuestionId: "q1",
        conditions: [{ id: "c2", sourceQuestionId: "q2", operator: "is_answered" }],
      },
      {
        id: "r-backward-jump",
        combinator: "AND",
        action: "jump_to",
        targetQuestionId: "q1",
        conditions: [{ id: "c3", sourceQuestionId: "q2", operator: "is_answered" }],
      },
    ];

    const issues = validateLogicRules(QUESTIONS, badRules);
    expect(issues.filter((i) => i.level === "error")).toHaveLength(3);
  });

  it("handles required dependent questions, answer changes, chained rules, and submission filtering", () => {
    const carQuestions: Question[] = [
      {
        id: "q-car-own",
        type: "yes_no",
        title: "Do you own a car?",
        required: true,
      },
      {
        id: "q-car-brand",
        type: "multiple_choice",
        title: "Which car do you own?",
        required: true,
        options: [
          { id: "opt-toyota", label: "Toyota" },
          { id: "opt-honda", label: "Honda" },
          { id: "opt-hyundai", label: "Hyundai" },
        ],
      },
      {
        id: "q-car-years",
        type: "number",
        title: "Years owned?",
        required: true,
      },
    ];

    const carRules: LogicRule[] = [
      {
        id: "r-show-brand",
        combinator: "AND",
        action: "show",
        targetQuestionId: "q-car-brand",
        conditions: [
          {
            id: "c1",
            sourceQuestionId: "q-car-own",
            operator: "equals",
            value: "Yes",
          },
        ],
      },
      {
        id: "r-show-years",
        combinator: "AND",
        action: "show",
        targetQuestionId: "q-car-years",
        conditions: [
          {
            id: "c2",
            sourceQuestionId: "q-car-brand",
            operator: "is_answered",
          },
        ],
      },
    ];

    // 1. Condition false ("No"): dependent required questions are hidden & skipped
    const noAnswers = { "q-car-own": "No" };
    expect(getReachableQuestionIndices(carQuestions, carRules, noAnswers)).toEqual([0]);
    expect(getNextQuestionIndex(carQuestions, carRules, noAnswers, 0)).toBeNull();

    // 2. Condition true ("Yes"): dependent required question is shown
    const yesAnswers = { "q-car-own": "Yes" };
    expect(getReachableQuestionIndices(carQuestions, carRules, yesAnswers)).toEqual([0, 1]);
    expect(getNextQuestionIndex(carQuestions, carRules, yesAnswers, 0)).toBe(1);

    // Visible required question blocks submission if unanswered
    expect(validateQuestionAnswer(carQuestions[1], "")).toBe("This question is required.");

    // 3. Answering Q2 reveals Q3; navigating back preserves answers
    const allYesAnswers = {
      "q-car-own": "Yes",
      "q-car-brand": "opt-toyota",
      "q-car-years": "3",
    };
    expect(getReachableQuestionIndices(carQuestions, carRules, allYesAnswers)).toEqual([
      0, 1, 2,
    ]);
    expect(getPreviousQuestionIndex(carQuestions, carRules, allYesAnswers, 2)).toBe(1);
    expect(getPreviousQuestionIndex(carQuestions, carRules, allYesAnswers, 1)).toBe(0);

    // 4. Changing Q1 back to "No" hides BOTH Q2 and chained Q3 even though Q2 still has a preserved answer
    const changedToNoAnswers = {
      ...allYesAnswers,
      "q-car-own": "No",
    };
    const reachableAfterChange = getReachableQuestionIndices(
      carQuestions,
      carRules,
      changedToNoAnswers
    );
    expect(reachableAfterChange).toEqual([0]);

    const relevant = filterRelevantAnswers(
      carQuestions,
      carRules,
      changedToNoAnswers
    );
    expect(relevant).toEqual({ "q-car-own": "No" });

    const payload = buildSubmissionPayload(
      "form-car",
      reachableAfterChange.map((idx) => carQuestions[idx]),
      relevant
    );
    expect(payload.answers).toEqual([{ questionId: "q-car-own", value: "No" }]);
  });
});
