"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildControlSurfaceStyle,
  resolveComponentStyle,
} from "@/lib/component-design";
import type { FormTheme, QuestionOption, QuestionType } from "@/types/form";

export interface OptionsEditorProps {
  type: Extract<QuestionType, "multiple_choice" | "dropdown">;
  options: QuestionOption[];
  onChange: (nextOptions: QuestionOption[]) => void;
  theme?: FormTheme;
}

export function OptionsEditor({
  type,
  options,
  onChange,
  theme,
}: OptionsEditorProps) {
  const resolved = theme ? resolveComponentStyle(theme, type) : null;
  const surfaceStyle =
    resolved && theme ? buildControlSurfaceStyle(resolved, theme) : undefined;
  function handleLabelChange(optionId: string, label: string) {
    onChange(
      options.map((opt) => (opt.id === optionId ? { ...opt, label } : opt))
    );
  }

  function handleAddOption() {
    const nextOption: QuestionOption = {
      id: `opt-${crypto.randomUUID().slice(0, 8)}`,
      label: `Option ${options.length + 1}`,
    };
    onChange([...options, nextOption]);
  }

  function handleDeleteOption(optionId: string) {
    if (options.length <= 1) return;
    onChange(options.filter((opt) => opt.id !== optionId));
  }

  function handleMoveOption(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= options.length) return;
    const next = [...options];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    onChange(next);
  }

  return (
    <div className="space-y-2.5">
      {options.map((option, index) => (
        <div
          key={option.id}
          style={surfaceStyle}
          className={
            surfaceStyle
              ? "group flex items-center gap-2 px-3 py-1.5 transition-all"
              : "group flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-1.5 transition-colors focus-within:border-primary focus-within:bg-surface"
          }
        >
          <span
            style={
              resolved
                ? {
                    borderColor: resolved.borderColor,
                    color: resolved.textColor,
                  }
                : undefined
            }
            className={
              resolved
                ? "flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-semibold tabular-nums"
                : "flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-surface text-[11px] font-semibold text-secondary tabular-nums"
            }
          >
            {type === "multiple_choice"
              ? String.fromCharCode(65 + (index % 26))
              : index + 1}
          </span>

          <input
            type="text"
            value={option.label}
            onChange={(e) => handleLabelChange(option.id, e.target.value)}
            placeholder={`Option ${index + 1}`}
            aria-label={`Option ${index + 1}`}
            style={resolved ? { color: resolved.textColor } : undefined}
            className={
              resolved
                ? "min-w-0 flex-1 bg-transparent py-1 text-sm placeholder:text-current placeholder:opacity-45 focus:outline-none"
                : "min-w-0 flex-1 bg-transparent py-1 text-sm text-primary placeholder:text-secondary/60 focus:outline-none"
            }
          />

          <div className="flex items-center gap-0.5 opacity-80 transition-opacity group-hover:opacity-100">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleMoveOption(index, -1)}
              disabled={index === 0}
              aria-label={`Move option ${index + 1} up`}
              style={resolved ? { color: resolved.textColor } : undefined}
              className="h-7 w-7 hover:bg-black/10"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleMoveOption(index, 1)}
              disabled={index === options.length - 1}
              aria-label={`Move option ${index + 1} down`}
              style={resolved ? { color: resolved.textColor } : undefined}
              className="h-7 w-7 hover:bg-black/10"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleDeleteOption(option.id)}
              disabled={options.length <= 1}
              aria-label={`Delete option ${index + 1}`}
              style={resolved ? { color: resolved.textColor } : undefined}
              className="h-7 w-7 hover:bg-black/10 hover:text-error"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}

      <Button
        variant="secondary"
        size="sm"
        onClick={handleAddOption}
        style={
          resolved
            ? {
                backgroundColor: "transparent",
                borderColor: resolved.borderColor,
                color: resolved.textColor,
              }
            : undefined
        }
        className="mt-1 h-8 text-xs"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add option</span>
      </Button>
    </div>
  );
}
