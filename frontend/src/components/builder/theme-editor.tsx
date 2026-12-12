"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Globe,
  Layers,
  Sparkles,
} from "lucide-react";
import { AnswerInput } from "@/components/respondent/answer-input";
import { ThankYouCard } from "@/components/respondent/thank-you-card";
import { Input } from "@/components/ui/input";
import {
  THEME_PRESETS,
  getThemeContainerStyle,
  getThemePrimaryButtonStyle,
  resetPageStyleOverride,
  resolvePageTheme,
  setPageStyleOverride,
} from "@/lib/form-theme";
import {
  findPageForSelected,
  getPageLayoutMode,
  resolveActivePageKey,
  resolveFormPages,
} from "@/lib/page-layout";
import { cn } from "@/lib/utils";
import type {
  BuilderSelectedPage,
  ComponentSize,
  FormTheme,
  PageAlignment,
  PageSpacing,
  PageStyleOverride,
  Question,
  ThankYouScreenConfig,
  ThemeBorderRadius,
  ThemeButtonStyle,
  ThemeFont,
  ThemeGradient,
  ThemePreset,
  WelcomeScreenConfig,
} from "@/types/form";
import { ComponentDesignPanel } from "./component-design-panel";
import { ThankYouCardPanel } from "./thank-you-card-panel";

export interface ThemeEditorProps {
  formTitle: string;
  questions: Question[];
  selectedPage: BuilderSelectedPage | null;
  onSelectPage: (page: BuilderSelectedPage) => void;
  theme: FormTheme;
  welcomeScreen: WelcomeScreenConfig;
  thankYouScreen: ThankYouScreenConfig;
  onSelectPreset: (preset: ThemePreset) => void;
  onThemeChange: (nextTheme: FormTheme) => void;
  onWelcomeChange: (nextWelcome: WelcomeScreenConfig) => void;
  onThankYouChange: (nextThankYou: ThankYouScreenConfig) => void;
}

const PRESET_LIST: Array<{ id: ThemePreset; label: string }> = [
  { id: "minimal", label: "Minimal" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "professional", label: "Professional" },
  { id: "colorful", label: "Colorful" },
];

export function ThemeEditor({
  formTitle,
  questions,
  selectedPage,
  onSelectPage,
  theme,
  welcomeScreen,
  thankYouScreen,
  onSelectPreset,
  onThemeChange,
  onWelcomeChange,
  onThankYouChange,
}: ThemeEditorProps) {
  const [globalOpen, setGlobalOpen] = useState(true);
  const [pageOpen, setPageOpen] = useState(true);
  const [applyToAllPages, setApplyToAllPages] = useState(true);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string>>(
    {}
  );

  // Resolve active page cleanly
  const activePage: BuilderSelectedPage =
    selectedPage ??
    (questions[0]
      ? { kind: "question", questionId: questions[0].id }
      : { kind: "welcome" });

  const layoutMode = getPageLayoutMode(theme.pageLayout);
  const resolvedPages = resolveFormPages(questions, theme.pageLayout, {
    includeEmptyCustom: true,
  });
  const activeResolvedPage = findPageForSelected(resolvedPages, activePage);
  const activePageKey = resolveActivePageKey(
    activePage,
    questions,
    theme.pageLayout
  );
  const activePageOverrides = theme.pageOverrides?.[activePageKey] ?? {};
  const hasPageOverrides = Object.keys(activePageOverrides).length > 0;
  const effectivePageTheme = resolvePageTheme(theme, activePageKey);

  const isPageScope = !applyToAllPages;
  const displayedTheme = isPageScope ? effectivePageTheme : theme;

  function updateScopedField<K extends keyof PageStyleOverride>(
    field: K,
    value: PageStyleOverride[K]
  ) {
    if (isPageScope) {
      onThemeChange(setPageStyleOverride(theme, activePageKey, { [field]: value }));
    } else {
      onThemeChange({ ...theme, [field]: value });
    }
  }

  function isFieldCustomized(field: keyof PageStyleOverride): boolean {
    return isPageScope && activePageOverrides[field] !== undefined;
  }

  function resetScopedField(field: keyof PageStyleOverride) {
    onThemeChange(resetPageStyleOverride(theme, activePageKey, field));
  }

  const activeQuestionIndex =
    activePage.kind === "question"
      ? questions.findIndex((q) => q.id === activePage.questionId)
      : activeResolvedPage?.questions[0]
        ? questions.findIndex((q) => q.id === activeResolvedPage.questions[0].id)
        : -1;
  const activeQuestion =
    activeQuestionIndex >= 0 ? questions[activeQuestionIndex] : null;

  const pageBadgeLabel =
    activePage.kind === "welcome"
      ? "Welcome page"
      : activePage.kind === "thank_you"
        ? "Thank You page"
        : layoutMode !== "one_per_page" && activeResolvedPage
          ? activeResolvedPage.title
          : activeQuestionIndex >= 0
            ? `Question ${activeQuestionIndex + 1}`
            : "Question page";

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-background lg:flex-row lg:overflow-hidden">
      {/* Left: Separated Global Design & Current Page Design */}
      <div className="w-full space-y-4 overflow-y-auto border-b border-border bg-surface p-4 sm:p-5 lg:w-[430px] lg:shrink-0 lg:border-b-0 lg:border-r">
        {/* Section A: Global & Scoped Formatting */}
        <CollapsibleSection
          title={isPageScope ? "Page Formatting" : "Global Design"}
          badge={isPageScope ? pageBadgeLabel : "All pages"}
          icon={<Globe className="h-3.5 w-3.5 text-secondary" />}
          open={globalOpen}
          onToggle={() => setGlobalOpen((prev) => !prev)}
        >
          <div className="space-y-4">
            {/* Formatting Scope Checkbox */}
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 rounded-lg border border-border bg-background/60 px-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyToAllPages}
                  onChange={(e) => setApplyToAllPages(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-primary">
                    Apply changes to all pages
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-secondary">
                    {applyToAllPages
                      ? "Changes update global defaults and all pages that inherit them. Existing page overrides stay intact."
                      : `Changes apply only to ${pageBadgeLabel}. Unedited settings inherit global defaults.`}
                  </span>
                </div>
              </label>

              {isPageScope && hasPageOverrides && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-[11px] text-secondary">
                  <span>
                    {pageBadgeLabel} has custom formatting overrides.
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onThemeChange(
                        resetPageStyleOverride(theme, activePageKey)
                      )
                    }
                    className="shrink-0 font-medium text-primary hover:underline cursor-pointer"
                  >
                    Reset to global
                  </button>
                </div>
              )}
            </div>

            {/* Theme Presets (global only) */}
            {!isPageScope && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-secondary">
                  Theme presets
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PRESET_LIST.map((item) => {
                    const presetTheme = THEME_PRESETS[item.id];
                    const isActive = theme.preset === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectPreset(item.id)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer",
                          isActive
                            ? "border-primary bg-hover text-primary"
                            : "border-border bg-surface text-primary hover:bg-hover/60"
                        )}
                      >
                        <span
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-black/10"
                          style={{
                            backgroundColor: presetTheme.backgroundColor,
                          }}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: presetTheme.accentColor }}
                          />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Colors */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
              <ColorField
                label="Background"
                value={displayedTheme.backgroundColor}
                scopeBadge={
                  isPageScope
                    ? isFieldCustomized("backgroundColor")
                      ? "Customized"
                      : "Inherited"
                    : undefined
                }
                onReset={
                  isFieldCustomized("backgroundColor")
                    ? () => resetScopedField("backgroundColor")
                    : undefined
                }
                onChange={(val) => updateScopedField("backgroundColor", val)}
              />
              <ColorField
                label="Accent"
                value={displayedTheme.accentColor}
                scopeBadge={
                  isPageScope
                    ? isFieldCustomized("accentColor")
                      ? "Customized"
                      : "Inherited"
                    : undefined
                }
                onReset={
                  isFieldCustomized("accentColor")
                    ? () => resetScopedField("accentColor")
                    : undefined
                }
                onChange={(val) => updateScopedField("accentColor", val)}
              />
              <ColorField
                label="Text"
                value={displayedTheme.textColor}
                scopeBadge={
                  isPageScope
                    ? isFieldCustomized("textColor")
                      ? "Customized"
                      : "Inherited"
                    : undefined
                }
                onReset={
                  isFieldCustomized("textColor")
                    ? () => resetScopedField("textColor")
                    : undefined
                }
                onChange={(val) => updateScopedField("textColor", val)}
              />
            </div>

            {/* Typography, Navigation Button & Layout */}
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Font family"
                value={displayedTheme.fontFamily}
                isCustomized={isFieldCustomized("fontFamily")}
                onReset={
                  isFieldCustomized("fontFamily")
                    ? () => resetScopedField("fontFamily")
                    : undefined
                }
                onChange={(val) =>
                  updateScopedField("fontFamily", val as ThemeFont)
                }
                options={[
                  { value: "inter", label: "Inter" },
                  { value: "plus_jakarta", label: "Plus Jakarta" },
                  { value: "serif", label: "Editorial Serif" },
                  { value: "mono", label: "Monospace" },
                ]}
              />
              <SelectField
                label="Heading scale"
                value={displayedTheme.headingScale ?? "md"}
                isCustomized={isFieldCustomized("headingScale")}
                onReset={
                  isFieldCustomized("headingScale")
                    ? () => resetScopedField("headingScale")
                    : undefined
                }
                onChange={(val) =>
                  updateScopedField("headingScale", val as ComponentSize)
                }
                options={[
                  { value: "sm", label: "Compact" },
                  { value: "md", label: "Standard" },
                  { value: "lg", label: "Large" },
                ]}
              />
              <SelectField
                label="Layout spacing"
                value={displayedTheme.layoutSpacing ?? "comfortable"}
                isCustomized={isFieldCustomized("layoutSpacing")}
                onReset={
                  isFieldCustomized("layoutSpacing")
                    ? () => resetScopedField("layoutSpacing")
                    : undefined
                }
                onChange={(val) =>
                  updateScopedField("layoutSpacing", val as PageSpacing)
                }
                options={[
                  { value: "compact", label: "Compact" },
                  { value: "comfortable", label: "Comfortable" },
                  { value: "spacious", label: "Spacious" },
                ]}
              />
              <SelectField
                label="Nav button style"
                value={displayedTheme.buttonStyle}
                isCustomized={isFieldCustomized("buttonStyle")}
                onReset={
                  isFieldCustomized("buttonStyle")
                    ? () => resetScopedField("buttonStyle")
                    : undefined
                }
                onChange={(val) =>
                  updateScopedField("buttonStyle", val as ThemeButtonStyle)
                }
                options={[
                  { value: "filled", label: "Filled" },
                  { value: "outline", label: "Outline" },
                  { value: "soft", label: "Soft" },
                ]}
              />
              <SelectField
                label="Nav button radius"
                value={displayedTheme.borderRadius}
                isCustomized={isFieldCustomized("borderRadius")}
                onReset={
                  isFieldCustomized("borderRadius")
                    ? () => resetScopedField("borderRadius")
                    : undefined
                }
                onChange={(val) =>
                  updateScopedField("borderRadius", val as ThemeBorderRadius)
                }
                options={[
                  { value: "none", label: "Sharp (0px)" },
                  { value: "sm", label: "Small (4px)" },
                  { value: "md", label: "Medium (8px)" },
                  { value: "lg", label: "Large (14px)" },
                  { value: "full", label: "Pill" },
                ]}
              />
              <SelectField
                label="Background gradient"
                value={displayedTheme.backgroundGradient}
                isCustomized={isFieldCustomized("backgroundGradient")}
                onReset={
                  isFieldCustomized("backgroundGradient")
                    ? () => resetScopedField("backgroundGradient")
                    : undefined
                }
                onChange={(val) =>
                  updateScopedField("backgroundGradient", val as ThemeGradient)
                }
                options={[
                  { value: "none", label: "None" },
                  { value: "warm_sunset", label: "Warm Sunset" },
                  { value: "cool_mist", label: "Cool Mist" },
                  { value: "midnight", label: "Midnight" },
                  { value: "mint", label: "Mint" },
                ]}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-primary">
                  Background image URL (optional)
                </span>
                {isFieldCustomized("backgroundImageUrl") && (
                  <button
                    type="button"
                    onClick={() => resetScopedField("backgroundImageUrl")}
                    className="text-[11px] font-medium text-secondary hover:text-primary cursor-pointer"
                  >
                    Use global
                  </button>
                )}
              </div>
              <Input
                value={displayedTheme.backgroundImageUrl ?? ""}
                onChange={(e) =>
                  updateScopedField(
                    "backgroundImageUrl",
                    e.target.value || null
                  )
                }
                placeholder="https://example.com/background.jpg"
                helperText="Only https:// or http:// image URLs are accepted."
              />
            </div>
          </div>
        </CollapsibleSection>

        {/* Section B: Current Page Design */}
        <CollapsibleSection
          title="Current Page Design"
          badge={pageBadgeLabel}
          icon={<Layers className="h-3.5 w-3.5 text-secondary" />}
          open={pageOpen}
          onToggle={() => setPageOpen((prev) => !prev)}
        >
          {activePage.kind === "welcome" ? (
            <div className="space-y-4">
              {!welcomeScreen.enabled && (
                <p className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-secondary">
                  Welcome screen is disabled in the Questions tab. Changes made
                  here are saved if you re-enable it.
                </p>
              )}

              <Input
                label="Welcome heading"
                value={welcomeScreen.heading ?? ""}
                onChange={(e) =>
                  onWelcomeChange({ ...welcomeScreen, heading: e.target.value })
                }
                placeholder={formTitle || "Form title (default)"}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="design-welcome-desc"
                  className="block text-[13px] font-medium text-primary"
                >
                  Welcome description
                </label>
                <textarea
                  id="design-welcome-desc"
                  rows={2}
                  value={welcomeScreen.description ?? ""}
                  onChange={(e) =>
                    onWelcomeChange({
                      ...welcomeScreen,
                      description: e.target.value,
                    })
                  }
                  placeholder="Optional welcome message..."
                  className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-[13px] text-primary placeholder:text-secondary/70 focus:border-primary focus:outline-none"
                />
              </div>

              <Input
                label="Start button text"
                value={welcomeScreen.buttonText}
                onChange={(e) =>
                  onWelcomeChange({
                    ...welcomeScreen,
                    buttonText: e.target.value,
                  })
                }
                placeholder="Start"
              />

              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="Alignment"
                  value={welcomeScreen.alignment ?? "left"}
                  onChange={(val) =>
                    onWelcomeChange({
                      ...welcomeScreen,
                      alignment: val as PageAlignment,
                    })
                  }
                  options={[
                    { value: "left", label: "Left aligned" },
                    { value: "center", label: "Centered" },
                  ]}
                />
                <SelectField
                  label="Welcome spacing"
                  value={
                    welcomeScreen.spacing ??
                    theme.layoutSpacing ??
                    "comfortable"
                  }
                  onChange={(val) =>
                    onWelcomeChange({
                      ...welcomeScreen,
                      spacing: val as PageSpacing,
                    })
                  }
                  options={[
                    { value: "compact", label: "Compact" },
                    { value: "comfortable", label: "Comfortable" },
                    { value: "spacious", label: "Spacious" },
                  ]}
                />
              </div>
            </div>
          ) : activePage.kind === "thank_you" ? (
            <div className="space-y-4">
              {!thankYouScreen.enabled && (
                <p className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-secondary">
                  Thank You screen is disabled in the Questions tab. Changes
                  made here are saved if you re-enable it.
                </p>
              )}

              <Input
                label="Thank You heading"
                value={thankYouScreen.heading}
                onChange={(e) =>
                  onThankYouChange({
                    ...thankYouScreen,
                    heading: e.target.value,
                  })
                }
                placeholder="Thank you!"
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="design-thankyou-desc"
                  className="block text-[13px] font-medium text-primary"
                >
                  Thank You description
                </label>
                <textarea
                  id="design-thankyou-desc"
                  rows={2}
                  value={thankYouScreen.description ?? ""}
                  onChange={(e) =>
                    onThankYouChange({
                      ...thankYouScreen,
                      description: e.target.value,
                    })
                  }
                  placeholder="Your response has been recorded."
                  className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-[13px] text-primary placeholder:text-secondary/70 focus:border-primary focus:outline-none"
                />
              </div>

              <Input
                label="Completion button text"
                value={thankYouScreen.buttonText}
                onChange={(e) =>
                  onThankYouChange({
                    ...thankYouScreen,
                    buttonText: e.target.value,
                  })
                }
                placeholder="Back to start"
              />

              <SelectField
                label="Content alignment"
                value={thankYouScreen.alignment ?? "center"}
                onChange={(val) =>
                  onThankYouChange({
                    ...thankYouScreen,
                    alignment: val as PageAlignment,
                  })
                }
                options={[
                  { value: "center", label: "Centered" },
                  { value: "left", label: "Left aligned" },
                ]}
              />

              <ThankYouCardPanel
                thankYouScreen={thankYouScreen}
                effectiveTheme={effectivePageTheme}
                onChange={onThankYouChange}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Question heading & description typography */}
              <div className="grid grid-cols-2 gap-3">
                <SelectField
                  label="Question title size"
                  value={
                    displayedTheme.questionTitleSize ??
                    displayedTheme.headingScale ??
                    "md"
                  }
                  isCustomized={isFieldCustomized("questionTitleSize")}
                  onReset={
                    isFieldCustomized("questionTitleSize")
                      ? () => resetScopedField("questionTitleSize")
                      : undefined
                  }
                  onChange={(val) =>
                    updateScopedField("questionTitleSize", val as ComponentSize)
                  }
                  options={[
                    { value: "sm", label: "Compact" },
                    { value: "md", label: "Standard" },
                    { value: "lg", label: "Large" },
                  ]}
                />
                <SelectField
                  label="Description size"
                  value={displayedTheme.questionDescriptionSize ?? "md"}
                  isCustomized={isFieldCustomized("questionDescriptionSize")}
                  onReset={
                    isFieldCustomized("questionDescriptionSize")
                      ? () => resetScopedField("questionDescriptionSize")
                      : undefined
                  }
                  onChange={(val) =>
                    updateScopedField(
                      "questionDescriptionSize",
                      val as ComponentSize
                    )
                  }
                  options={[
                    { value: "sm", label: "Compact" },
                    { value: "md", label: "Standard" },
                    { value: "lg", label: "Large" },
                  ]}
                />
              </div>

              {activeQuestion ? (
                <ComponentDesignPanel
                  theme={theme}
                  selectedType={activeQuestion.type}
                  onThemeChange={onThemeChange}
                />
              ) : (
                <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-xs text-secondary">
                  Add a question in the Questions tab to customize its component
                  appearance.
                </p>
              )}
            </div>
          )}
        </CollapsibleSection>
      </div>

      {/* Right: Single-Page Sample Preview */}
      <div className="flex flex-1 flex-col overflow-y-auto p-5 sm:p-8">
        {/* Page switcher bar synced with Questions tab */}
        <div className="mx-auto mb-5 flex w-full max-w-xl flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5">
          <button
            type="button"
            onClick={() => onSelectPage({ kind: "welcome" })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              activePage.kind === "welcome"
                ? "bg-primary text-action-fg"
                : "text-secondary hover:bg-hover hover:text-primary"
            )}
          >
            <Sparkles className="h-3 w-3" />
            <span>Welcome</span>
          </button>

          {resolvedPages.map((page, idx) => {
            const isSel = activeResolvedPage?.id === page.id;
            const target: BuilderSelectedPage =
              layoutMode === "one_per_page" && page.questions[0]
                ? { kind: "question", questionId: page.questions[0].id }
                : { kind: "page", pageId: page.id };

            return (
              <button
                key={page.id}
                type="button"
                onClick={() => onSelectPage(target)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer",
                  isSel
                    ? "bg-primary text-action-fg"
                    : "text-secondary hover:bg-hover hover:text-primary"
                )}
              >
                {layoutMode === "one_per_page" ? `Q${idx + 1}` : page.title}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onSelectPage({ kind: "thank_you" })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              activePage.kind === "thank_you"
                ? "bg-primary text-action-fg"
                : "text-secondary hover:bg-hover hover:text-primary"
            )}
          >
            <CheckCircle2 className="h-3 w-3" />
            <span>Thank You</span>
          </button>
        </div>

        {/* Single active page canvas */}
        <div className="my-auto flex w-full justify-center">
          <div
            className="w-full max-w-xl rounded-2xl border border-black/10 p-8 shadow-sm transition-all sm:p-10"
            style={getThemeContainerStyle(effectivePageTheme)}
          >
            {activePage.kind === "welcome" ? (
              <WelcomeSamplePreview
                formTitle={formTitle}
                theme={effectivePageTheme}
                welcomeScreen={welcomeScreen}
              />
            ) : activePage.kind === "thank_you" ? (
              <div className="flex justify-center">
                <ThankYouCard
                  thankYouScreen={thankYouScreen}
                  effectiveTheme={effectivePageTheme}
                  descriptionText={
                    thankYouScreen.description?.trim() ||
                    "Your response has been recorded."
                  }
                />
              </div>
            ) : activeResolvedPage ? (
              activeResolvedPage.questions.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-medium">
                    {activeResolvedPage.title} has no questions yet
                  </p>
                  <p className="mt-1 text-xs opacity-75">
                    Add or move questions into this page in the Questions tab.
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {activeResolvedPage.questions.map((q) => {
                    const qIdx = questions.findIndex((item) => item.id === q.id);
                    return (
                      <QuestionSamplePreview
                        key={q.id}
                        question={q}
                        questionNumber={qIdx >= 0 ? qIdx + 1 : 1}
                        theme={effectivePageTheme}
                        value={previewAnswers[q.id] ?? ""}
                        onChange={(val) =>
                          setPreviewAnswers((prev) => ({
                            ...prev,
                            [q.id]: val,
                          }))
                        }
                      />
                    );
                  })}
                </div>
              )
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm font-medium">No questions yet</p>
                <p className="mt-1 text-xs opacity-75">
                  Add a question in the Questions tab or select Welcome / Thank
                  You above to preview.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function WelcomeSamplePreview({
  formTitle,
  theme,
  welcomeScreen,
}: {
  formTitle: string;
  theme: FormTheme;
  welcomeScreen: WelcomeScreenConfig;
}) {
  const align = welcomeScreen.alignment ?? "left";
  const spacing = welcomeScreen.spacing ?? theme.layoutSpacing ?? "comfortable";
  const padClass =
    spacing === "compact"
      ? "py-2"
      : spacing === "spacious"
        ? "py-10"
        : "py-5";
  const headingScale = theme.headingScale ?? "md";
  const headingClass =
    headingScale === "sm"
      ? "text-xl sm:text-2xl"
      : headingScale === "lg"
        ? "text-3xl sm:text-4xl"
        : "text-2xl sm:text-3xl";

  return (
    <div className={cn(padClass, align === "center" ? "text-center" : "text-left")}>
      <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
        Welcome preview
      </p>
      <h3 className={cn("mt-3 font-semibold tracking-tight", headingClass)}>
        {welcomeScreen.heading?.trim() || formTitle || "Untitled form"}
      </h3>
      <p className="mt-3 text-sm leading-relaxed opacity-80 sm:text-base">
        {welcomeScreen.description?.trim() ||
          "This is how your welcome screen will look to respondents."}
      </p>
      <div
        className={cn(
          "mt-7 flex",
          align === "center" ? "justify-center" : "justify-start"
        )}
      >
        <span
          className="inline-flex h-10 items-center gap-2 px-5 text-sm font-medium transition-all"
          style={getThemePrimaryButtonStyle(theme)}
        >
          <span>{welcomeScreen.buttonText.trim() || "Start"}</span>
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

function QuestionSamplePreview({
  question,
  questionNumber,
  theme,
  value,
  onChange,
}: {
  question: Question;
  questionNumber: number;
  theme: FormTheme;
  value: string;
  onChange: (val: string) => void;
}) {
  const titleSize = theme.questionTitleSize ?? theme.headingScale ?? "md";
  const descSize = theme.questionDescriptionSize ?? "md";

  return (
    <div>
      <div className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums opacity-75">
        <span>{questionNumber}</span>
        <ArrowRight className="h-3 w-3" aria-hidden="true" />
      </div>

      <h3
        className={cn(
          "mt-3 font-semibold tracking-tight",
          titleSize === "sm"
            ? "text-lg sm:text-xl"
            : titleSize === "lg"
              ? "text-2xl sm:text-3xl"
              : "text-xl sm:text-2xl"
        )}
      >
        {question.title || "Untitled question"}
        {question.required && (
          <span className="ml-1 text-error" aria-hidden="true">
            *
          </span>
        )}
      </h3>

      {question.description?.trim() && (
        <p
          className={cn(
            "mt-2 leading-relaxed opacity-80",
            descSize === "sm"
              ? "text-xs sm:text-sm"
              : descSize === "lg"
                ? "text-base"
                : "text-sm"
          )}
        >
          {question.description}
        </p>
      )}

      <div className="mt-6">
        <AnswerInput
          question={question}
          value={value}
          onChange={onChange}
          theme={theme}
        />
      </div>
    </div>
  );
}

function CollapsibleSection({
  title,
  badge,
  icon,
  open,
  onToggle,
  children,
}: {
  title: string;
  badge: string;
  icon: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-surface">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
            {title}
          </span>
          <span className="truncate rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-secondary">
            {badge}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-secondary transition-transform",
            open && "rotate-180"
          )}
        />
      </button>
      {open && <div className="border-t border-border p-4">{children}</div>}
    </section>
  );
}

function ColorField({
  label,
  value,
  scopeBadge,
  onReset,
  onChange,
}: {
  label: string;
  value: string;
  scopeBadge?: "Inherited" | "Customized";
  onReset?: () => void;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-primary">{label}</label>
        <div className="flex items-center gap-1.5">
          {scopeBadge && (
            <span
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-medium",
                scopeBadge === "Customized"
                  ? "bg-primary/10 text-primary"
                  : "text-secondary"
              )}
            >
              {scopeBadge}
            </span>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-[10px] font-medium text-secondary hover:text-primary cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2 py-1.5">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#262627"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={`${label} color picker`}
          className="h-6 w-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} hex value`}
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-primary focus:outline-none"
        />
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  isCustomized,
  onReset,
  onChange,
  options,
}: {
  label: string;
  value: string;
  isCustomized?: boolean;
  onReset?: () => void;
  onChange: (val: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-1">
        <label className="truncate text-xs font-medium text-primary">
          {label}
        </label>
        {onReset && isCustomized && (
          <button
            type="button"
            onClick={onReset}
            className="shrink-0 text-[10px] font-medium text-secondary hover:text-primary cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-9 w-full rounded-lg border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none",
          isCustomized ? "border-primary/60" : "border-border"
        )}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
