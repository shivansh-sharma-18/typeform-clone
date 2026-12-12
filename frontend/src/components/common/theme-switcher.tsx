"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useAppearance } from "@/components/providers/appearance-provider";
import {
  DropdownMenu,
  type DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import type { AppearanceMode } from "@/lib/appearance";

const MODE_OPTIONS: {
  id: AppearanceMode;
  label: string;
  icon: typeof Sun;
}[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export function ThemeSwitcher() {
  const { mode, resolvedTheme, setMode } = useAppearance();

  const items: DropdownMenuItem[] = MODE_OPTIONS.map((option) => {
    const Icon = option.icon;
    return {
      id: `theme-${option.id}`,
      label: option.label,
      icon: <Icon className="h-3.5 w-3.5" />,
      selected: mode === option.id,
      onClick: () => setMode(option.id),
    };
  });

  const TriggerIcon = resolvedTheme === "dark" ? Moon : Sun;

  return (
    <DropdownMenu
      align="right"
      ariaLabel="Theme switcher"
      items={items}
      trigger={
        <button
          type="button"
          aria-label={`Appearance: ${mode}. Change theme`}
          title="Appearance"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-secondary transition-colors hover:bg-hover hover:text-primary cursor-pointer"
        >
          <TriggerIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    />
  );
}
