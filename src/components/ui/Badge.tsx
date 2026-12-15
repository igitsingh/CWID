import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "accent" | "editorial" | "outline";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-secondary border-rule",
  accent: "bg-accent-tint text-accent border-transparent",
  editorial: "bg-editorial-tint text-editorial border-transparent",
  outline: "bg-transparent text-ink-secondary border-rule-strong",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
}

/**
 * Editorial classification label. Sized intrinsically with padding rather than fixed height.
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
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[0.75rem] leading-snug tracking-wide",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
