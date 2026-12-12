"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ListOrdered } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useForms } from "@/components/providers/forms-provider";
import {
  areSnapshotsEqual,
  canRedo,
  canUndo,
  cloneSnapshot,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type BuilderSnapshot,
  type HistoryState,
} from "@/lib/builder-history";
import {
  DEFAULT_THANK_YOU_SCREEN,
  DEFAULT_THEME,
  DEFAULT_WELCOME_SCREEN,
  THEME_PRESETS,
} from "@/lib/form-theme";
import {
  deleteCustomPageSafe,
  flattenQuestionsToCustomPages,
  getPageLayoutMode,
  initializeCustomPages,
  moveQuestionBetweenPages,
  reorderPagesList,
} from "@/lib/page-layout";
import { cn } from "@/lib/utils";
import type {
  BuilderSelectedPage,
  FormPageGroup,
  FormStatus,
  FormSummary,
  FormTheme,
  LogicRule,
  PageLayoutMode,
  Question,
  QuestionOption,
  QuestionType,
  RatingConfig,
  ThankYouScreenConfig,
  ThemePreset,
  WelcomeScreenConfig,
} from "@/types/form";
import {
  BuilderHeader,
  type BuilderSection,
  type SaveStatus,
} from "./builder-header";
import { FormPreview } from "./form-preview";
import { LogicEditor } from "./logic-editor";
import { QuestionEditor } from "./question-editor";
import { QuestionListSidebar } from "./question-list-sidebar";
import { AddQuestionModal, DeleteQuestionModal } from "./question-modals";
import { QuestionSettingsSidebar } from "./question-settings-sidebar";
import {
  QUESTION_TYPE_META,
  createQuestionFromType,
  duplicateQuestion,
} from "./question-type-meta";
import { ThemeEditor } from "./theme-editor";

export interface FormBuilderProps {
  initialForm: FormSummary;
}

const HISTORY_GROUP_DELAY_MS = 500;
const AUTOSAVE_DELAY_MS = 400;

export function FormBuilder({ initialForm }: FormBuilderProps) {
  const router = useRouter();
  const { saveForm, publishForm, unpublishForm } = useForms();

  const initialSnapshot = useMemo<BuilderSnapshot>(
    () =>
      cloneSnapshot({
        title: initialForm.title,
        description: initialForm.description ?? "",
        questions: initialForm.questions,
        theme: initialForm.theme ?? DEFAULT_THEME,
        welcomeScreen: initialForm.welcomeScreen ?? DEFAULT_WELCOME_SCREEN,
        thankYouScreen: initialForm.thankYouScreen ?? DEFAULT_THANK_YOU_SCREEN,
        logic: initialForm.logic ?? [],
      }),
    [initialForm]
  );

  const [history, setHistory] = useState<HistoryState<BuilderSnapshot>>(() =>
    createHistory(initialSnapshot)
  );
  const [draftSnapshot, setDraftSnapshot] =
    useState<BuilderSnapshot>(initialSnapshot);

  const [status, setStatus] = useState<FormStatus>(initialForm.status);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(
    Boolean(initialForm.hasUnpublishedChanges)
  );
  const [isUnpublishModalOpen, setIsUnpublishModalOpen] = useState(false);
  const [isPublishChangesModalOpen, setIsPublishChangesModalOpen] =
    useState(false);
  const [activeSection, setActiveSection] =
    useState<BuilderSection>("questions");
  const [selectedPage, setSelectedPage] = useState<BuilderSelectedPage>(() =>
    initialForm.questions[0]?.id
      ? { kind: "question", questionId: initialForm.questions[0].id }
      : { kind: "welcome" }
  );

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isMobileOutlineOpen, setIsMobileOutlineOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"editor" | "settings">(
    "editor"
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(
    null
  );

  const historyRef = useRef(history);
  const draftRef = useRef(draftSnapshot);

  useEffect(() => {
    historyRef.current = history;
    draftRef.current = draftSnapshot;
  }, [history, draftSnapshot]);

  const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSequenceRef = useRef(0);
  const dirtyRef = useRef(false);

  const runSaveNow = useCallback(
    async (snapshot: BuilderSnapshot): Promise<boolean> => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      const seq = ++saveSequenceRef.current;
      setSaveStatus("saving");

      try {
        const saved = await saveForm(initialForm.id, {
          title: snapshot.title.trim() || "Untitled form",
          description: snapshot.description.trim() || null,
          questions: snapshot.questions,
          theme: snapshot.theme,
          welcomeScreen: snapshot.welcomeScreen,
          thankYouScreen: snapshot.thankYouScreen,
          logic: snapshot.logic,
        });
        if (seq === saveSequenceRef.current) {
          dirtyRef.current = false;
          setSaveStatus("saved");
          setHasUnpublishedChanges(Boolean(saved.hasUnpublishedChanges));
        }
        return true;
      } catch (err) {
        if (seq === saveSequenceRef.current) {
          dirtyRef.current = true;
          setSaveStatus("error");
          toast.error(
            err instanceof Error ? err.message : "Failed to save changes."
          );
        }
        return false;
      }
    },
    [initialForm.id, saveForm]
  );

  const scheduleSave = useCallback(
    (snapshot: BuilderSnapshot, immediate = false) => {
      dirtyRef.current = true;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      if (immediate) {
        void runSaveNow(snapshot);
      } else {
        setSaveStatus("unsaved");
        saveTimerRef.current = setTimeout(() => {
          void runSaveNow(snapshot);
        }, AUTOSAVE_DELAY_MS);
      }
    },
    [runSaveNow]
  );

  const flushPendingHistory = useCallback((): HistoryState<BuilderSnapshot> => {
    if (historyTimerRef.current) {
      clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }

    const currentHistory = historyRef.current;
    const currentDraft = draftRef.current;
    if (!areSnapshotsEqual(currentHistory.present, currentDraft)) {
      const nextHistory = pushHistory(currentHistory, currentDraft);
      historyRef.current = nextHistory;
      setHistory(nextHistory);
      return nextHistory;
    }
    return currentHistory;
  }, []);

  const applyStructuralChange = useCallback(
    (updater: (prev: BuilderSnapshot) => BuilderSnapshot) => {
      const baseHistory = flushPendingHistory();
      const nextSnapshot = updater(baseHistory.present);
      const nextHistory = pushHistory(baseHistory, nextSnapshot);

      historyRef.current = nextHistory;
      draftRef.current = nextHistory.present;
      setHistory(nextHistory);
      setDraftSnapshot(nextHistory.present);
      scheduleSave(nextHistory.present, true);
    },
    [flushPendingHistory, scheduleSave]
  );

  const applyTextChange = useCallback(
    (updater: (prev: BuilderSnapshot) => BuilderSnapshot) => {
      const nextDraft = updater(draftRef.current);
      draftRef.current = nextDraft;
      setDraftSnapshot(nextDraft);
      scheduleSave(nextDraft, false);

      if (historyTimerRef.current) {
        clearTimeout(historyTimerRef.current);
      }
      historyTimerRef.current = setTimeout(() => {
        historyTimerRef.current = null;
        const nextHistory = pushHistory(historyRef.current, draftRef.current);
        historyRef.current = nextHistory;
        setHistory(nextHistory);
      }, HISTORY_GROUP_DELAY_MS);
    },
    [scheduleSave]
  );

  const reconcileSelection = useCallback((nextQuestions: Question[]) => {
    setSelectedPage((prev) => {
      if (
        prev.kind === "welcome" ||
        prev.kind === "thank_you" ||
        prev.kind === "page"
      ) {
        return prev;
      }
      if (nextQuestions.some((q) => q.id === prev.questionId)) {
        return prev;
      }
      return nextQuestions[0]?.id
        ? { kind: "question", questionId: nextQuestions[0].id }
        : { kind: "welcome" };
    });
  }, []);

  const handleUndo = useCallback(() => {
    const baseHistory = flushPendingHistory();
    if (!canUndo(baseHistory)) return;

    const nextHistory = undoHistory(baseHistory);
    historyRef.current = nextHistory;
    draftRef.current = nextHistory.present;
    setHistory(nextHistory);
    setDraftSnapshot(nextHistory.present);
    reconcileSelection(nextHistory.present.questions);
    scheduleSave(nextHistory.present, true);
  }, [flushPendingHistory, reconcileSelection, scheduleSave]);

  const handleRedo = useCallback(() => {
    const baseHistory = flushPendingHistory();
    if (!canRedo(baseHistory)) return;

    const nextHistory = redoHistory(baseHistory);
    historyRef.current = nextHistory;
    draftRef.current = nextHistory.present;
    setHistory(nextHistory);
    setDraftSnapshot(nextHistory.present);
    reconcileSelection(nextHistory.present.questions);
    scheduleSave(nextHistory.present, true);
  }, [flushPendingHistory, reconcileSelection, scheduleSave]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isPreviewMode) return;
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName ?? "";
      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      const isMod = event.metaKey || event.ctrlKey;
      if (!isMod) return;

      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      } else if (
        (key === "z" && event.shiftKey) ||
        (key === "y" && !event.metaKey)
      ) {
        event.preventDefault();
        handleRedo();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleRedo, handleUndo, isPreviewMode]);

  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (
        dirtyRef.current ||
        saveStatus === "unsaved" ||
        saveStatus === "saving" ||
        saveStatus === "error"
      ) {
        event.preventDefault();
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [saveStatus]);

  useEffect(() => {
    return () => {
      if (historyTimerRef.current) {
        clearTimeout(historyTimerRef.current);
      }
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        if (dirtyRef.current) {
          const snap = draftRef.current;
          void saveForm(initialForm.id, {
            title: snap.title.trim() || "Untitled form",
            description: snap.description.trim() || null,
            questions: snap.questions,
            theme: snap.theme,
            welcomeScreen: snap.welcomeScreen,
            thankYouScreen: snap.thankYouScreen,
            logic: snap.logic,
          });
        }
      }
    };
  }, [initialForm.id, saveForm]);

  const handleNavigate = useCallback(
    async (href: string) => {
      flushPendingHistory();
      if (
        dirtyRef.current ||
        saveStatus === "unsaved" ||
        saveStatus === "saving" ||
        saveStatus === "error"
      ) {
        const ok = await runSaveNow(draftRef.current);
        if (!ok) {
          const confirmed = window.confirm(
            "Your latest changes could not be saved. Leave anyway?"
          );
          if (!confirmed) return;
        }
      }
      router.push(href);
    },
    [flushPendingHistory, router, runSaveNow, saveStatus]
  );

  const questions = draftSnapshot.questions;

  const selectedIndex = useMemo(() => {
    if (selectedPage.kind !== "question") return -1;
    return questions.findIndex((q) => q.id === selectedPage.questionId);
  }, [questions, selectedPage]);

  const selectedQuestion =
    selectedIndex >= 0 ? questions[selectedIndex] : null;

  const deleteQuestionNumber = useMemo(() => {
    if (!questionToDelete) return null;
    const idx = questions.findIndex((q) => q.id === questionToDelete.id);
    return idx >= 0 ? idx + 1 : null;
  }, [questions, questionToDelete]);

  function handleAddQuestion(type: QuestionType) {
    const newQuestion = createQuestionFromType(type);
    applyStructuralChange((prev) => {
      const mode = getPageLayoutMode(prev.theme.pageLayout);
      if (mode !== "custom") {
        return {
          ...prev,
          questions: [...prev.questions, newQuestion],
        };
      }

      const existingPages =
        prev.theme.pageLayout?.pages && prev.theme.pageLayout.pages.length > 0
          ? prev.theme.pageLayout.pages
          : initializeCustomPages(prev.questions);

      let targetIdx = existingPages.length - 1;
      if (selectedPage.kind === "page") {
        const found = existingPages.findIndex(
          (p) => p.id === selectedPage.pageId
        );
        if (found >= 0) targetIdx = found;
      } else if (selectedPage.kind === "question") {
        const found = existingPages.findIndex((p) =>
          p.questionIds.includes(selectedPage.questionId)
        );
        if (found >= 0) targetIdx = found;
      }

      const nextPages = existingPages.map((p, idx) =>
        idx === targetIdx
          ? { ...p, questionIds: [...p.questionIds, newQuestion.id] }
          : p
      );
      const allQuestions = [...prev.questions, newQuestion];
      return {
        ...prev,
        questions: flattenQuestionsToCustomPages(allQuestions, nextPages),
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode: "custom",
            pages: nextPages,
          },
        },
      };
    });
    setSelectedPage({ kind: "question", questionId: newQuestion.id });
    setIsAddModalOpen(false);
    toast.success(`Added ${QUESTION_TYPE_META[type].label} question`);
  }

  function handleDuplicateQuestion(questionId: string) {
    const sourceIndex = questions.findIndex((q) => q.id === questionId);
    if (sourceIndex === -1) return;

    const copy = duplicateQuestion(questions[sourceIndex]);
    applyStructuralChange((prev) => {
      const idx = prev.questions.findIndex((q) => q.id === questionId);
      if (idx === -1) return prev;
      const nextQuestions = [...prev.questions];
      nextQuestions.splice(idx + 1, 0, copy);

      if (
        getPageLayoutMode(prev.theme.pageLayout) === "custom" &&
        prev.theme.pageLayout?.pages
      ) {
        const nextPages = prev.theme.pageLayout.pages.map((p) => {
          const qIdx = p.questionIds.indexOf(questionId);
          if (qIdx === -1) return p;
          const nextIds = [...p.questionIds];
          nextIds.splice(qIdx + 1, 0, copy.id);
          return { ...p, questionIds: nextIds };
        });
        return {
          ...prev,
          questions: flattenQuestionsToCustomPages(nextQuestions, nextPages),
          theme: {
            ...prev.theme,
            pageLayout: {
              ...prev.theme.pageLayout,
              mode: "custom",
              pages: nextPages,
            },
          },
        };
      }

      return { ...prev, questions: nextQuestions };
    });
    setSelectedPage({ kind: "question", questionId: copy.id });
    toast.success("Question duplicated");
  }

  function handleConfirmDelete(questionId: string) {
    const deletedIndex = questions.findIndex((q) => q.id === questionId);
    if (deletedIndex === -1) {
      setQuestionToDelete(null);
      return;
    }

    const nextQuestions = questions.filter((q) => q.id !== questionId);
    applyStructuralChange((prev) => {
      const remaining = prev.questions.filter((q) => q.id !== questionId);
      if (prev.theme.pageLayout?.pages) {
        const nextPages = prev.theme.pageLayout.pages.map((p) => ({
          ...p,
          questionIds: p.questionIds.filter((id) => id !== questionId),
        }));
        return {
          ...prev,
          questions: remaining,
          theme: {
            ...prev.theme,
            pageLayout: {
              ...prev.theme.pageLayout,
              mode: getPageLayoutMode(prev.theme.pageLayout),
              pages: nextPages,
            },
          },
        };
      }
      return {
        ...prev,
        questions: remaining,
      };
    });
    setQuestionToDelete(null);

    if (
      selectedPage.kind === "question" &&
      selectedPage.questionId === questionId
    ) {
      if (nextQuestions.length === 0) {
        setSelectedPage({ kind: "welcome" });
      } else {
        const neighborIndex = Math.min(deletedIndex, nextQuestions.length - 1);
        setSelectedPage({
          kind: "question",
          questionId: nextQuestions[neighborIndex].id,
        });
      }
    }

    toast.success("Question deleted");
  }

  function handleReorderQuestions(fromIndex: number, toIndex: number) {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= questions.length ||
      toIndex >= questions.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    applyStructuralChange((prev) => {
      const nextQuestions = [...prev.questions];
      const [moved] = nextQuestions.splice(fromIndex, 1);
      nextQuestions.splice(toIndex, 0, moved);

      if (
        getPageLayoutMode(prev.theme.pageLayout) === "custom" &&
        prev.theme.pageLayout?.pages
      ) {
        const orderedIds = nextQuestions.map((q) => q.id);
        const nextPages = prev.theme.pageLayout.pages.map((p) => {
          const memberSet = new Set(p.questionIds);
          return {
            ...p,
            questionIds: orderedIds.filter((id) => memberSet.has(id)),
          };
        });
        return {
          ...prev,
          questions: flattenQuestionsToCustomPages(nextQuestions, nextPages),
          theme: {
            ...prev.theme,
            pageLayout: {
              ...prev.theme.pageLayout,
              mode: "custom",
              pages: nextPages,
            },
          },
        };
      }

      return { ...prev, questions: nextQuestions };
    });
  }

  function handleChangeLayoutMode(mode: PageLayoutMode) {
    applyStructuralChange((prev) => {
      let nextPages: FormPageGroup[] = prev.theme.pageLayout?.pages ?? [];
      if (mode === "custom") {
        if (!nextPages || nextPages.length === 0) {
          nextPages = initializeCustomPages(prev.questions);
        } else {
          // Ensure any questions not assigned to a page are appended to the last page
          const assigned = new Set(nextPages.flatMap((p) => p.questionIds));
          const unassigned = prev.questions
            .filter((q) => !assigned.has(q.id))
            .map((q) => q.id);
          if (unassigned.length > 0) {
            nextPages = nextPages.map((p, idx) =>
              idx === nextPages!.length - 1
                ? { ...p, questionIds: [...p.questionIds, ...unassigned] }
                : p
            );
          }
        }
      }

      return {
        ...prev,
        questions:
          mode === "custom" && nextPages
            ? flattenQuestionsToCustomPages(prev.questions, nextPages)
            : prev.questions,
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode,
            pages: nextPages,
          },
        },
      };
    });

    if (mode === "one_per_page" && selectedPage.kind === "page") {
      setSelectedPage(
        questions[0]
          ? { kind: "question", questionId: questions[0].id }
          : { kind: "welcome" }
      );
    }
  }

  function handleAddCustomPage() {
    const existingCount = draftSnapshot.theme.pageLayout?.pages?.length ?? 0;
    const newPage: FormPageGroup = {
      id: `page-${crypto.randomUUID().slice(0, 8)}`,
      title: `Page ${existingCount + 1}`,
      questionIds: [],
    };

    applyStructuralChange((prev) => {
      const existing =
        prev.theme.pageLayout?.pages && prev.theme.pageLayout.pages.length > 0
          ? prev.theme.pageLayout.pages
          : initializeCustomPages(prev.questions);
      const nextPages = [...existing, newPage];
      return {
        ...prev,
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode: "custom",
            pages: nextPages,
          },
        },
      };
    });

    setSelectedPage({ kind: "page", pageId: newPage.id });
    toast.success(`Added ${newPage.title}`);
  }

  function handleRenameCustomPage(pageId: string, title: string) {
    applyTextChange((prev) => {
      const pages = prev.theme.pageLayout?.pages ?? [];
      return {
        ...prev,
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode: "custom",
            pages: pages.map((p) =>
              p.id === pageId ? { ...p, title: title || "Untitled page" } : p
            ),
          },
        },
      };
    });
  }

  function handleDeleteCustomPage(pageId: string) {
    const currentPages = draftSnapshot.theme.pageLayout?.pages ?? [];
    if (currentPages.length <= 1) return;

    const nextPagesPreview = deleteCustomPageSafe(currentPages, pageId);

    applyStructuralChange((prev) => {
      const pages = prev.theme.pageLayout?.pages ?? [];
      const nextPages = deleteCustomPageSafe(pages, pageId);
      return {
        ...prev,
        questions: flattenQuestionsToCustomPages(prev.questions, nextPages),
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode: "custom",
            pages: nextPages,
          },
        },
      };
    });

    if (selectedPage.kind === "page" && selectedPage.pageId === pageId) {
      setSelectedPage(
        nextPagesPreview[0]
          ? { kind: "page", pageId: nextPagesPreview[0].id }
          : { kind: "welcome" }
      );
    }
    toast.success("Page deleted (questions preserved)");
  }

  function handleReorderCustomPages(fromIndex: number, toIndex: number) {
    applyStructuralChange((prev) => {
      const pages = prev.theme.pageLayout?.pages ?? [];
      const nextPages = reorderPagesList(pages, fromIndex, toIndex);
      return {
        ...prev,
        questions: flattenQuestionsToCustomPages(prev.questions, nextPages),
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode: "custom",
            pages: nextPages,
          },
        },
      };
    });
  }

  function handleMoveQuestionToPage(
    questionId: string,
    targetPageId: string,
    targetIndex?: number
  ) {
    applyStructuralChange((prev) => {
      const pages =
        prev.theme.pageLayout?.pages && prev.theme.pageLayout.pages.length > 0
          ? prev.theme.pageLayout.pages
          : initializeCustomPages(prev.questions);
      const nextPages = moveQuestionBetweenPages(
        pages,
        questionId,
        targetPageId,
        targetIndex
      );
      return {
        ...prev,
        questions: flattenQuestionsToCustomPages(prev.questions, nextPages),
        theme: {
          ...prev.theme,
          pageLayout: {
            ...prev.theme.pageLayout,
            mode: "custom",
            pages: nextPages,
          },
        },
      };
    });
  }

  function updateQuestionText(
    questionId: string,
    updater: (q: Question) => Question
  ) {
    applyTextChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === questionId ? updater(q) : q
      ),
    }));
  }

  function updateQuestionStructure(
    questionId: string,
    updater: (q: Question) => Question
  ) {
    applyStructuralChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === questionId ? updater(q) : q
      ),
    }));
  }

  async function executePublish() {
    if (isPublishing) return;
    flushPendingHistory();
    setIsPublishing(true);
    try {
      const savedOk = await runSaveNow(draftRef.current);
      if (!savedOk) return;
      const updated = await publishForm(initialForm.id);
      setStatus(updated.status);
      setHasUnpublishedChanges(false);
      setIsPublishChangesModalOpen(false);
      toast.success(
        status === "published"
          ? "Published changes are now live"
          : "Form published and ready to share"
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to publish form."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  function handlePublishClick() {
    if (status === "published" && hasUnpublishedChanges) {
      setIsPublishChangesModalOpen(true);
      return;
    }
    void executePublish();
  }

  async function handleConfirmUnpublish() {
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      const updated = await unpublishForm(initialForm.id);
      setStatus(updated.status);
      setHasUnpublishedChanges(false);
      setIsUnpublishModalOpen(false);
      toast.success("Form unpublished — public link is now disabled");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to unpublish form."
      );
    } finally {
      setIsPublishing(false);
    }
  }

  const hasPendingTypingUndo = !areSnapshotsEqual(
    history.present,
    draftSnapshot
  );

  if (isPreviewMode) {
    return (
      <FormPreview
        formId={initialForm.id}
        title={draftSnapshot.title}
        description={draftSnapshot.description}
        questions={draftSnapshot.questions}
        theme={draftSnapshot.theme}
        welcomeScreen={draftSnapshot.welcomeScreen}
        thankYouScreen={draftSnapshot.thankYouScreen}
        logic={draftSnapshot.logic}
        onExit={() => setIsPreviewMode(false)}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background lg:h-screen lg:overflow-hidden">
      <BuilderHeader
        formId={initialForm.id}
        title={draftSnapshot.title}
        onTitleChange={(nextTitle) =>
          applyTextChange((prev) => ({ ...prev, title: nextTitle }))
        }
        status={status}
        hasUnpublishedChanges={hasUnpublishedChanges}
        saveStatus={saveStatus}
        isPublishing={isPublishing}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        canUndo={canUndo(history) || hasPendingTypingUndo}
        canRedo={canRedo(history)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onNavigate={(href) => void handleNavigate(href)}
        onPreview={() => {
          flushPendingHistory();
          setIsPreviewMode(true);
        }}
        onPublish={handlePublishClick}
        onRequestUnpublish={() => setIsUnpublishModalOpen(true)}
      />

      {activeSection === "design" ? (
        <ThemeEditor
          formTitle={draftSnapshot.title}
          questions={questions}
          selectedPage={selectedPage}
          onSelectPage={setSelectedPage}
          theme={draftSnapshot.theme}
          welcomeScreen={draftSnapshot.welcomeScreen}
          thankYouScreen={draftSnapshot.thankYouScreen}
          onSelectPreset={(preset: ThemePreset) =>
            applyStructuralChange((prev) => ({
              ...prev,
              theme: {
                ...THEME_PRESETS[preset],
                layoutSpacing: prev.theme.layoutSpacing,
                headingScale: prev.theme.headingScale,
                questionTitleSize: prev.theme.questionTitleSize,
                questionDescriptionSize: prev.theme.questionDescriptionSize,
                componentPreset: prev.theme.componentPreset,
                componentStyles: prev.theme.componentStyles,
                pageOverrides: prev.theme.pageOverrides,
              },
            }))
          }
          onThemeChange={(nextTheme: FormTheme) =>
            applyTextChange((prev) => ({ ...prev, theme: nextTheme }))
          }
          onWelcomeChange={(nextWelcome: WelcomeScreenConfig) =>
            applyTextChange((prev) => ({ ...prev, welcomeScreen: nextWelcome }))
          }
          onThankYouChange={(nextThankYou: ThankYouScreenConfig) =>
            applyTextChange((prev) => ({
              ...prev,
              thankYouScreen: nextThankYou,
            }))
          }
        />
      ) : activeSection === "logic" ? (
        <LogicEditor
          questions={questions}
          rules={draftSnapshot.logic}
          onChange={(nextRules: LogicRule[]) =>
            applyStructuralChange((prev) => ({ ...prev, logic: nextRules }))
          }
        />
      ) : (
        <>
          {/* Mobile navigation bar for collapsible outline + Editor/Settings switch */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setIsMobileOutlineOpen((prev) => !prev)}
              aria-expanded={isMobileOutlineOpen}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-primary cursor-pointer"
            >
              <ListOrdered className="h-3.5 w-3.5 text-secondary" />
              <span>Questions ({questions.length})</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-secondary transition-transform",
                  isMobileOutlineOpen && "rotate-180"
                )}
              />
            </button>

            <div
              role="tablist"
              aria-label="Builder panels"
              className="inline-flex items-center rounded-lg border border-border bg-background p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobilePanel === "editor"}
                onClick={() => setMobilePanel("editor")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  mobilePanel === "editor"
                    ? "bg-surface text-primary shadow-xs"
                    : "text-secondary hover:text-primary"
                )}
              >
                Editor
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePanel === "settings"}
                onClick={() => setMobilePanel("settings")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  mobilePanel === "settings"
                    ? "bg-surface text-primary shadow-xs"
                    : "text-secondary hover:text-primary"
                )}
              >
                Settings
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
            <QuestionListSidebar
              questions={questions}
              pageLayout={draftSnapshot.theme.pageLayout}
              selectedPage={selectedPage}
              welcomeEnabled={draftSnapshot.welcomeScreen.enabled}
              welcomeTitle={
                draftSnapshot.welcomeScreen.heading || draftSnapshot.title
              }
              thankYouEnabled={draftSnapshot.thankYouScreen.enabled}
              thankYouTitle={draftSnapshot.thankYouScreen.heading}
              onSelectPage={(page) => {
                setSelectedPage(page);
                setIsMobileOutlineOpen(false);
              }}
              onToggleWelcome={(enabled) =>
                applyStructuralChange((prev) => ({
                  ...prev,
                  welcomeScreen: { ...prev.welcomeScreen, enabled },
                }))
              }
              onToggleThankYou={(enabled) =>
                applyStructuralChange((prev) => ({
                  ...prev,
                  thankYouScreen: { ...prev.thankYouScreen, enabled },
                }))
              }
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onDuplicateQuestion={handleDuplicateQuestion}
              onRequestDeleteQuestion={setQuestionToDelete}
              onReorderQuestions={handleReorderQuestions}
              onChangeLayoutMode={handleChangeLayoutMode}
              onAddCustomPage={handleAddCustomPage}
              onRenameCustomPage={handleRenameCustomPage}
              onDeleteCustomPage={handleDeleteCustomPage}
              onReorderCustomPages={handleReorderCustomPages}
              onMoveQuestionToPage={handleMoveQuestionToPage}
              className={isMobileOutlineOpen ? "flex" : "hidden lg:flex"}
            />

            <QuestionEditor
              selectedPage={selectedPage}
              formTitle={draftSnapshot.title}
              theme={draftSnapshot.theme}
              welcomeScreen={draftSnapshot.welcomeScreen}
              thankYouScreen={draftSnapshot.thankYouScreen}
              questions={questions}
              question={selectedQuestion}
              questionNumber={selectedIndex >= 0 ? selectedIndex + 1 : null}
              onSelectQuestion={(id) =>
                setSelectedPage({ kind: "question", questionId: id })
              }
              onWelcomeChange={(nextWelcome) =>
                applyTextChange((prev) => ({
                  ...prev,
                  welcomeScreen: nextWelcome,
                }))
              }
              onWelcomeToggle={(enabled) =>
                applyStructuralChange((prev) => ({
                  ...prev,
                  welcomeScreen: { ...prev.welcomeScreen, enabled },
                }))
              }
              onThankYouChange={(nextThankYou) =>
                applyTextChange((prev) => ({
                  ...prev,
                  thankYouScreen: nextThankYou,
                }))
              }
              onThankYouToggle={(enabled) =>
                applyStructuralChange((prev) => ({
                  ...prev,
                  thankYouScreen: { ...prev.thankYouScreen, enabled },
                }))
              }
              onTitleChange={(id, nextTitle) =>
                updateQuestionText(id, (q) => ({ ...q, title: nextTitle }))
              }
              onDescriptionChange={(id, description) =>
                updateQuestionText(id, (q) => ({ ...q, description }))
              }
              onOptionsChange={(id, options: QuestionOption[]) => {
                const current = questions.find((q) => q.id === id);
                const isCountChanged =
                  (current?.options?.length ?? 0) !== options.length;
                const orderChanged =
                  !isCountChanged &&
                  current?.options?.some(
                    (opt, idx) => opt.id !== options[idx]?.id
                  );

                if (isCountChanged || orderChanged) {
                  updateQuestionStructure(id, (q) => ({ ...q, options }));
                } else {
                  updateQuestionText(id, (q) => ({ ...q, options }));
                }
              }}
              className={mobilePanel === "editor" ? "flex" : "hidden lg:flex"}
            />

            <QuestionSettingsSidebar
              selectedPage={selectedPage}
              welcomeEnabled={draftSnapshot.welcomeScreen.enabled}
              thankYouEnabled={draftSnapshot.thankYouScreen.enabled}
              onToggleWelcome={(enabled) =>
                applyStructuralChange((prev) => ({
                  ...prev,
                  welcomeScreen: { ...prev.welcomeScreen, enabled },
                }))
              }
              onToggleThankYou={(enabled) =>
                applyStructuralChange((prev) => ({
                  ...prev,
                  thankYouScreen: { ...prev.thankYouScreen, enabled },
                }))
              }
              question={selectedQuestion}
              questionNumber={selectedIndex >= 0 ? selectedIndex + 1 : null}
              formDescription={draftSnapshot.description}
              onFormDescriptionChange={(description) =>
                applyTextChange((prev) => ({ ...prev, description }))
              }
              onToggleRequired={(id) =>
                updateQuestionStructure(id, (q) => ({
                  ...q,
                  required: !q.required,
                }))
              }
              onDescriptionChange={(id, description) =>
                updateQuestionText(id, (q) => ({ ...q, description }))
              }
              onPlaceholderChange={(id, placeholder) =>
                updateQuestionText(id, (q) => ({ ...q, placeholder }))
              }
              onRatingConfigChange={(id, ratingConfig: RatingConfig) => {
                const current = questions.find(
                  (q) => q.id === id
                )?.ratingConfig;
                const boundsChanged =
                  current?.min !== ratingConfig.min ||
                  current?.max !== ratingConfig.max;
                if (boundsChanged) {
                  updateQuestionStructure(id, (q) => ({
                    ...q,
                    ratingConfig,
                  }));
                } else {
                  updateQuestionText(id, (q) => ({ ...q, ratingConfig }));
                }
              }}
              className={
                mobilePanel === "settings"
                  ? "flex flex-1 border-t-0"
                  : "hidden lg:flex"
              }
            />
          </div>
        </>
      )}

      <AddQuestionModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSelectType={handleAddQuestion}
      />

      <DeleteQuestionModal
        question={questionToDelete}
        questionNumber={deleteQuestionNumber}
        onClose={() => setQuestionToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <Modal
        open={isPublishChangesModalOpen}
        onClose={() => setIsPublishChangesModalOpen(false)}
        title="Publish changes?"
        description="New respondents will immediately receive the updated version of your form."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setIsPublishChangesModalOpen(false)}
              disabled={isPublishing}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void executePublish()}
              disabled={isPublishing}
            >
              {isPublishing ? "Publishing..." : "Publish changes"}
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-secondary">
          Existing responses will remain preserved with the form version they
          were originally submitted against.
        </p>
      </Modal>

      <Modal
        open={isUnpublishModalOpen}
        onClose={() => setIsUnpublishModalOpen(false)}
        title="Unpublish form?"
        description="This form will stop accepting new public responses. All existing responses and your builder edits will be preserved."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setIsUnpublishModalOpen(false)}
              disabled={isPublishing}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => void handleConfirmUnpublish()}
              disabled={isPublishing}
            >
              {isPublishing ? "Unpublishing..." : "Unpublish form"}
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-secondary">
          You can republish this form at any time from the builder.
        </p>
      </Modal>
    </div>
  );
}
