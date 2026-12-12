import {
  DEFAULT_THANK_YOU_SCREEN,
  DEFAULT_THEME,
  DEFAULT_WELCOME_SCREEN,
} from "@/lib/form-theme";
import type {
  FormResponse,
  FormStatus,
  FormSummary,
  FormTheme,
  LogicRule,
  Question,
  ThankYouScreenConfig,
  UserProfile,
  WelcomeScreenConfig,
} from "@/types/form";

export function resolveApiBaseUrl(
  configuredUrl: string | undefined = process.env.NEXT_PUBLIC_API_URL,
  nodeEnv: string | undefined = process.env.NODE_ENV
): string {
  const trimmed = configuredUrl?.trim().replace(/\/+$/, "");
  if (trimmed) {
    return trimmed;
  }
  if (nodeEnv === "production") {
    return "";
  }
  return "http://localhost:8000";
}

const API_BASE_URL = resolveApiBaseUrl();

let currentCsrfToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setCsrfToken(token: string | null): void {
  currentCsrfToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface BackendFormRead {
  id: string;
  title: string;
  description: string | null;
  status: FormStatus;
  accent_color: string;
  questions: Question[];
  theme?: FormTheme;
  welcome_screen?: WelcomeScreenConfig;
  thank_you_screen?: ThankYouScreenConfig;
  logic?: LogicRule[];
  question_count: number;
  response_count: number;
  view_count?: number;
  start_count?: number;
  has_unpublished_changes?: boolean;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}

interface BackendResponseRead {
  id: string;
  form_id: string;
  version_id?: string | null;
  version_number?: number | null;
  version_questions?: Question[] | null;
  version_logic?: LogicRule[] | null;
  answers: Array<{ questionId: string; value: unknown }>;
  started_at?: string | null;
  submitted_at: string;
  duration_seconds?: number | null;
}

interface BackendUserRead {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

interface BackendAuthResponse {
  user: BackendUserRead;
  csrf_token: string;
}

interface BackendPublicFormRead {
  id: string;
  title: string;
  description: string | null;
  questions: Question[];
  theme?: FormTheme;
  welcome_screen?: WelcomeScreenConfig;
  thank_you_screen?: ThankYouScreenConfig;
  logic?: LogicRule[];
}

function mapPublicForm(raw: BackendPublicFormRead): FormSummary {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? undefined,
    status: "published",
    accentColor: raw.theme?.accentColor ?? "#262627",
    questions: raw.questions ?? [],
    theme: raw.theme ?? DEFAULT_THEME,
    welcomeScreen: {
      ...DEFAULT_WELCOME_SCREEN,
      ...(raw.welcome_screen ?? {}),
      enabled: raw.welcome_screen?.enabled ?? true,
    },
    thankYouScreen: {
      ...DEFAULT_THANK_YOU_SCREEN,
      ...(raw.thank_you_screen ?? {}),
      enabled: raw.thank_you_screen?.enabled ?? true,
    },
    logic: raw.logic ?? [],
    questionCount: (raw.questions ?? []).length,
    responseCount: 0,
    createdAt: "",
    updatedAt: "",
  };
}

function mapBackendUser(raw: BackendUserRead): UserProfile {
  return {
    id: raw.id,
    email: raw.email,
    name: raw.name,
    createdAt: raw.created_at,
  };
}

function mapBackendResponse(raw: BackendResponseRead): FormResponse {
  return {
    id: raw.id,
    formId: raw.form_id,
    versionId: raw.version_id ?? null,
    versionNumber: raw.version_number ?? null,
    versionQuestions: raw.version_questions ?? null,
    versionLogic: raw.version_logic ?? null,
    answers: raw.answers ?? [],
    startedAt: raw.started_at ?? null,
    submittedAt: raw.submitted_at,
    durationSeconds: raw.duration_seconds ?? null,
  };
}

function mapBackendForm(raw: BackendFormRead): FormSummary {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description ?? undefined,
    status: raw.status,
    accentColor: raw.accent_color,
    questions: raw.questions ?? [],
    theme: raw.theme ?? DEFAULT_THEME,
    welcomeScreen: {
      ...DEFAULT_WELCOME_SCREEN,
      ...(raw.welcome_screen ?? {}),
      enabled: raw.welcome_screen?.enabled ?? true,
    },
    thankYouScreen: {
      ...DEFAULT_THANK_YOU_SCREEN,
      ...(raw.thank_you_screen ?? {}),
      enabled: raw.thank_you_screen?.enabled ?? true,
    },
    logic: raw.logic ?? [],
    questionCount: raw.question_count,
    responseCount: raw.response_count,
    viewCount: raw.view_count ?? 0,
    startCount: raw.start_count ?? 0,
    hasUnpublishedChanges: raw.has_unpublished_changes ?? false,
    publishedAt: raw.published_at ?? null,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    shareUrl:
      raw.status === "published" && typeof window !== "undefined"
        ? `${window.location.origin}/forms/${raw.id}`
        : raw.status === "published"
          ? `/forms/${raw.id}`
          : undefined,
  };
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: { skipUnauthorizedHandler?: boolean }
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const method = (init?.method ?? "GET").toUpperCase();
  const isMutation =
    method === "POST" ||
    method === "PUT" ||
    method === "PATCH" ||
    method === "DELETE";

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(isMutation && currentCsrfToken
          ? { "X-CSRF-Token": currentCsrfToken }
          : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError(
      "Unable to reach the backend server. Please verify it is running.",
      0
    );
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      !options?.skipUnauthorizedHandler &&
      unauthorizedHandler
    ) {
      unauthorizedHandler();
    }

    let detail = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body?.detail) detail = body.detail;
    } catch {
      // Ignore JSON parse errors on error responses
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function fetchMeApi(): Promise<{
  user: UserProfile;
  csrfToken: string;
}> {
  const data = await request<BackendAuthResponse>(
    "/api/auth/me",
    undefined,
    { skipUnauthorizedHandler: true }
  );
  return {
    user: mapBackendUser(data.user),
    csrfToken: data.csrf_token,
  };
}

export async function signupApi(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: UserProfile; csrfToken: string }> {
  const data = await request<BackendAuthResponse>(
    "/api/auth/signup",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { skipUnauthorizedHandler: true }
  );
  return {
    user: mapBackendUser(data.user),
    csrfToken: data.csrf_token,
  };
}

export async function loginApi(payload: {
  email: string;
  password: string;
}): Promise<{ user: UserProfile; csrfToken: string }> {
  const data = await request<BackendAuthResponse>(
    "/api/auth/login",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    { skipUnauthorizedHandler: true }
  );
  return {
    user: mapBackendUser(data.user),
    csrfToken: data.csrf_token,
  };
}

export async function logoutApi(): Promise<void> {
  await request<void>("/api/auth/logout", { method: "POST" });
}

export async function changePasswordApi(payload: {
  current_password: string;
  new_password: string;
}): Promise<{ user: UserProfile; csrfToken: string }> {
  const data = await request<BackendAuthResponse>("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    user: mapBackendUser(data.user),
    csrfToken: data.csrf_token,
  };
}

export async function publishFormApi(formId: string): Promise<FormSummary> {
  const row = await request<BackendFormRead>(
    `/api/forms/${encodeURIComponent(formId)}/publish`,
    { method: "POST" }
  );
  return mapBackendForm(row);
}

export async function unpublishFormApi(formId: string): Promise<FormSummary> {
  const row = await request<BackendFormRead>(
    `/api/forms/${encodeURIComponent(formId)}/unpublish`,
    { method: "POST" }
  );
  return mapBackendForm(row);
}

export async function recordPublicEventApi(
  formId: string,
  event: "view" | "start",
  visitId?: string
): Promise<void> {
  try {
    await request<void>(
      `/api/public/forms/${encodeURIComponent(formId)}/events`,
      {
        method: "POST",
        body: JSON.stringify({
          event,
          ...(visitId ? { visit_id: visitId } : {}),
        }),
      },
      { skipUnauthorizedHandler: true }
    );
  } catch {
    // Non-blocking analytics event
  }
}

export async function fetchPublicFormById(
  formId: string
): Promise<FormSummary> {
  const row = await request<BackendPublicFormRead>(
    `/api/public/forms/${encodeURIComponent(formId)}`,
    undefined,
    { skipUnauthorizedHandler: true }
  );
  return mapPublicForm(row);
}

export async function fetchForms(): Promise<FormSummary[]> {
  const rows = await request<BackendFormRead[]>("/api/forms");
  return rows.map(mapBackendForm);
}

export async function fetchFormById(formId: string): Promise<FormSummary> {
  const row = await request<BackendFormRead>(
    `/api/forms/${encodeURIComponent(formId)}`
  );
  return mapBackendForm(row);
}

export async function createFormApi(payload: {
  title: string;
  description?: string;
  accentColor?: string;
  questions?: Question[];
}): Promise<FormSummary> {
  const row = await request<BackendFormRead>("/api/forms", {
    method: "POST",
    body: JSON.stringify({
      title: payload.title,
      description: payload.description ?? null,
      status: "draft",
      accent_color: payload.accentColor ?? "#262627",
      questions: payload.questions ?? [],
    }),
  });
  return mapBackendForm(row);
}

export async function updateFormApi(
  formId: string,
  payload: Partial<{
    title: string;
    description: string | null;
    status: FormStatus;
    accentColor: string;
    questions: Question[];
    theme: FormTheme;
    welcomeScreen: WelcomeScreenConfig;
    thankYouScreen: ThankYouScreenConfig;
    logic: LogicRule[];
  }>
): Promise<FormSummary> {
  const body: Record<string, unknown> = {};
  if (payload.title !== undefined) body.title = payload.title;
  if (payload.description !== undefined) body.description = payload.description;
  if (payload.status !== undefined) body.status = payload.status;
  if (payload.accentColor !== undefined) body.accent_color = payload.accentColor;
  if (payload.questions !== undefined) body.questions = payload.questions;
  if (payload.theme !== undefined) body.theme = payload.theme;
  if (payload.welcomeScreen !== undefined)
    body.welcome_screen = payload.welcomeScreen;
  if (payload.thankYouScreen !== undefined)
    body.thank_you_screen = payload.thankYouScreen;
  if (payload.logic !== undefined) body.logic = payload.logic;

  const row = await request<BackendFormRead>(
    `/api/forms/${encodeURIComponent(formId)}`,
    {
      method: "PUT",
      body: JSON.stringify(body),
    }
  );
  return mapBackendForm(row);
}

export async function duplicateFormApi(formId: string): Promise<FormSummary> {
  const row = await request<BackendFormRead>(
    `/api/forms/${encodeURIComponent(formId)}/duplicate`,
    { method: "POST" }
  );
  return mapBackendForm(row);
}

export async function deleteFormApi(formId: string): Promise<void> {
  await request<void>(`/api/forms/${encodeURIComponent(formId)}`, {
    method: "DELETE",
  });
}

export async function submitFormResponseApi(
  formId: string,
  answers: Array<{ questionId: string; value: unknown }>,
  options?: { startedAt?: string; idempotencyKey?: string }
): Promise<BackendResponseRead> {
  return request<BackendResponseRead>(
    `/api/forms/${encodeURIComponent(formId)}/responses`,
    {
      method: "POST",
      body: JSON.stringify({
        answers,
        ...(options?.startedAt ? { started_at: options.startedAt } : {}),
        ...(options?.idempotencyKey
          ? { idempotency_key: options.idempotencyKey }
          : {}),
      }),
    },
    { skipUnauthorizedHandler: true }
  );
}

export async function exportFormResponsesCsvApi(
  formId: string,
  filters?: { startDate?: string; endDate?: string; search?: string }
): Promise<Blob> {
  const params = new URLSearchParams();
  if (filters?.startDate) params.set("start_date", filters.startDate);
  if (filters?.endDate) params.set("end_date", filters.endDate);
  if (filters?.search?.trim()) params.set("search", filters.search.trim());

  const query = params.toString();
  const url = `${API_BASE_URL}/api/forms/${encodeURIComponent(formId)}/responses/export${query ? `?${query}` : ""}`;

  let response: Response;
  try {
    response = await fetch(url, { credentials: "include" });
  } catch {
    throw new ApiError(
      "Unable to reach the backend server. Please verify it is running.",
      0
    );
  }

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(
      `Export failed with status ${response.status}`,
      response.status
    );
  }

  return response.blob();
}

export async function fetchFormResponsesApi(
  formId: string
): Promise<FormResponse[]> {
  const rows = await request<BackendResponseRead[]>(
    `/api/forms/${encodeURIComponent(formId)}/responses`
  );
  return rows.map(mapBackendResponse);
}

export async function fetchResponseByIdApi(
  responseId: string
): Promise<FormResponse> {
  const row = await request<BackendResponseRead>(
    `/api/responses/${encodeURIComponent(responseId)}`
  );
  return mapBackendResponse(row);
}
