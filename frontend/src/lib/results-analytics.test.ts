import { describe, expect, it } from "vitest";
import {
  TEXT_ANSWER_PREVIEW_LIMIT,
  buildVersionAwareQuestionGroups,
  computeCompletionMetrics,
  computeNumberStats,
  computeRatingStats,
  countReachableResponsesForQuestion,
  filterResponsesByDateRange,
  formatDurationSeconds,
  formatResponseTimestamp,
  getQuestionAnswerValues,
  getResponseCompletionStatus,
  parseIsoTimestamp,
} from "./results-analytics";
import type { FormResponse, LogicRule, Question } from "../types/form";

describe("results-analytics", () => {
  it("parseIsoTimestamp preserves Z, explicit offsets, and treats naive strings as UTC", () => {
    const withZ = parseIsoTimestamp("2026-12-12T12:25:58.192643Z");
    const naiveT = parseIsoTimestamp("2026-12-12T12:25:58.192643");
    const naiveSpace = parseIsoTimestamp("2026-12-12 12:25:58.192643");
    const withOffset = parseIsoTimestamp("2026-12-12T17:55:58.192643+05:30");

    expect(withZ.getTime()).toBe(naiveT.getTime());
    expect(withZ.getTime()).toBe(naiveSpace.getTime());
    expect(withZ.getTime()).toBe(withOffset.getTime());
  });

  it("formatResponseTimestamp converts UTC timestamp to Asia/Kolkata accurately", () => {
    const formattedZ = formatResponseTimestamp(
      "2026-12-12T12:25:58.192643Z",
      "Asia/Kolkata"
    );
    const formattedNaive = formatResponseTimestamp(
      "2026-12-12T12:25:58.192643",
      "Asia/Kolkata"
    );

    expect(formattedZ).toBe("Dec 12, 2026, 5:55 PM");
    expect(formattedNaive).toBe("Dec 12, 2026, 5:55 PM");
  });

  it("computeNumberStats and computeRatingStats handle empty and skipped answers safely", () => {
    const numQuestion: Question = {
      id: "q-num",
      type: "number",
      title: "Team size",
      required: false,
    };
    const ratingQuestion: Question = {
      id: "q-rate",
      type: "rating",
      title: "Score",
      required: false,
      ratingConfig: { min: 1, max: 5, minLabel: "Low", maxLabel: "High" },
    };
    const responses: FormResponse[] = [
      {
        id: "r1",
        formId: "f1",
        answers: [
          { questionId: "q-num", value: 10 },
          { questionId: "q-rate", value: null },
        ],
        submittedAt: "2026-12-12T12:00:00Z",
      },
      {
        id: "r2",
        formId: "f1",
        answers: [
          { questionId: "q-num", value: 20 },
          { questionId: "q-rate", value: 5 },
        ],
        submittedAt: "2026-12-12T12:05:00Z",
      },
    ];

    expect(computeNumberStats(numQuestion, [])).toEqual({
      count: 0,
      average: null,
      min: null,
      max: null,
    });
    expect(computeNumberStats(numQuestion, responses)).toEqual({
      count: 2,
      average: 15,
      min: 10,
      max: 20,
    });

    const ratingStats = computeRatingStats(ratingQuestion, responses);
    expect(ratingStats.count).toBe(1);
    expect(ratingStats.average).toBe(5);
    expect(ratingStats.distribution).toHaveLength(5);
    expect(ratingStats.distribution[4].percentage).toBe(100);
  });

  it("computeCompletionMetrics, formatDurationSeconds, and filterResponsesByDateRange work accurately", () => {
    const questions: Question[] = [
      { id: "q1", type: "short_text", title: "Q1", required: true },
      { id: "q2", type: "short_text", title: "Q2", required: false },
    ];
    const responses: FormResponse[] = [
      {
        id: "r1",
        formId: "f1",
        answers: [
          { questionId: "q1", value: "A" },
          { questionId: "q2", value: "B" },
        ],
        submittedAt: "2026-12-10T10:00:00Z",
        durationSeconds: 30,
      },
      {
        id: "r2",
        formId: "f1",
        answers: [{ questionId: "q1", value: "C" }],
        submittedAt: "2026-12-12T10:00:00Z",
        durationSeconds: null,
      },
    ];

    expect(computeCompletionMetrics(questions, [])).toEqual({
      averageCompletionRate: null,
      averageDurationSeconds: null,
    });
    expect(computeCompletionMetrics(questions, responses)).toEqual({
      averageCompletionRate: 75,
      averageDurationSeconds: 30,
    });
    expect(formatDurationSeconds(null)).toBe("—");
    expect(formatDurationSeconds(45)).toBe("45s");
    expect(formatDurationSeconds(125)).toBe("2m 5s");

    expect(
      filterResponsesByDateRange(responses, "2026-12-11", "2026-12-12").map(
        (r) => r.id
      )
    ).toEqual(["r2"]);
  });

  it("enforces 3-answer preview limit constant and conditional logic denominators", () => {
    expect(TEXT_ANSWER_PREVIEW_LIMIT).toBe(3);

    const questions: Question[] = [
      { id: "q1", type: "yes_no", title: "Dev?", required: true },
      { id: "q2", type: "short_text", title: "Language", required: true },
    ];
    const logic: LogicRule[] = [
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
    const responses: FormResponse[] = [
      {
        id: "r1",
        formId: "f1",
        answers: [
          { questionId: "q1", value: "No" },
          { questionId: "q2", value: "Hidden stale" },
        ],
        submittedAt: "2026-12-12T10:00:00Z",
      },
      {
        id: "r2",
        formId: "f1",
        answers: [
          { questionId: "q1", value: "Yes" },
          { questionId: "q2", value: "TypeScript" },
        ],
        submittedAt: "2026-12-12T10:05:00Z",
      },
    ];

    // q2 is only reachable for r2 (1 response), and hidden answer in r1 is excluded
    expect(
      countReachableResponsesForQuestion("q2", questions, logic, responses)
    ).toBe(1);
    expect(
      getQuestionAnswerValues(responses, "q2", questions, logic).map(
        (v) => v.value
      )
    ).toEqual(["TypeScript"]);
    expect(getResponseCompletionStatus(responses[0], questions, logic)).toBe(
      "Complete"
    );
    expect(getResponseCompletionStatus(responses[1], questions, logic)).toBe(
      "Complete"
    );
  });

  it("builds version-aware groups for deleted questions, changed titles, and changed options", () => {
    const v1Questions = [
      {
        id: "q1",
        type: "short_text" as const,
        title: "Original title",
        required: true,
      },
      {
        id: "q2",
        type: "multiple_choice" as const,
        title: "Favorite color",
        required: true,
        options: [
          { id: "opt-a", label: "Crimson" },
          { id: "opt-b", label: "Cobalt" },
        ],
      },
      {
        id: "q-deleted",
        type: "short_text" as const,
        title: "Legacy feedback",
        required: false,
      },
    ];

    const v2Questions = [
      {
        id: "q1",
        type: "short_text" as const,
        title: "Updated title",
        required: true,
      },
      {
        id: "q2",
        type: "multiple_choice" as const,
        title: "Favorite color",
        required: true,
        options: [
          { id: "opt-a", label: "Red" },
          { id: "opt-b", label: "Blue" },
        ],
      },
    ];

    const responses = [
      {
        id: "r1",
        formId: "form-1",
        versionId: "ver-1",
        versionNumber: 1,
        versionQuestions: v1Questions,
        versionLogic: [],
        answers: [
          { questionId: "q1", value: "Alice" },
          { questionId: "q2", value: "opt-a" },
          { questionId: "q-deleted", value: "Great v1" },
        ],
        submittedAt: "2026-04-01T10:00:00Z",
      },
      {
        id: "r2",
        formId: "form-1",
        versionId: "ver-2",
        versionNumber: 2,
        versionQuestions: v2Questions,
        versionLogic: [],
        answers: [
          { questionId: "q1", value: "Bob" },
          { questionId: "q2", value: "opt-a" },
        ],
        submittedAt: "2026-04-02T10:00:00Z",
      },
    ];

    const groups = buildVersionAwareQuestionGroups(v2Questions, [], responses);

    const q1Groups = groups.filter((g) => g.question.id === "q1");
    expect(q1Groups).toHaveLength(2);
    expect(q1Groups.every((g) => g.hasMultipleVersions)).toBe(true);
    expect(q1Groups.map((g) => g.question.title)).toEqual([
      "Updated title",
      "Original title",
    ]);
    expect(q1Groups[0].applicableResponses.map((r) => r.id)).toEqual(["r2"]);
    expect(q1Groups[1].applicableResponses.map((r) => r.id)).toEqual(["r1"]);

    const q2Groups = groups.filter((g) => g.question.id === "q2");
    expect(q2Groups).toHaveLength(2);
    expect(q2Groups[0].question.options?.[0].label).toBe("Red");
    expect(q2Groups[1].question.options?.[0].label).toBe("Crimson");

    const deletedGroup = groups.find((g) => g.question.id === "q-deleted");
    expect(deletedGroup).toBeDefined();
    expect(deletedGroup?.isHistoricalOnly).toBe(true);
    expect(deletedGroup?.versionNumbers).toEqual([1]);
    expect(deletedGroup?.applicableResponses.map((r) => r.id)).toEqual(["r1"]);
  });

  it("excludes respondents who never encountered a question due to versioned conditional logic", () => {
    const v1Questions = [
      {
        id: "q1",
        type: "yes_no" as const,
        title: "Need follow-up?",
        required: true,
      },
      {
        id: "q2",
        type: "short_text" as const,
        title: "Follow-up details",
        required: false,
      },
    ];

    const v1Logic = [
      {
        id: "rule-1",
        action: "show" as const,
        targetQuestionId: "q2",
        combinator: "AND" as const,
        conditions: [
          {
            id: "cond-1",
            sourceQuestionId: "q1",
            operator: "equals" as const,
            value: "Yes",
          },
        ],
      },
    ];

    const responses = [
      {
        id: "r1",
        formId: "form-1",
        versionId: "ver-1",
        versionNumber: 1,
        versionQuestions: v1Questions,
        versionLogic: v1Logic,
        answers: [{ questionId: "q1", value: "No" }],
        submittedAt: "2026-04-01T10:00:00Z",
      },
      {
        id: "r2",
        formId: "form-1",
        versionId: "ver-1",
        versionNumber: 1,
        versionQuestions: v1Questions,
        versionLogic: v1Logic,
        answers: [
          { questionId: "q1", value: "Yes" },
          { questionId: "q2", value: "Call me" },
        ],
        submittedAt: "2026-04-01T11:00:00Z",
      },
      {
        id: "r3",
        formId: "form-1",
        versionId: "ver-2",
        versionNumber: 2,
        versionQuestions: v1Questions,
        versionLogic: [],
        answers: [{ questionId: "q1", value: "No" }],
        submittedAt: "2026-04-02T10:00:00Z",
      },
    ];

    const groups = buildVersionAwareQuestionGroups(v1Questions, [], responses);
    const q2Group = groups.find((g) => g.question.id === "q2");
    expect(q2Group).toBeDefined();
    // r1 did not encounter q2 under v1Logic; r2 encountered q2 under v1Logic; r3 encountered q2 under v2 (no logic)
    expect(q2Group?.applicableResponses.map((r) => r.id)).toEqual(["r2", "r3"]);
  });
});
