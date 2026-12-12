import type {
  FormTheme,
  LogicRule,
  Question,
  ThankYouScreenConfig,
  WelcomeScreenConfig,
} from "@/types/form";

export const DEFAULT_MAX_HISTORY = 50;

export interface BuilderSnapshot {
  title: string;
  description: string;
  questions: Question[];
  theme: FormTheme;
  welcomeScreen: WelcomeScreenConfig;
  thankYouScreen: ThankYouScreenConfig;
  logic: LogicRule[];
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function cloneQuestion(question: Question): Question {
  return {
    ...question,
    options: question.options?.map((opt) => ({ ...opt })),
    ratingConfig: question.ratingConfig
      ? { ...question.ratingConfig }
      : undefined,
  };
}

export function cloneLogicRule(rule: LogicRule): LogicRule {
  return {
    ...rule,
    conditions: rule.conditions.map((c) => ({ ...c })),
  };
}

export function cloneSnapshot(snapshot: BuilderSnapshot): BuilderSnapshot {
  return {
    title: snapshot.title,
    description: snapshot.description,
    questions: snapshot.questions.map(cloneQuestion),
    theme: { ...snapshot.theme },
    welcomeScreen: { ...snapshot.welcomeScreen },
    thankYouScreen: { ...snapshot.thankYouScreen },
    logic: snapshot.logic.map(cloneLogicRule),
  };
}

export function areSnapshotsEqual(
  a: BuilderSnapshot,
  b: BuilderSnapshot
): boolean {
  if (a.title !== b.title || a.description !== b.description) {
    return false;
  }
  return (
    JSON.stringify(a.questions) === JSON.stringify(b.questions) &&
    JSON.stringify(a.theme) === JSON.stringify(b.theme) &&
    JSON.stringify(a.welcomeScreen) === JSON.stringify(b.welcomeScreen) &&
    JSON.stringify(a.thankYouScreen) === JSON.stringify(b.thankYouScreen) &&
    JSON.stringify(a.logic) === JSON.stringify(b.logic)
  );
}

export function createHistory<T>(initialPresent: T): HistoryState<T> {
  return {
    past: [],
    present: initialPresent,
    future: [],
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}

/**
 * Records a new snapshot in history, clearing any discarded redo future
 * and bounding `past` to `maxHistory` entries. Ignores no-op updates.
 */
export function pushHistory(
  state: HistoryState<BuilderSnapshot>,
  nextPresent: BuilderSnapshot,
  maxHistory = DEFAULT_MAX_HISTORY
): HistoryState<BuilderSnapshot> {
  if (areSnapshotsEqual(state.present, nextPresent)) {
    return state;
  }

  const nextPast = [...state.past, state.present];
  const boundedPast =
    nextPast.length > maxHistory
      ? nextPast.slice(nextPast.length - maxHistory)
      : nextPast;

  return {
    past: boundedPast,
    present: cloneSnapshot(nextPresent),
    future: [],
  };
}

export function undoHistory(
  state: HistoryState<BuilderSnapshot>
): HistoryState<BuilderSnapshot> {
  if (state.past.length === 0) {
    return state;
  }

  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);

  return {
    past: nextPast,
    present: cloneSnapshot(previous),
    future: [state.present, ...state.future],
  };
}

export function redoHistory(
  state: HistoryState<BuilderSnapshot>
): HistoryState<BuilderSnapshot> {
  if (state.future.length === 0) {
    return state;
  }

  const [next, ...restFuture] = state.future;

  return {
    past: [...state.past, state.present],
    present: cloneSnapshot(next),
    future: restFuture,
  };
}
