import type {
  FormResponse,
  FormStatus,
  FormSummary,
  Question,
} from "@/types/form";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000";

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
  question_count: number;
  response_count: number;
  created_at: string;
  updated_at: string;
}

interface BackendResponseRead {
  id: string;
  form_id: string;
  answers: Array<{ questionId: string; value: unknown }>;
  submitted_at: string;
}

function mapBackendResponse(raw: BackendResponseRead): FormResponse {
  return {
    id: raw.id,
    formId: raw.form_id,
    answers: raw.answers ?? [],
    submittedAt: raw.submitted_at,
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
    questionCount: raw.question_count,
    responseCount: raw.response_count,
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
  init?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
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
  }>
): Promise<FormSummary> {
  const body: Record<string, unknown> = {};
  if (payload.title !== undefined) body.title = payload.title;
  if (payload.description !== undefined) body.description = payload.description;
  if (payload.status !== undefined) body.status = payload.status;
  if (payload.accentColor !== undefined) body.accent_color = payload.accentColor;
  if (payload.questions !== undefined) body.questions = payload.questions;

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
  answers: Array<{ questionId: string; value: unknown }>
): Promise<BackendResponseRead> {
  return request<BackendResponseRead>(
    `/api/forms/${encodeURIComponent(formId)}/responses`,
    {
      method: "POST",
      body: JSON.stringify({ answers }),
    }
  );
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
