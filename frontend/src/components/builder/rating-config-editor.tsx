"use client";

import { Input } from "@/components/ui/input";
import type { RatingConfig } from "@/types/form";
import { DEFAULT_RATING_CONFIG } from "./question-type-meta";

export interface RatingConfigEditorProps {
  config?: RatingConfig;
  onChange: (nextConfig: RatingConfig) => void;
}

export function RatingConfigEditor({
  config,
  onChange,
}: RatingConfigEditorProps) {
  const current = config ?? DEFAULT_RATING_CONFIG;

  function handleMinChange(rawMin: number) {
    const min = rawMin === 0 ? 0 : 1;
    const max = Math.max(current.max, min + 2);
    onChange({ ...current, min, max });
  }

  function handleMaxChange(rawMax: number) {
    const clamped = Math.min(10, Math.max(current.min + 2, rawMax));
    onChange({ ...current, max: clamped });
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-background/40 p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
        Rating scale
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label
            htmlFor="rating-min"
            className="block text-xs font-medium text-primary"
          >
            Min value
          </label>
          <select
            id="rating-min"
            value={current.min}
            onChange={(e) => handleMinChange(Number(e.target.value))}
            className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
          >
            <option value={0}>0</option>
            <option value={1}>1</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="rating-max"
            className="block text-xs font-medium text-primary"
          >
            Max value
          </label>
          <select
            id="rating-max"
            value={current.max}
            onChange={(e) => handleMaxChange(Number(e.target.value))}
            className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-[13px] text-primary focus:border-primary focus:outline-none"
          >
            {[3, 4, 5, 6, 7, 8, 9, 10].map((val) => (
              <option key={val} value={val}>
                {val}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Input
        label="Low end label"
        value={current.minLabel ?? ""}
        onChange={(e) =>
          onChange({ ...current, minLabel: e.target.value })
        }
        placeholder="e.g. Not likely"
      />

      <Input
        label="High end label"
        value={current.maxLabel ?? ""}
        onChange={(e) =>
          onChange({ ...current, maxLabel: e.target.value })
        }
        placeholder="e.g. Very likely"
      />
    </div>
  );
}
