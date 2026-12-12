"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_MOCK_FORMS } from "@/data/mock-forms";
import type { FormSummary } from "@/types/form";

const ACCENT_PALETTE = [
  "#262627",
  "#3B82F6",
  "#15803D",
  "#D97706",
  "#7C3AED",
];

interface FormsContextValue {
  forms: FormSummary[];
  getFormById: (formId: string) => FormSummary | undefined;
  createForm: (title: string) => FormSummary;
  renameForm: (formId: string, newTitle: string) => void;
  duplicateForm: (formId: string) => FormSummary | null;
  deleteForm: (formId: string) => FormSummary | null;
  updateForm: (
    formId: string,
    updater: (form: FormSummary) => FormSummary
  ) => void;
}

const FormsContext = createContext<FormsContextValue | null>(null);

export function FormsProvider({ children }: { children: ReactNode }) {
  // Shared in-memory React state across dashboard and builder routes.
  // Backend persistence (FastAPI + SQLite) will replace this in a later module.
  const [forms, setForms] = useState<FormSummary[]>(INITIAL_MOCK_FORMS);

  const getFormById = useCallback(
    (formId: string) => forms.find((item) => item.id === formId),
    [forms]
  );

  const createForm = useCallback(
    (title: string): FormSummary => {
      const now = new Date().toISOString();
      const newForm: FormSummary = {
        id: `frm-${crypto.randomUUID().slice(0, 8)}`,
        title,
        status: "draft",
        responseCount: 0,
        updatedAt: now,
        createdAt: now,
        questionCount: 0,
        accentColor: ACCENT_PALETTE[forms.length % ACCENT_PALETTE.length],
        questions: [],
      };

      setForms((prev) => [newForm, ...prev]);
      return newForm;
    },
    [forms.length]
  );

  const renameForm = useCallback((formId: string, newTitle: string) => {
    setForms((prev) =>
      prev.map((item) =>
        item.id === formId
          ? { ...item, title: newTitle, updatedAt: new Date().toISOString() }
          : item
      )
    );
  }, []);

  const duplicateForm = useCallback(
    (formId: string): FormSummary | null => {
      const source = forms.find((item) => item.id === formId);
      if (!source) return null;

      const now = new Date().toISOString();
      const duplicated: FormSummary = {
        ...source,
        id: `frm-${crypto.randomUUID().slice(0, 8)}`,
        title: `Copy of ${source.title}`,
        status: "draft",
        responseCount: 0,
        shareUrl: undefined,
        createdAt: now,
        updatedAt: now,
        questions: source.questions.map((question) => ({
          ...question,
          id: `q-${crypto.randomUUID().slice(0, 8)}`,
          options: question.options?.map((opt) => ({
            ...opt,
            id: `opt-${crypto.randomUUID().slice(0, 8)}`,
          })),
        })),
      };

      setForms((prev) => [duplicated, ...prev]);
      return duplicated;
    },
    [forms]
  );

  const deleteForm = useCallback(
    (formId: string): FormSummary | null => {
      const target = forms.find((item) => item.id === formId) ?? null;
      if (!target) return null;
      setForms((prev) => prev.filter((item) => item.id !== formId));
      return target;
    },
    [forms]
  );

  const updateForm = useCallback(
    (formId: string, updater: (form: FormSummary) => FormSummary) => {
      setForms((prev) =>
        prev.map((item) => (item.id === formId ? updater(item) : item))
      );
    },
    []
  );

  const value = useMemo<FormsContextValue>(
    () => ({
      forms,
      getFormById,
      createForm,
      renameForm,
      duplicateForm,
      deleteForm,
      updateForm,
    }),
    [
      forms,
      getFormById,
      createForm,
      renameForm,
      duplicateForm,
      deleteForm,
      updateForm,
    ]
  );

  return (
    <FormsContext.Provider value={value}>{children}</FormsContext.Provider>
  );
}

export function useForms(): FormsContextValue {
  const context = useContext(FormsContext);
  if (!context) {
    throw new Error("useForms must be used within a FormsProvider.");
  }
  return context;
}
