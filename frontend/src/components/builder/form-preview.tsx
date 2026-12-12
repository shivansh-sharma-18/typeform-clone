"use client";

import {
  DEFAULT_THANK_YOU_SCREEN,
  DEFAULT_THEME,
  DEFAULT_WELCOME_SCREEN,
} from "@/lib/form-theme";
import type {
  FormTheme,
  LogicRule,
  Question,
  ThankYouScreenConfig,
  WelcomeScreenConfig,
} from "@/types/form";
import { RespondentFlow } from "@/components/respondent/respondent-flow";

export interface FormPreviewProps {
  formId?: string;
  title: string;
  description?: string;
  questions: Question[];
  theme?: FormTheme;
  welcomeScreen?: WelcomeScreenConfig;
  thankYouScreen?: ThankYouScreenConfig;
  logic?: LogicRule[];
  onExit: () => void;
}

export function FormPreview({
  formId = "preview",
  title,
  description,
  questions,
  theme = DEFAULT_THEME,
  welcomeScreen = DEFAULT_WELCOME_SCREEN,
  thankYouScreen = DEFAULT_THANK_YOU_SCREEN,
  logic = [],
  onExit,
}: FormPreviewProps) {
  return (
    <div className="respondent-theme-isolation">
      <RespondentFlow
        formId={formId}
        title={title}
        description={description}
        questions={questions}
        theme={theme}
        welcomeScreen={welcomeScreen}
        thankYouScreen={thankYouScreen}
        logic={logic}
        mode="preview"
        onExitPreview={onExit}
      />
    </div>
  );
}
