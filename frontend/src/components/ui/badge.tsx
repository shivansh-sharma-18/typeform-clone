import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "published" | "draft" | "neutral";

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  published: "bg-success-subtle text-success border-success-border",
  draft: "bg-background text-secondary border-border",
  neutral: "bg-surface text-secondary border-border",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  published: "bg-success",
  draft: "bg-secondary/60",
  neutral: "bg-secondary/60",
};

export function Badge({
  variant = "neutral",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-4",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", DOT_CLASSES[variant])}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}
