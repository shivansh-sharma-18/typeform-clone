import { describe, expect, it } from "vitest";
import {
  deleteCustomPageSafe,
  findPageForSelected,
  flattenQuestionsToCustomPages,
  getPageLayoutMode,
  getReachableFormPages,
  initializeCustomPages,
  moveQuestionBetweenPages,
  reorderPagesList,
  resolveActivePageKey,
  resolveFormPages,
} from "@/lib/page-layout";
import {
  filterRelevantAnswers,
  getReachableQuestionIndices,
} from "@/lib/logic-engine";
import { validateQuestionAnswer } from "@/lib/respondent-submission";
import type { LogicRule, PageLayoutConfig, Question } from "@/types/form";

function makeQuestions(): Question[] {
  return [
    {
      id: "q1",
      type: "yes_no",
      title: "Do you own a car?",
      required: true,
    },
    {
      id: "q2",
      type: "multiple_choice",
      title: "Which brand?",
      required: true,
      options: [
        { id: "o1", label: "Toyota" },
        { id: "o2", label: "Honda" },
      ],
    },
    {
      id: "q3",
      type: "short_text",
      title: "Model name",
      required: true,
    },
    {
      id: "q4",
      type: "email",
      title: "Your email",
      required: false,
    },
  ];
}

describe("page-layout", () => {
  it("defaults to one_per_page for legacy forms without pageLayout", () => {
    const questions = makeQuestions();
    expect(getPageLayoutMode(undefined)).toBe("one_per_page");

    const pages = resolveFormPages(questions, undefined);
    expect(pages).toHaveLength(4);
    expect(pages.map((p) => p.questions.map((q) => q.id))).toEqual([
      ["q1"],
      ["q2"],
      ["q3"],
      ["q4"],
    ]);
    expect(pages.map((p) => p.pageKey)).toEqual(["q1", "q2", "q3", "q4"]);
  });

  it("groups all questions into one page in all_in_one mode", () => {
    const questions = makeQuestions();
    const layout: PageLayoutConfig = { mode: "all_in_one", pages: [] };
    const pages = resolveFormPages(questions, layout);

    expect(pages).toHaveLength(1);
    expect(pages[0].id).toBe("page-all");
    expect(pages[0].questions.map((q) => q.id)).toEqual([
      "q1",
      "q2",
      "q3",
      "q4",
    ]);
    expect(
      resolveActivePageKey({ kind: "question", questionId: "q3" }, questions, layout)
    ).toBe("page-all");
  });

  it("supports custom page grouping, moving questions, reordering pages, and safe deletion", () => {
    const questions = makeQuestions();
    const initial = initializeCustomPages(questions);
    expect(initial).toHaveLength(1);
    expect(initial[0].questionIds).toEqual(["q1", "q2", "q3", "q4"]);

    const twoPages = [
      ...initial,
      { id: "page-2", title: "Contact", questionIds: [] },
    ];
    const moved = moveQuestionBetweenPages(twoPages, "q3", "page-2");
    const moved2 = moveQuestionBetweenPages(moved, "q4", "page-2");

    expect(moved2[0].questionIds).toEqual(["q1", "q2"]);
    expect(moved2[1].questionIds).toEqual(["q3", "q4"]);

    // Reorder pages puts Contact first, and flattening updates question order
    const reordered = reorderPagesList(moved2, 1, 0);
    expect(reordered.map((p) => p.id)).toEqual(["page-2", initial[0].id]);

    const flattened = flattenQuestionsToCustomPages(questions, reordered);
    expect(flattened.map((q) => q.id)).toEqual(["q3", "q4", "q1", "q2"]);

    // Safe delete moves questions back to remaining page instead of losing them
    const afterDelete = deleteCustomPageSafe(reordered, "page-2");
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].questionIds).toEqual(["q1", "q2", "q3", "q4"]);

    // Selection resolution finds the right page for either page or question selection
    const resolved = resolveFormPages(questions, {
      mode: "custom",
      pages: moved2,
    });
    expect(
      findPageForSelected(resolved, { kind: "question", questionId: "q4" })?.id
    ).toBe("page-2");
    expect(
      findPageForSelected(resolved, { kind: "page", pageId: "page-2" })?.id
    ).toBe("page-2");
  });

  it("evaluates conditional logic across page boundaries and hides unreachable pages", () => {
    const questions = makeQuestions();
    const layout: PageLayoutConfig = {
      mode: "custom",
      pages: [
        { id: "p1", title: "Car Ownership", questionIds: ["q1"] },
        { id: "p2", title: "Car Details", questionIds: ["q2", "q3"] },
        { id: "p3", title: "Contact", questionIds: ["q4"] },
      ],
    };

    const rules: LogicRule[] = [
      {
        id: "r1",
        targetQuestionId: "q2",
        action: "show",
        combinator: "AND",
        conditions: [
          { id: "c1", sourceQuestionId: "q1", operator: "equals", value: "Yes" },
        ],
      },
      {
        id: "r2",
        targetQuestionId: "q3",
        action: "show",
        combinator: "AND",
        conditions: [
          { id: "c2", sourceQuestionId: "q2", operator: "equals", value: "Toyota" },
        ],
      },
    ];

    // Selecting "No" on q1 hides both q2 and q3, so p2 is skipped completely
    const pagesWhenNo = getReachableFormPages(
      questions,
      rules,
      { q1: "No", q2: "Toyota", q3: "Camry" },
      layout
    );
    expect(pagesWhenNo.map((p) => p.id)).toEqual(["p1", "p3"]);

    // Stale answer on hidden q2 must not keep q3 visible
    const reachableIndices = getReachableQuestionIndices(
      questions,
      rules,
      { q1: "No", q2: "Toyota" }
    );
    expect(reachableIndices).toEqual([0, 3]);
    const effective = filterRelevantAnswers(
      questions,
      rules,
      { q1: "No", q2: "Toyota", q3: "Camry", q4: "a@b.com" }
    );
    expect(effective).toEqual({ q1: "No", q4: "a@b.com" });

    // Selecting "Yes" on q1 + "Toyota" on q2 reveals p2 with both q2 and q3
    const pagesWhenYesToyota = getReachableFormPages(
      questions,
      rules,
      { q1: "Yes", q2: "Toyota" },
      layout
    );
    expect(pagesWhenYesToyota.map((p) => p.id)).toEqual(["p1", "p2", "p3"]);
    expect(pagesWhenYesToyota[1].questions.map((q) => q.id)).toEqual([
      "q2",
      "q3",
    ]);
  });

  it("supports jump_to across pages and validates all visible questions on a page", () => {
    const questions = makeQuestions();
    const layout: PageLayoutConfig = {
      mode: "custom",
      pages: [
        { id: "p1", title: "Step 1", questionIds: ["q1", "q2"] },
        { id: "p2", title: "Step 2", questionIds: ["q3", "q4"] },
      ],
    };

    const rules: LogicRule[] = [
      {
        id: "r-jump",
        targetQuestionId: "q4",
        action: "jump_to",
        combinator: "AND",
        conditions: [
          { id: "c3", sourceQuestionId: "q1", operator: "equals", value: "No" },
        ],
      },
    ];

    const pagesAfterJump = getReachableFormPages(
      questions,
      rules,
      { q1: "No" },
      layout
    );
    expect(pagesAfterJump.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(pagesAfterJump[0].questions.map((q) => q.id)).toEqual(["q1"]);
    expect(pagesAfterJump[1].questions.map((q) => q.id)).toEqual(["q4"]);

    // Validate all visible questions on page 1 when q1 is Yes (both q1 & q2 visible)
    const pagesNoJump = getReachableFormPages(
      questions,
      rules,
      { q1: "Yes" },
      layout
    );
    const errors = pagesNoJump[0].questions
      .map((q) => ({
        id: q.id,
        err: validateQuestionAnswer(q, q.id === "q1" ? "Yes" : ""),
      }))
      .filter((x) => x.err !== null);
    expect(errors).toEqual([{ id: "q2", err: "This question is required." }]);
  });
});
