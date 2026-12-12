import { getReachableQuestionIndices } from "./logic-engine";
import type {
  BuilderSelectedPage,
  FormPageGroup,
  LogicRule,
  PageLayoutConfig,
  PageLayoutMode,
  Question,
} from "@/types/form";

export interface ResolvedFormPage {
  id: string;
  pageKey: string;
  title: string;
  questionIndices: number[];
  questions: Question[];
}

export function getPageLayoutMode(pageLayout?: PageLayoutConfig): PageLayoutMode {
  return pageLayout?.mode ?? "one_per_page";
}

/**
 * Resolves the ordered list of form pages for the given questions and layout config.
 * When `includeEmptyCustom` is true (builder mode), empty custom pages are preserved.
 */
export function resolveFormPages(
  questions: Question[],
  pageLayout?: PageLayoutConfig,
  options: { includeEmptyCustom?: boolean } = {}
): ResolvedFormPage[] {
  const mode = getPageLayoutMode(pageLayout);
  const { includeEmptyCustom = false } = options;

  if (mode === "all_in_one") {
    if (questions.length === 0 && !includeEmptyCustom) return [];
    return [
      {
        id: "page-all",
        pageKey: "page-all",
        title: "All questions",
        questionIndices: questions.map((_, idx) => idx),
        questions: [...questions],
      },
    ];
  }

  if (mode === "custom") {
    const rawPages = pageLayout?.pages ?? [];
    const indexById = new Map<string, number>();
    questions.forEach((q, idx) => indexById.set(q.id, idx));

    const assigned = new Set<string>();
    const resolved: ResolvedFormPage[] = [];

    for (const page of rawPages) {
      const pageIndices: number[] = [];
      const pageQuestions: Question[] = [];
      for (const qId of page.questionIds) {
        if (assigned.has(qId)) continue;
        const idx = indexById.get(qId);
        if (idx === undefined) continue;
        assigned.add(qId);
        pageIndices.push(idx);
        pageQuestions.push(questions[idx]);
      }
      if (pageQuestions.length > 0 || includeEmptyCustom) {
        resolved.push({
          id: page.id,
          pageKey: page.id,
          title: page.title || `Page ${resolved.length + 1}`,
          questionIndices: pageIndices,
          questions: pageQuestions,
        });
      }
    }

    // Attach any unassigned questions safely to the last page (or create Page 1)
    const unassignedIndices: number[] = [];
    const unassignedQuestions: Question[] = [];
    questions.forEach((q, idx) => {
      if (!assigned.has(q.id)) {
        unassignedIndices.push(idx);
        unassignedQuestions.push(q);
      }
    });

    if (unassignedQuestions.length > 0 || (resolved.length === 0 && includeEmptyCustom)) {
      if (resolved.length > 0) {
        const last = resolved[resolved.length - 1];
        last.questionIndices.push(...unassignedIndices);
        last.questions.push(...unassignedQuestions);
      } else {
        resolved.push({
          id: rawPages[0]?.id ?? "page-1",
          pageKey: rawPages[0]?.id ?? "page-1",
          title: rawPages[0]?.title || "Page 1",
          questionIndices: unassignedIndices,
          questions: unassignedQuestions,
        });
      }
    }

    return resolved;
  }

  // Default: one_per_page
  return questions.map((q, idx) => ({
    id: q.id,
    pageKey: q.id,
    title: `Question ${idx + 1}`,
    questionIndices: [idx],
    questions: [q],
  }));
}

/**
 * Computes reachable pages for the respondent flow, filtering out hidden questions
 * and skipping pages that have zero visible/reachable questions.
 */
export function getReachableFormPages(
  questions: Question[],
  rules: LogicRule[],
  answers: Record<string, string>,
  pageLayout?: PageLayoutConfig
): ResolvedFormPage[] {
  const reachableSet = new Set(
    getReachableQuestionIndices(questions, rules, answers)
  );
  const allPages = resolveFormPages(questions, pageLayout, {
    includeEmptyCustom: false,
  });

  const visiblePages: ResolvedFormPage[] = [];
  for (const page of allPages) {
    const visibleIndices: number[] = [];
    const visibleQuestions: Question[] = [];
    page.questionIndices.forEach((qIdx, pos) => {
      if (reachableSet.has(qIdx)) {
        visibleIndices.push(qIdx);
        visibleQuestions.push(page.questions[pos]);
      }
    });
    if (visibleQuestions.length > 0) {
      visiblePages.push({
        ...page,
        questionIndices: visibleIndices,
        questions: visibleQuestions,
      });
    }
  }

  return visiblePages;
}

export function findPageForSelected(
  pages: ResolvedFormPage[],
  selectedPage: BuilderSelectedPage | null
): ResolvedFormPage | null {
  if (!selectedPage) return pages[0] ?? null;
  if (selectedPage.kind === "page") {
    return pages.find((p) => p.id === selectedPage.pageId) ?? pages[0] ?? null;
  }
  if (selectedPage.kind === "question") {
    return (
      pages.find((p) =>
        p.questions.some((q) => q.id === selectedPage.questionId)
      ) ??
      pages[0] ??
      null
    );
  }
  return null;
}

export function resolveActivePageKey(
  selectedPage: BuilderSelectedPage | null,
  questions: Question[],
  pageLayout?: PageLayoutConfig
): string {
  if (!selectedPage) {
    const pages = resolveFormPages(questions, pageLayout, {
      includeEmptyCustom: true,
    });
    return pages[0]?.pageKey ?? "welcome";
  }
  if (selectedPage.kind === "welcome" || selectedPage.kind === "thank_you") {
    return selectedPage.kind;
  }
  const pages = resolveFormPages(questions, pageLayout, {
    includeEmptyCustom: true,
  });
  const matched = findPageForSelected(pages, selectedPage);
  return matched?.pageKey ?? (selectedPage.kind === "page" ? selectedPage.pageId : selectedPage.questionId);
}

export function initializeCustomPages(
  questions: Question[],
  existing?: PageLayoutConfig
): FormPageGroup[] {
  if (existing?.pages && existing.pages.length > 0) {
    return resolveFormPages(
      questions,
      { mode: "custom", pages: existing.pages },
      { includeEmptyCustom: true }
    ).map((p) => ({
      id: p.id,
      title: p.title,
      questionIds: p.questions.map((q) => q.id),
    }));
  }
  return [
    {
      id: `page-${crypto.randomUUID().slice(0, 8)}`,
      title: "Page 1",
      questionIds: questions.map((q) => q.id),
    },
  ];
}

export function flattenQuestionsToCustomPages(
  questions: Question[],
  pages: FormPageGroup[]
): Question[] {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ordered: Question[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    for (const qId of page.questionIds) {
      if (seen.has(qId)) continue;
      const q = byId.get(qId);
      if (q) {
        seen.add(qId);
        ordered.push(q);
      }
    }
  }
  for (const q of questions) {
    if (!seen.has(q.id)) {
      ordered.push(q);
    }
  }
  return ordered;
}

export function moveQuestionBetweenPages(
  pages: FormPageGroup[],
  questionId: string,
  targetPageId: string,
  targetIndex?: number
): FormPageGroup[] {
  const withoutQuestion = pages.map((page) => ({
    ...page,
    questionIds: page.questionIds.filter((id) => id !== questionId),
  }));

  return withoutQuestion.map((page) => {
    if (page.id !== targetPageId) return page;
    const nextIds = [...page.questionIds];
    const insertAt =
      targetIndex !== undefined
        ? Math.max(0, Math.min(targetIndex, nextIds.length))
        : nextIds.length;
    nextIds.splice(insertAt, 0, questionId);
    return { ...page, questionIds: nextIds };
  });
}

export function reorderPagesList(
  pages: FormPageGroup[],
  fromIndex: number,
  toIndex: number
): FormPageGroup[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= pages.length ||
    toIndex >= pages.length ||
    fromIndex === toIndex
  ) {
    return pages;
  }
  const next = [...pages];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function deleteCustomPageSafe(
  pages: FormPageGroup[],
  pageIdToDelete: string
): FormPageGroup[] {
  if (pages.length <= 1) return pages;
  const idx = pages.findIndex((p) => p.id === pageIdToDelete);
  if (idx === -1) return pages;

  const orphanedIds = pages[idx].questionIds;
  const remaining = pages.filter((p) => p.id !== pageIdToDelete);
  const recipientIdx = Math.min(idx, remaining.length - 1);

  return remaining.map((page, i) =>
    i === recipientIdx
      ? { ...page, questionIds: [...page.questionIds, ...orphanedIds] }
      : page
  );
}
