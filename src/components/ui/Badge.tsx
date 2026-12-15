import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "accent" | "editorial" | "outline";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-secondary border-rule",
  accent: "bg-positive-tint text-positive border-transparent",
  editorial: "bg-accent-tint text-accent border-transparent",
  outline: "bg-surface text-ink-secondary border-rule",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
}

/**
 * Clean sans-serif classification pill sized intrinsically with padding.
 */
export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-0.5 text-xs font-medium leading-snug",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
