"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  COMPONENT_CAPABILITIES,
  COMPONENT_PRESET_META,
  resolveComponentStyle,
} from "@/lib/component-design";
import { cn } from "@/lib/utils";
import type {
  ComponentBlur,
  ComponentFocusStyle,
  ComponentHoverStyle,
  ComponentPreset,
  ComponentSelectedStyle,
  ComponentShadow,
  ComponentSize,
  ComponentSpacing,
  ComponentStyleConfig,
  ComponentVariant,
  FormTheme,
  QuestionType,
  RatingShape,
  ThemeBorderRadius,
} from "@/types/form";

export interface ComponentDesignPanelProps {
  theme: FormTheme;
  selectedType: QuestionType;
  onThemeChange: (nextTheme: FormTheme) => void;
}

export function ComponentDesignPanel({
  theme,
  selectedType,
  onThemeChange,
}: ComponentDesignPanelProps) {
  const globalPreset: ComponentPreset = theme.componentPreset ?? "classic";
  const resolved = resolveComponentStyle(theme, selectedType);
  const spec = COMPONENT_CAPABILITIES[selectedType];

  function updateTypeStyle(patch: Partial<ComponentStyleConfig>) {
    const existing = theme.componentStyles?.[selectedType] ?? {};
    onThemeChange({
      ...theme,
      componentStyles: {
        ...(theme.componentStyles ?? {}),
        [selectedType]: {
          ...existing,
          ...patch,
        },
      },
    });
  }

  function handleResetType() {
    const nextStyles = { ...(theme.componentStyles ?? {}) };
    delete nextStyles[selectedType];
    onThemeChange({
      ...theme,
      componentStyles: nextStyles,
    });
  }

  const isUnderlineText =
    resolved.variant === "underline" || resolved.variant === "transparent";

  return (
    <section className="space-y-5 border-t border-border pt-5">
      {/* A. Global Component Preset */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-secondary">
          Component style preset
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {COMPONENT_PRESET_META.map((preset) => {
            const isActive = globalPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onThemeChange({ ...theme, componentPreset: preset.id })
                }
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer",
                  isActive
                    ? "border-primary bg-hover text-primary"
                    : "border-border bg-surface text-primary hover:bg-hover/60"
                )}
              >
                <div className="text-[13px] font-medium">{preset.label}</div>
                <div className="mt-0.5 text-[11px] text-secondary">
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* B. Auto-detected component controls header */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
          {spec.label} styling
        </h3>
        {resolved.hasOverride && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetType}
            className="h-7 px-2 text-xs text-secondary hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </Button>
        )}
      </div>

      {/* C. Component-Specific Controls */}
      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
        <div className="grid grid-cols-2 gap-3">
          <MiniSelect
            label="Variant"
            value={resolved.variant}
            onChange={(val) =>
              updateTypeStyle({ variant: val as ComponentVariant })
            }
            options={spec.variants}
          />

          {spec.supportsShape && (
            <MiniSelect
              label="Button shape"
              value={resolved.shape}
              onChange={(val) => updateTypeStyle({ shape: val as RatingShape })}
              options={[
                { value: "square", label: "Square" },
                { value: "circle", label: "Circle" },
                { value: "pill", label: "Pill" },
              ]}
            />
          )}

          {spec.supportsSize && (
            <MiniSelect
              label={spec.sizeLabel}
              value={resolved.size}
              onChange={(val) =>
                updateTypeStyle({ size: val as ComponentSize })
              }
              options={[
                { value: "sm", label: "Compact" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          )}

          {spec.supportsSpacing && (
            <MiniSelect
              label="Spacing"
              value={resolved.spacing}
              onChange={(val) =>
                updateTypeStyle({ spacing: val as ComponentSpacing })
              }
              options={[
                { value: "compact", label: "Compact" },
                { value: "comfortable", label: "Comfortable" },
                { value: "spacious", label: "Spacious" },
              ]}
            />
          )}

          {!isUnderlineText && !spec.supportsShape && (
            <MiniSelect
              label="Corner radius"
              value={resolved.borderRadius}
              onChange={(val) =>
                updateTypeStyle({ borderRadius: val as ThemeBorderRadius })
              }
              options={[
                { value: "none", label: "Sharp (0px)" },
                { value: "sm", label: "Small (6px)" },
                { value: "md", label: "Medium (10px)" },
                { value: "lg", label: "Large (14px)" },
                { value: "full", label: "Pill" },
              ]}
            />
          )}

          <MiniSelect
            label="Border width"
            value={String(resolved.borderWidth)}
            onChange={(val) => updateTypeStyle({ borderWidth: Number(val) })}
            options={[
              { value: "0", label: "None (0px)" },
              { value: "1", label: "Thin (1px)" },
              { value: "2", label: "Medium (2px)" },
              { value: "3", label: "Thick (3px)" },
            ]}
          />

          <MiniSelect
            label="Shadow"
            value={resolved.shadow}
            onChange={(val) =>
              updateTypeStyle({ shadow: val as ComponentShadow })
            }
            options={[
              { value: "none", label: "None" },
              { value: "sm", label: "Subtle" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Elevated" },
            ]}
          />

          <MiniSelect
            label="Backdrop blur"
            value={resolved.blur}
            onChange={(val) => updateTypeStyle({ blur: val as ComponentBlur })}
            options={[
              { value: "none", label: "None" },
              { value: "sm", label: "Soft (6px)" },
              { value: "md", label: "Glass (12px)" },
              { value: "lg", label: "Heavy (20px)" },
            ]}
          />

          <MiniSelect
            label="Hover state"
            value={resolved.hoverStyle}
            onChange={(val) =>
              updateTypeStyle({ hoverStyle: val as ComponentHoverStyle })
            }
            options={[
              { value: "subtle", label: "Subtle tint" },
              { value: "accent", label: "Accent border" },
              { value: "lift", label: "Lift" },
              { value: "none", label: "None" },
            ]}
          />

          <MiniSelect
            label="Focus state"
            value={resolved.focusStyle}
            onChange={(val) =>
              updateTypeStyle({ focusStyle: val as ComponentFocusStyle })
            }
            options={[
              { value: "accent", label: "Accent border" },
              { value: "ring", label: "Focus ring" },
              { value: "glow", label: "Accent glow" },
            ]}
          />

          {spec.supportsSelectedStyle && (
            <MiniSelect
              label="Selected state"
              value={resolved.selectedStyle}
              onChange={(val) =>
                updateTypeStyle({
                  selectedStyle: val as ComponentSelectedStyle,
                })
              }
              options={[
                { value: "accent", label: "Accent tint" },
                { value: "solid", label: "Solid accent" },
                { value: "outline", label: "Accent outline" },
                { value: "soft", label: "Soft highlight" },
              ]}
            />
          )}
        </div>

        {/* Opacity slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-primary">Background opacity</span>
            <span className="text-secondary tabular-nums">
              {resolved.backgroundOpacity}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={resolved.backgroundOpacity}
            onChange={(e) =>
              updateTypeStyle({ backgroundOpacity: Number(e.target.value) })
            }
            aria-label="Background opacity"
            className="w-full accent-primary cursor-pointer"
          />
        </div>
      </div>
    </section>
  );
}

function MiniSelect({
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
      <label className="block text-[11px] font-medium text-secondary">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full rounded-md border border-border bg-surface px-2 text-xs text-primary focus:border-primary focus:outline-none"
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
