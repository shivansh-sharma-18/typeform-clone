import { describe, expect, it } from "vitest";
import {
  DEFAULT_THANK_YOU_SCREEN,
  DEFAULT_THEME,
  DEFAULT_WELCOME_SCREEN,
} from "./form-theme";
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type BuilderSnapshot,
} from "./builder-history";

function makeSnapshot(
  title: string,
  questionIds: string[] = ["q-1"]
): BuilderSnapshot {
  return {
    title,
    description: "Form description",
    questions: questionIds.map((id, idx) => ({
      id,
      type: "short_text",
      title: `Question ${idx + 1}`,
      required: false,
    })),
    theme: { ...DEFAULT_THEME },
    welcomeScreen: { ...DEFAULT_WELCOME_SCREEN },
    thankYouScreen: { ...DEFAULT_THANK_YOU_SCREEN },
    logic: [],
  };
}

describe("builder-history", () => {
  it("initializes with empty past and future", () => {
    const initial = makeSnapshot("Initial");
    const history = createHistory(initial);

    expect(history.present).toEqual(initial);
    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
  });

  it("supports undo and redo while preserving IDs", () => {
    const s0 = makeSnapshot("Survey", ["q-alpha"]);
    const s1 = makeSnapshot("Survey v2", ["q-alpha", "q-beta"]);
    const s2 = makeSnapshot("Survey v3", ["q-beta", "q-alpha"]);

    let h = createHistory(s0);
    h = pushHistory(h, s1);
    h = pushHistory(h, s2);

    expect(canUndo(h)).toBe(true);
    expect(h.present.questions.map((q) => q.id)).toEqual(["q-beta", "q-alpha"]);

    // Undo reorder -> restores exact order & IDs
    h = undoHistory(h);
    expect(h.present.title).toBe("Survey v2");
    expect(h.present.questions.map((q) => q.id)).toEqual(["q-alpha", "q-beta"]);
    expect(canRedo(h)).toBe(true);

    // Undo add question -> restores s0
    h = undoHistory(h);
    expect(h.present.title).toBe("Survey");
    expect(h.present.questions.map((q) => q.id)).toEqual(["q-alpha"]);
    expect(canUndo(h)).toBe(false);

    // Redo twice
    h = redoHistory(h);
    expect(h.present.title).toBe("Survey v2");
    h = redoHistory(h);
    expect(h.present.title).toBe("Survey v3");
    expect(h.present.questions.map((q) => q.id)).toEqual(["q-beta", "q-alpha"]);
    expect(canRedo(h)).toBe(false);
  });

  it("clears redo future when a new edit is made after undo", () => {
    let h = createHistory(makeSnapshot("v0"));
    h = pushHistory(h, makeSnapshot("v1"));
    h = pushHistory(h, makeSnapshot("v2"));

    h = undoHistory(h);
    expect(canRedo(h)).toBe(true);

    h = pushHistory(h, makeSnapshot("v1-branched"));
    expect(h.present.title).toBe("v1-branched");
    expect(canRedo(h)).toBe(false);
    expect(h.future).toEqual([]);
  });

  it("ignores no-op updates", () => {
    const s0 = makeSnapshot("Same");
    let h = createHistory(s0);
    h = pushHistory(h, makeSnapshot("Same"));

    expect(h.past).toHaveLength(0);
    expect(canUndo(h)).toBe(false);
  });

  it("bounds past history to maxHistory", () => {
    let h = createHistory(makeSnapshot("step-0"));
    for (let i = 1; i <= 60; i += 1) {
      h = pushHistory(h, makeSnapshot(`step-${i}`), 50);
    }

    expect(h.past).toHaveLength(50);
    expect(h.present.title).toBe("step-60");
    expect(h.past[0].title).toBe("step-10");
  });

  it("supports undo/redo of deletion without mutating snapshots", () => {
    const s0 = makeSnapshot("With Q", ["q-1", "q-2"]);
    const s1 = makeSnapshot("After Delete", ["q-1"]);

    let h = createHistory(s0);
    h = pushHistory(h, s1);

    h = undoHistory(h);
    expect(h.present.questions.map((q) => q.id)).toEqual(["q-1", "q-2"]);

    h = redoHistory(h);
    expect(h.present.questions.map((q) => q.id)).toEqual(["q-1"]);
  });
});
