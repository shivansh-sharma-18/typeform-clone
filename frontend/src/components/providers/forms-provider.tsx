"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  ApiError,
  createFormApi,
  deleteFormApi,
  duplicateFormApi,
  fetchFormById,
  fetchForms,
  publishFormApi,
  unpublishFormApi,
  updateFormApi,
} from "@/lib/api";
import type {
  FormStatus,
  FormSummary,
  FormTheme,
  LogicRule,
  Question,
  ThankYouScreenConfig,
  WelcomeScreenConfig,
} from "@/types/form";

const ACCENT_PALETTE = [
  "#262627",
  "#3B82F6",
  "#15803D",
  "#D97706",
  "#7C3AED",
];

export interface SaveFormPayload {
  title?: string;
  description?: string | null;
  status?: FormStatus;
  accentColor?: string;
  questions?: Question[];
  theme?: FormTheme;
  welcomeScreen?: WelcomeScreenConfig;
  thankYouScreen?: ThankYouScreenConfig;
  logic?: LogicRule[];
}

interface FormsContextValue {
  forms: FormSummary[];
  isLoading: boolean;
  error: string | null;
  refreshForms: () => Promise<void>;
  getFormById: (formId: string) => FormSummary | undefined;
  loadFormById: (formId: string) => Promise<FormSummary | null>;
  createForm: (title: string) => Promise<FormSummary>;
  renameForm: (formId: string, newTitle: string) => Promise<FormSummary>;
  duplicateForm: (formId: string) => Promise<FormSummary>;
  deleteForm: (formId: string) => Promise<void>;
  saveForm: (formId: string, payload: SaveFormPayload) => Promise<FormSummary>;
  publishForm: (formId: string) => Promise<FormSummary>;
  unpublishForm: (formId: string) => Promise<FormSummary>;
}

const FormsContext = createContext<FormsContextValue | null>(null);

export function FormsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshForms = useCallback(async () => {
    if (!user) {
      setForms([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchForms();
      setForms(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load forms.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    fetchForms()
      .then((data) => {
        if (!cancelled) {
          setForms(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load forms."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const getFormById = useCallback(
    (formId: string) => forms.find((item) => item.id === formId),
    [forms]
  );

  const loadFormById = useCallback(
    async (formId: string): Promise<FormSummary | null> => {
      try {
        const fetched = await fetchFormById(formId);
        setForms((prev) => {
          const exists = prev.some((item) => item.id === fetched.id);
          return exists
            ? prev.map((item) => (item.id === fetched.id ? fetched : item))
            : [fetched, ...prev];
        });
        return fetched;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          return null;
        }
        throw err;
      }
    },
    []
  );

  const createForm = useCallback(
    async (title: string): Promise<FormSummary> => {
      const created = await createFormApi({
        title,
        accentColor: ACCENT_PALETTE[forms.length % ACCENT_PALETTE.length],
        questions: [],
      });
      setForms((prev) => [created, ...prev]);
      return created;
    },
    [forms.length]
  );

  const renameForm = useCallback(
    async (formId: string, newTitle: string): Promise<FormSummary> => {
      const updated = await updateFormApi(formId, { title: newTitle });
      setForms((prev) =>
        prev.map((item) => (item.id === formId ? updated : item))
      );
      return updated;
    },
    []
  );

  const duplicateForm = useCallback(
    async (formId: string): Promise<FormSummary> => {
      const duplicated = await duplicateFormApi(formId);
      setForms((prev) => [duplicated, ...prev]);
      return duplicated;
    },
    []
  );

  const deleteForm = useCallback(async (formId: string): Promise<void> => {
    await deleteFormApi(formId);
    setForms((prev) => prev.filter((item) => item.id !== formId));
  }, []);

  const saveForm = useCallback(
    async (formId: string, payload: SaveFormPayload): Promise<FormSummary> => {
      const updated = await updateFormApi(formId, payload);
      setForms((prev) =>
        prev.map((item) => (item.id === formId ? updated : item))
      );
      return updated;
    },
    []
  );

  const publishForm = useCallback(
    async (formId: string): Promise<FormSummary> => {
      const updated = await publishFormApi(formId);
      setForms((prev) =>
        prev.map((item) => (item.id === formId ? updated : item))
      );
      return updated;
    },
    []
  );

  const unpublishForm = useCallback(
    async (formId: string): Promise<FormSummary> => {
      const updated = await unpublishFormApi(formId);
      setForms((prev) =>
        prev.map((item) => (item.id === formId ? updated : item))
      );
      return updated;
    },
    []
  );

  const visibleForms = useMemo(() => (user ? forms : []), [user, forms]);

  const value = useMemo<FormsContextValue>(
    () => ({
      forms: visibleForms,
      isLoading: user ? isLoading : false,
      error: user ? error : null,
      refreshForms,
      getFormById,
      loadFormById,
      createForm,
      renameForm,
      duplicateForm,
      deleteForm,
      saveForm,
      publishForm,
      unpublishForm,
    }),
    [
      visibleForms,
      user,
      isLoading,
      error,
      refreshForms,
      getFormById,
      loadFormById,
      createForm,
      renameForm,
      duplicateForm,
      deleteForm,
      saveForm,
      publishForm,
      unpublishForm,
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
