"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resolveThankYouCardStyle } from "@/lib/form-theme";
import { cn } from "@/lib/utils";
import type {
  ComponentShadow,
  ComponentSize,
  FormTheme,
  PageSpacing,
  ThankYouCardConfig,
  ThankYouCardWidth,
  ThankYouIconVariant,
  ThankYouScreenConfig,
  ThemeBorderRadius,
  ThemeButtonStyle,
  ThemeFont,
} from "@/types/form";

export interface ThankYouCardPanelProps {
  thankYouScreen: ThankYouScreenConfig;
  effectiveTheme: FormTheme;
  onChange: (nextThankYou: ThankYouScreenConfig) => void;
}

export function ThankYouCardPanel({
  thankYouScreen,
  effectiveTheme,
  onChange,
}: ThankYouCardPanelProps) {
  const card = thankYouScreen.card ?? {};
  const resolved = resolveThankYouCardStyle(thankYouScreen, effectiveTheme);
  const hasAnyCardOverride = Object.keys(card).length > 0;
  const iconVisible = resolved.iconVariant !== "none";

  function updateCard(patch: Partial<ThankYouCardConfig>) {
    onChange({
      ...thankYouScreen,
      card: {
        ...card,
        ...patch,
      },
    });
  }

  function resetCardField(field: keyof ThankYouCardConfig) {
    const nextCard = { ...card };
    delete nextCard[field];
    onChange({
      ...thankYouScreen,
      card: Object.keys(nextCard).length > 0 ? nextCard : undefined,
    });
  }

  function handleResetAllCard() {
    onChange({
      ...thankYouScreen,
      showIcon: true,
      card: undefined,
    });
  }

  function handleToggleShowIcon() {
    const nextVisible = !iconVisible;
    onChange({
      ...thankYouScreen,
      showIcon: nextVisible,
      card: {
        ...card,
        iconVariant: nextVisible ? "circle_check" : "none",
      },
    });
  }

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-secondary">
          Thank You Card Design
        </h3>
        {hasAnyCardOverride && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetAllCard}
            className="h-7 px-2 text-xs text-secondary hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset to global</span>
          </Button>
        )}
      </div>

      {/* Card Appearance */}
      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
          Card appearance
        </p>

        <div className="grid grid-cols-2 gap-3">
          <CardColorField
            label="Background"
            value={resolved.backgroundColor}
            isCustomized={Boolean(card.backgroundColor)}
            onReset={() => resetCardField("backgroundColor")}
            onChange={(val) => updateCard({ backgroundColor: val })}
          />
          <CardColorField
            label="Border"
            value={resolved.borderColor}
            isCustomized={Boolean(card.borderColor)}
            onReset={() => resetCardField("borderColor")}
            onChange={(val) => updateCard({ borderColor: val })}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-primary">Card opacity</span>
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
              updateCard({ backgroundOpacity: Number(e.target.value) })
            }
            aria-label="Card background opacity"
            className="w-full accent-primary cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <CardSelect
            label="Border width"
            value={String(resolved.borderWidth)}
            onChange={(val) => updateCard({ borderWidth: Number(val) })}
            options={[
              { value: "0", label: "None (0px)" },
              { value: "1", label: "Thin (1px)" },
              { value: "2", label: "Medium (2px)" },
              { value: "3", label: "Thick (3px)" },
            ]}
          />
          <CardSelect
            label="Corner radius"
            value={resolved.borderRadius}
            onChange={(val) =>
              updateCard({ borderRadius: val as ThemeBorderRadius })
            }
            options={[
              { value: "none", label: "Sharp (0px)" },
              { value: "sm", label: "Small (6px)" },
              { value: "md", label: "Medium (10px)" },
              { value: "lg", label: "Large (14px)" },
              { value: "full", label: "Pill" },
            ]}
          />
          <CardSelect
            label="Shadow"
            value={resolved.shadow}
            onChange={(val) =>
              updateCard({ shadow: val as ComponentShadow })
            }
            options={[
              { value: "none", label: "None" },
              { value: "sm", label: "Subtle" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Elevated" },
            ]}
          />
          <CardSelect
            label="Card width"
            value={resolved.width}
            onChange={(val) => updateCard({ width: val as ThankYouCardWidth })}
            options={[
              { value: "compact", label: "Compact" },
              { value: "medium", label: "Medium" },
              { value: "wide", label: "Wide" },
            ]}
          />
          <CardSelect
            label="Card padding"
            value={resolved.padding}
            isCustomized={Boolean(card.padding)}
            onReset={() => resetCardField("padding")}
            onChange={(val) => updateCard({ padding: val as PageSpacing })}
            options={[
              { value: "compact", label: "Compact" },
              { value: "comfortable", label: "Comfortable" },
              { value: "spacious", label: "Spacious" },
            ]}
          />
        </div>
      </div>

      {/* Success Icon */}
      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
            Success icon
          </p>
          <button
            type="button"
            role="switch"
            aria-checked={iconVisible}
            aria-label="Show success icon"
            onClick={handleToggleShowIcon}
            className={cn(
              "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer",
              iconVisible ? "bg-primary" : "bg-border"
            )}
          >
            <span
              className={cn(
                "inline-block h-3.5 w-3.5 rounded-full bg-surface transition-transform",
                iconVisible ? "translate-x-4.5" : "translate-x-1"
              )}
            />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <CardSelect
            label="Icon style"
            value={resolved.iconVariant}
            onChange={(val) => {
              const variant = val as ThankYouIconVariant;
              onChange({
                ...thankYouScreen,
                showIcon: variant !== "none",
                card: { ...card, iconVariant: variant },
              });
            }}
            options={[
              { value: "circle_check", label: "Circle with checkmark" },
              { value: "checkmark", label: "Checkmark" },
              { value: "none", label: "None" },
            ]}
          />
          {iconVisible && (
            <CardSelect
              label="Icon size"
              value={resolved.iconSize}
              onChange={(val) => updateCard({ iconSize: val as ComponentSize })}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          )}
        </div>

        {iconVisible && (
          <div className="grid grid-cols-2 gap-3">
            {resolved.iconVariant === "circle_check" && (
              <CardColorField
                label="Icon background"
                value={resolved.iconBackgroundColor}
                isCustomized={Boolean(card.iconBackgroundColor)}
                onReset={() => resetCardField("iconBackgroundColor")}
                onChange={(val) => updateCard({ iconBackgroundColor: val })}
              />
            )}
            <CardColorField
              label="Icon color"
              value={resolved.iconColor}
              isCustomized={Boolean(card.iconColor)}
              onReset={() => resetCardField("iconColor")}
              onChange={(val) => updateCard({ iconColor: val })}
            />
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
          Card content
        </p>

        <div className="grid grid-cols-2 gap-3">
          <CardSelect
            label="Heading font"
            value={resolved.headingFont}
            isCustomized={Boolean(card.headingFont)}
            onReset={() => resetCardField("headingFont")}
            onChange={(val) => updateCard({ headingFont: val as ThemeFont })}
            options={[
              { value: "inter", label: "Inter" },
              { value: "plus_jakarta", label: "Plus Jakarta" },
              { value: "serif", label: "Editorial Serif" },
              { value: "mono", label: "Monospace" },
            ]}
          />
          <CardSelect
            label="Heading size"
            value={resolved.headingSize}
            isCustomized={Boolean(card.headingSize)}
            onReset={() => resetCardField("headingSize")}
            onChange={(val) =>
              updateCard({ headingSize: val as ComponentSize })
            }
            options={[
              { value: "sm", label: "Small" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Large" },
            ]}
          />
          <CardSelect
            label="Description font"
            value={resolved.descriptionFont}
            isCustomized={Boolean(card.descriptionFont)}
            onReset={() => resetCardField("descriptionFont")}
            onChange={(val) =>
              updateCard({ descriptionFont: val as ThemeFont })
            }
            options={[
              { value: "inter", label: "Inter" },
              { value: "plus_jakarta", label: "Plus Jakarta" },
              { value: "serif", label: "Editorial Serif" },
              { value: "mono", label: "Monospace" },
            ]}
          />
          <CardSelect
            label="Description size"
            value={resolved.descriptionSize}
            onChange={(val) =>
              updateCard({ descriptionSize: val as ComponentSize })
            }
            options={[
              { value: "sm", label: "Small" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Large" },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <CardColorField
            label="Heading color"
            value={resolved.headingColor}
            isCustomized={Boolean(card.headingColor)}
            onReset={() => resetCardField("headingColor")}
            onChange={(val) => updateCard({ headingColor: val })}
          />
          <CardColorField
            label="Description color"
            value={resolved.descriptionColor}
            isCustomized={Boolean(card.descriptionColor)}
            onReset={() => resetCardField("descriptionColor")}
            onChange={(val) => updateCard({ descriptionColor: val })}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-border/70 pt-3">
          <CardSelect
            label="Button style"
            value={resolved.buttonStyle}
            isCustomized={Boolean(card.buttonStyle)}
            onReset={() => resetCardField("buttonStyle")}
            onChange={(val) =>
              updateCard({ buttonStyle: val as ThemeButtonStyle })
            }
            options={[
              { value: "filled", label: "Filled" },
              { value: "outline", label: "Outline" },
              { value: "soft", label: "Soft" },
            ]}
          />
          <CardSelect
            label="Button radius"
            value={resolved.buttonRadius}
            isCustomized={Boolean(card.buttonRadius)}
            onReset={() => resetCardField("buttonRadius")}
            onChange={(val) =>
              updateCard({ buttonRadius: val as ThemeBorderRadius })
            }
            options={[
              { value: "none", label: "Sharp (0px)" },
              { value: "sm", label: "Small (4px)" },
              { value: "md", label: "Medium (8px)" },
              { value: "lg", label: "Large (14px)" },
              { value: "full", label: "Pill" },
            ]}
          />
          <CardSelect
            label="Button size"
            value={resolved.buttonSize}
            onChange={(val) =>
              updateCard({ buttonSize: val as ComponentSize })
            }
            options={[
              { value: "sm", label: "Small" },
              { value: "md", label: "Medium" },
              { value: "lg", label: "Large" },
            ]}
          />
          <CardColorField
            label="Button color"
            value={resolved.buttonColor}
            isCustomized={Boolean(card.buttonColor)}
            onReset={() => resetCardField("buttonColor")}
            onChange={(val) => updateCard({ buttonColor: val })}
          />
        </div>
      </div>
    </div>
  );
}

function CardSelect({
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
        <label className="truncate text-[11px] font-medium text-secondary">
          {label}
        </label>
        {onReset && isCustomized && (
          <button
            type="button"
            onClick={onReset}
            className="text-[10px] font-medium text-secondary hover:text-primary cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-8 w-full rounded-md border bg-surface px-2 text-xs text-primary focus:border-primary focus:outline-none",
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

function CardColorField({
  label,
  value,
  isCustomized,
  onReset,
  onChange,
}: {
  label: string;
  value: string;
  isCustomized: boolean;
  onReset: () => void;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-1">
        <label className="truncate text-[11px] font-medium text-secondary">
          {label}
        </label>
        {isCustomized && (
          <button
            type="button"
            onClick={onReset}
            className="text-[10px] font-medium text-secondary hover:text-primary cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#FFFFFF"}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={`${label} color picker`}
          className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} hex value`}
          className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-primary focus:outline-none"
        />
      </div>
    </div>
  );
}
