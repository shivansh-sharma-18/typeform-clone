export type FormStatus = "draft" | "published";

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating";

export interface QuestionOption {
  id: string;
  label: string;
}

export interface RatingConfig {
  min: number;
  max: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  options?: QuestionOption[];
  ratingConfig?: RatingConfig;
}

export interface FormSummary {
  id: string;
  title: string;
  description?: string;
  status: FormStatus;
  responseCount: number;
  updatedAt: string;
  createdAt: string;
  questionCount: number;
  /** Public respondent URL; only present when the form has been published. */
  shareUrl?: string;
  /** Subtle accent swatch used in the workspace list to distinguish forms. */
  accentColor: string;
  questions: Question[];
}

export interface Workspace {
  id: string;
  name: string;
  plan: string;
}

export interface FormAnswer {
  questionId: string;
  value: unknown;
}

export interface FormResponse {
  id: string;
  formId: string;
  answers: FormAnswer[];
  submittedAt: string;
}
