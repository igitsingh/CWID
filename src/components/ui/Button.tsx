import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-ink border border-accent hover:bg-accent-hover hover:border-accent-hover shadow-[0_1px_2px_rgba(23,23,23,0.06)]",
  secondary:
    "bg-surface text-ink border border-rule-strong hover:bg-surface-muted hover:border-ink/30",
  ghost:
    "bg-transparent text-ink-secondary border border-transparent hover:bg-surface-muted hover:text-ink",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-block-size-[2.25rem] px-3.5 py-1.5 text-xs",
  md: "min-block-size-[2.625rem] px-4.5 py-2.5 text-sm",
};

export function buttonClasses({
  variant = "secondary",
  size = "md",
  className,
}: {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly className?: string;
} = {}): string {
  return cn(
    "touch-target inline-flex items-center justify-center gap-2 rounded-[6px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

export function Button({
  variant = "secondary",
  size = "md",
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}
