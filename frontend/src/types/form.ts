export type BuilderSelectedPage =
  | { kind: "welcome" }
  | { kind: "question"; questionId: string }
  | { kind: "page"; pageId: string }
  | { kind: "thank_you" };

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

export type ComponentPreset = "classic" | "glass" | "outline" | "minimal";

export type TextInputVariant =
  | "underline"
  | "filled"
  | "outline"
  | "glass"
  | "transparent";

export type ChoiceInputVariant =
  | "solid"
  | "glass"
  | "outline"
  | "minimal"
  | "pill";

export type DropdownInputVariant = "solid" | "glass" | "outline" | "minimal";
export type YesNoInputVariant = "solid" | "glass" | "outline" | "pill";
export type RatingInputVariant = "solid" | "outline" | "glass";

export type ComponentVariant =
  | TextInputVariant
  | ChoiceInputVariant
  | DropdownInputVariant
  | YesNoInputVariant
  | RatingInputVariant;

export type RatingShape = "square" | "circle" | "pill";
export type ComponentShadow = "none" | "sm" | "md" | "lg";
export type ComponentBlur = "none" | "sm" | "md" | "lg";
export type ComponentSize = "sm" | "md" | "lg";
export type ComponentSpacing = "compact" | "comfortable" | "spacious";
export type ComponentHoverStyle = "subtle" | "lift" | "accent" | "none";
export type ComponentFocusStyle = "accent" | "ring" | "glow";
export type ComponentSelectedStyle = "accent" | "solid" | "outline" | "soft";

export interface ComponentStyleConfig {
  variant?: ComponentVariant;
  shape?: RatingShape;
  backgroundColor?: string | null;
  backgroundOpacity?: number;
  borderColor?: string | null;
  borderWidth?: number;
  borderRadius?: ThemeBorderRadius;
  shadow?: ComponentShadow;
  blur?: ComponentBlur;
  textColor?: string | null;
  placeholderColor?: string | null;
  hoverStyle?: ComponentHoverStyle;
  focusStyle?: ComponentFocusStyle;
  selectedStyle?: ComponentSelectedStyle;
  size?: ComponentSize;
  spacing?: ComponentSpacing;
}

export type PageSpacing = "compact" | "comfortable" | "spacious";
export type PageAlignment = "left" | "center";
export type ThankYouIconStyle = "check" | "sparkles" | "heart";

export interface PageStyleOverride {
  backgroundColor?: string | null;
  accentColor?: string | null;
  textColor?: string | null;
  fontFamily?: ThemeFont | null;
  buttonStyle?: ThemeButtonStyle | null;
  borderRadius?: ThemeBorderRadius | null;
  backgroundGradient?: ThemeGradient | null;
  backgroundImageUrl?: string | null;
  layoutSpacing?: PageSpacing | null;
  headingScale?: ComponentSize | null;
  questionTitleSize?: ComponentSize | null;
  questionDescriptionSize?: ComponentSize | null;
}

export type PageLayoutMode = "one_per_page" | "all_in_one" | "custom";

export interface FormPageGroup {
  id: string;
  title: string;
  questionIds: string[];
}

export interface PageLayoutConfig {
  mode: PageLayoutMode;
  pages: FormPageGroup[];
}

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
  layoutSpacing?: PageSpacing;
  headingScale?: ComponentSize;
  questionTitleSize?: ComponentSize;
  questionDescriptionSize?: ComponentSize;
  componentPreset?: ComponentPreset;
  componentStyles?: Partial<Record<QuestionType, ComponentStyleConfig>>;
  pageOverrides?: Record<string, PageStyleOverride>;
  pageLayout?: PageLayoutConfig;
}

export interface WelcomeScreenConfig {
  enabled: boolean;
  heading?: string | null;
  description?: string | null;
  buttonText: string;
  alignment?: PageAlignment;
  spacing?: PageSpacing;
}

export type ThankYouCardWidth = "compact" | "medium" | "wide";
export type ThankYouIconVariant = "checkmark" | "circle_check" | "none";

export interface ThankYouCardConfig {
  backgroundColor?: string | null;
  backgroundOpacity?: number;
  borderColor?: string | null;
  borderWidth?: number;
  borderRadius?: ThemeBorderRadius;
  shadow?: ComponentShadow;
  width?: ThankYouCardWidth;
  padding?: PageSpacing;
  iconVariant?: ThankYouIconVariant;
  iconBackgroundColor?: string | null;
  iconColor?: string | null;
  iconSize?: ComponentSize;
  headingFont?: ThemeFont | null;
  headingSize?: ComponentSize | null;
  headingColor?: string | null;
  descriptionFont?: ThemeFont | null;
  descriptionSize?: ComponentSize;
  descriptionColor?: string | null;
  buttonStyle?: ThemeButtonStyle | null;
  buttonColor?: string | null;
  buttonRadius?: ThemeBorderRadius | null;
  buttonSize?: ComponentSize;
}

export interface ThankYouScreenConfig {
  enabled: boolean;
  heading: string;
  description?: string | null;
  buttonText: string;
  showIcon?: boolean;
  iconStyle?: ThankYouIconStyle;
  alignment?: PageAlignment;
  spacing?: PageSpacing;
  card?: ThankYouCardConfig;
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
