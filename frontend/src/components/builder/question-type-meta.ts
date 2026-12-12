import {
  AlignLeft,
  CheckSquare,
  ChevronDownSquare,
  Hash,
  ListChecks,
  Mail,
  Star,
  Type,
  type LucideIcon,
} from "lucide-react";
import type { Question, QuestionType, RatingConfig } from "@/types/form";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  description: string;
  defaultTitle: string;
  defaultPlaceholder?: string;
  supportsPlaceholder: boolean;
  icon: LucideIcon;
}

export const DEFAULT_RATING_CONFIG: RatingConfig = {
  min: 1,
  max: 5,
  minLabel: "Not likely",
  maxLabel: "Very likely",
};

export const QUESTION_TYPE_META: Record<QuestionType, QuestionTypeMeta> = {
  short_text: {
    type: "short_text",
    label: "Short text",
    description: "Single-line text response",
    defaultTitle: "What's your answer?",
    defaultPlaceholder: "Type your answer here...",
    supportsPlaceholder: true,
    icon: Type,
  },
  long_text: {
    type: "long_text",
    label: "Long text",
    description: "Multi-line detailed response",
    defaultTitle: "Tell us more about this",
    defaultPlaceholder: "Share your thoughts...",
    supportsPlaceholder: true,
    icon: AlignLeft,
  },
  multiple_choice: {
    type: "multiple_choice",
    label: "Multiple choice",
    description: "Select from predefined options",
    defaultTitle: "Choose an option",
    supportsPlaceholder: false,
    icon: ListChecks,
  },
  dropdown: {
    type: "dropdown",
    label: "Dropdown",
    description: "Compact selectable list of options",
    defaultTitle: "Select an option",
    defaultPlaceholder: "Choose an option...",
    supportsPlaceholder: true,
    icon: ChevronDownSquare,
  },
  email: {
    type: "email",
    label: "Email",
    description: "Email address input",
    defaultTitle: "What's your email address?",
    defaultPlaceholder: "name@example.com",
    supportsPlaceholder: true,
    icon: Mail,
  },
  number: {
    type: "number",
    label: "Number",
    description: "Numeric value input",
    defaultTitle: "Enter a number",
    defaultPlaceholder: "0",
    supportsPlaceholder: true,
    icon: Hash,
  },
  yes_no: {
    type: "yes_no",
    label: "Yes / No",
    description: "Simple binary choice",
    defaultTitle: "Yes or no?",
    supportsPlaceholder: false,
    icon: CheckSquare,
  },
  rating: {
    type: "rating",
    label: "Rating",
    description: "Configurable numeric rating scale",
    defaultTitle: "How would you rate your experience?",
    supportsPlaceholder: false,
    icon: Star,
  },
};

export const QUESTION_TYPES: QuestionTypeMeta[] =
  Object.values(QUESTION_TYPE_META);

/**
 * Creates a new Question with a unique ID and sensible defaults for its type.
 */
export function createQuestionFromType(type: QuestionType): Question {
  const meta = QUESTION_TYPE_META[type];
  const id = `q-${crypto.randomUUID().slice(0, 8)}`;

  if (type === "multiple_choice" || type === "dropdown") {
    return {
      id,
      type,
      title: meta.defaultTitle,
      placeholder: meta.defaultPlaceholder,
      required: false,
      options: [
        { id: `opt-${crypto.randomUUID().slice(0, 8)}`, label: "Option 1" },
        { id: `opt-${crypto.randomUUID().slice(0, 8)}`, label: "Option 2" },
      ],
    };
  }

  if (type === "rating") {
    return {
      id,
      type,
      title: meta.defaultTitle,
      required: false,
      ratingConfig: { ...DEFAULT_RATING_CONFIG },
    };
  }

  return {
    id,
    type,
    title: meta.defaultTitle,
    placeholder: meta.defaultPlaceholder,
    required: false,
  };
}

/**
 * Clones an existing Question with a fresh unique ID and deep-cloned options/config.
 */
export function duplicateQuestion(question: Question): Question {
  return {
    ...question,
    id: `q-${crypto.randomUUID().slice(0, 8)}`,
    options: question.options?.map((opt) => ({
      ...opt,
      id: `opt-${crypto.randomUUID().slice(0, 8)}`,
    })),
    ratingConfig: question.ratingConfig
      ? { ...question.ratingConfig }
      : undefined,
  };
}
