"use client";

import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  THEME_PRESETS,
  getThemeContainerStyle,
  getThemePrimaryButtonStyle,
} from "@/lib/form-theme";
import { cn } from "@/lib/utils";
import type {
  FormTheme,
  ThankYouScreenConfig,
  ThemeBorderRadius,
  ThemeButtonStyle,
  ThemeFont,
  ThemeGradient,
  ThemePreset,
  WelcomeScreenConfig,
} from "@/types/form";

export interface ThemeEditorProps {
  formTitle: string;
  theme: FormTheme;
  welcomeScreen: WelcomeScreenConfig;
  thankYouScreen: ThankYouScreenConfig;
  onSelectPreset: (preset: ThemePreset) => void;
  onThemeChange: (nextTheme: FormTheme) => void;
  onWelcomeChange: (nextWelcome: WelcomeScreenConfig) => void;
  onWelcomeToggle: (enabled: boolean) => void;
  onThankYouChange: (nextThankYou: ThankYouScreenConfig) => void;
  onThankYouToggle: (enabled: boolean) => void;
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
  theme,
  welcomeScreen,
  thankYouScreen,
  onSelectPreset,
  onThemeChange,
  onWelcomeChange,
  onWelcomeToggle,
  onThankYouChange,
  onThankYouToggle,
}: ThemeEditorProps) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-background lg:flex-row lg:overflow-hidden">
      {/* Left: Customization controls */}
      <div className="w-full space-y-6 overflow-y-auto border-b border-border bg-surface p-5 sm:p-6 lg:w-[420px] lg:shrink-0 lg:border-b-0 lg:border-r">
        {/* Presets */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Theme presets
          </h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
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
                    style={{ backgroundColor: presetTheme.backgroundColor }}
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
        </section>

        {/* Colors */}
        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Colors
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <ColorField
              label="Background"
              value={theme.backgroundColor}
              onChange={(val) =>
                onThemeChange({ ...theme, backgroundColor: val })
              }
            />
            <ColorField
              label="Accent"
              value={theme.accentColor}
              onChange={(val) => onThemeChange({ ...theme, accentColor: val })}
            />
            <ColorField
              label="Text"
              value={theme.textColor}
              onChange={(val) => onThemeChange({ ...theme, textColor: val })}
            />
          </div>
        </section>

        {/* Typography & Style */}
        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Typography & Controls
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Font"
              value={theme.fontFamily}
              onChange={(val) =>
                onThemeChange({ ...theme, fontFamily: val as ThemeFont })
              }
              options={[
                { value: "inter", label: "Inter" },
                { value: "plus_jakarta", label: "Plus Jakarta" },
                { value: "serif", label: "Editorial Serif" },
                { value: "mono", label: "Monospace" },
              ]}
            />
            <SelectField
              label="Button style"
              value={theme.buttonStyle}
              onChange={(val) =>
                onThemeChange({
                  ...theme,
                  buttonStyle: val as ThemeButtonStyle,
                })
              }
              options={[
                { value: "filled", label: "Filled" },
                { value: "outline", label: "Outline" },
                { value: "soft", label: "Soft" },
              ]}
            />
            <SelectField
              label="Border radius"
              value={theme.borderRadius}
              onChange={(val) =>
                onThemeChange({
                  ...theme,
                  borderRadius: val as ThemeBorderRadius,
                })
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
              value={theme.backgroundGradient}
              onChange={(val) =>
                onThemeChange({
                  ...theme,
                  backgroundGradient: val as ThemeGradient,
                })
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

          <Input
            label="Background image URL (optional)"
            value={theme.backgroundImageUrl ?? ""}
            onChange={(e) =>
              onThemeChange({
                ...theme,
                backgroundImageUrl: e.target.value || null,
              })
            }
            placeholder="https://example.com/background.jpg"
            helperText="Only https:// or http:// image URLs are accepted."
          />
        </section>

        {/* Welcome Screen */}
        <section className="space-y-3 border-t border-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Welcome screen
            </h2>
            <button
              type="button"
              role="switch"
              aria-checked={welcomeScreen.enabled}
              aria-label="Enable welcome screen"
              onClick={() => onWelcomeToggle(!welcomeScreen.enabled)}
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                welcomeScreen.enabled ? "bg-primary" : "bg-border"
              )}
            >
              <span
                className={cn(
                  "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                  welcomeScreen.enabled ? "translate-x-4.5" : "translate-x-1"
                )}
              />
            </button>
          </div>

          {welcomeScreen.enabled ? (
            <>
              <Input
                label="Heading"
                value={welcomeScreen.heading ?? ""}
                onChange={(e) =>
                  onWelcomeChange({ ...welcomeScreen, heading: e.target.value })
                }
                placeholder={formTitle || "Form title (default)"}
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="welcome-description"
                  className="block text-[13px] font-medium text-primary"
                >
                  Description
                </label>
                <textarea
                  id="welcome-description"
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
            </>
          ) : (
            <p className="text-xs text-secondary">
              Disabled — respondents go directly to the first question.
            </p>
          )}
        </section>

        {/* Thank-You Screen */}
        <section className="space-y-3 border-t border-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Thank-you screen
            </h2>
            <button
              type="button"
              role="switch"
              aria-checked={thankYouScreen.enabled}
              aria-label="Enable thank-you screen"
              onClick={() => onThankYouToggle(!thankYouScreen.enabled)}
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
                thankYouScreen.enabled ? "bg-primary" : "bg-border"
              )}
            >
              <span
                className={cn(
                  "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                  thankYouScreen.enabled ? "translate-x-4.5" : "translate-x-1"
                )}
              />
            </button>
          </div>

          {thankYouScreen.enabled ? (
            <>
              <Input
                label="Heading"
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
                  htmlFor="thankyou-description"
                  className="block text-[13px] font-medium text-primary"
                >
                  Description
                </label>
                <textarea
                  id="thankyou-description"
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
            </>
          ) : (
            <p className="text-xs text-secondary">
              Disabled — respondents see a simple confirmation after submitting.
            </p>
          )}
        </section>
      </div>

      {/* Right: Immediate live theme preview */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div
          className="w-full max-w-xl rounded-2xl border border-black/10 p-8 shadow-sm transition-all sm:p-12"
          style={getThemeContainerStyle(theme)}
        >
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
            Live theme preview
          </p>
          <h3 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
            {welcomeScreen.heading?.trim() || formTitle || "Untitled form"}
          </h3>
          <p className="mt-3 text-sm leading-relaxed opacity-80 sm:text-base">
            {welcomeScreen.description?.trim() ||
              "This is how your welcome screen, typography, and buttons will look to respondents."}
          </p>
          <div className="mt-7">
            <span
              className="inline-flex h-10 items-center gap-2 px-5 text-sm font-medium transition-all"
              style={getThemePrimaryButtonStyle(theme)}
            >
              <span>{welcomeScreen.buttonText.trim() || "Start"}</span>
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-primary">{label}</label>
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
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-primary">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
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
