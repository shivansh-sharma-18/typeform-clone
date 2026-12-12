export type FormStatus = "draft" | "published" | "unpublished";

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

export type ThemePreset =
  | "minimal"
  | "light"
  | "dark"
  | "professional"
  | "colorful";

export type ThemeFont = "inter" | "serif" | "mono" | "plus_jakarta";
export type ThemeButtonStyle = "filled" | "outline" | "soft";
export type ThemeBorderRadius = "none" | "sm" | "md" | "lg" | "full";
export type ThemeGradient =
  | "none"
  | "warm_sunset"
  | "cool_mist"
  | "midnight"
  | "mint";

export interface FormTheme {
  preset: ThemePreset;
  backgroundColor: string;
  accentColor: string;
  textColor: string;
  fontFamily: ThemeFont;
  buttonStyle: ThemeButtonStyle;
  borderRadius: ThemeBorderRadius;
  backgroundGradient: ThemeGradient;
  backgroundImageUrl?: string | null;
}

export interface WelcomeScreenConfig {
  enabled: boolean;
  heading?: string | null;
  description?: string | null;
  buttonText: string;
}

export interface ThankYouScreenConfig {
  enabled: boolean;
  heading: string;
  description?: string | null;
  buttonText: string;
}

export type LogicOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "greater_than"
  | "less_than"
  | "is_answered"
  | "is_not_answered";

export type LogicCombinator = "AND" | "OR";
export type LogicActionType = "show" | "hide" | "jump_to";

export interface LogicCondition {
  id: string;
  sourceQuestionId: string;
  operator: LogicOperator;
  value?: string | null;
}

export interface LogicRule {
  id: string;
  combinator: LogicCombinator;
  conditions: LogicCondition[];
  action: LogicActionType;
  targetQuestionId: string;
}

export interface FormSummary {
  id: string;
  title: string;
  description?: string;
  status: FormStatus;
  responseCount: number;
  viewCount?: number;
  startCount?: number;
  hasUnpublishedChanges?: boolean;
  publishedAt?: string | null;
  updatedAt: string;
  createdAt: string;
  questionCount: number;
  /** Public respondent URL; only present when the form has been published. */
  shareUrl?: string;
  /** Subtle accent swatch used in the workspace list to distinguish forms. */
  accentColor: string;
  questions: Question[];
  theme?: FormTheme;
  welcomeScreen?: WelcomeScreenConfig;
  thankYouScreen?: ThankYouScreenConfig;
  logic?: LogicRule[];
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
  versionId?: string | null;
  versionNumber?: number | null;
  versionQuestions?: Question[] | null;
  versionLogic?: LogicRule[] | null;
  answers: FormAnswer[];
  startedAt?: string | null;
  submittedAt: string;
  durationSeconds?: number | null;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}
