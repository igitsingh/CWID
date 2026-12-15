import { cn } from "@/lib/cn";

export interface WipWordmarkProps {
  readonly size?: "sm" | "md" | "lg";
  readonly showMeaning?: boolean;
  readonly className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "text-[1.35rem]",
  md: "text-[1.75rem]",
  lg: "text-[2.15rem]",
};

/**
 * Primary lowercase typographic wordmark for WIP ("wip.").
 * Uses editorial serif proportions, tight letterform tracking, and the terracotta full stop.
 */
export function WipWordmark({
  size = "md",
  showMeaning = false,
  className,
}: WipWordmarkProps) {
  return (
    <span className={cn("inline-flex items-baseline gap-2.5", className)}>
      <span
        className={cn(
          "font-display font-semibold leading-none tracking-[-0.045em] text-ink select-none",
          SIZE_CLASSES[size],
        )}
      >
        <span>wi</span>
        <span className="tracking-[-0.02em]">p</span>
        <span className="text-accent">.</span>
      </span>
      {showMeaning ? (
        <span className="text-xs font-medium tracking-normal text-ink-secondary">
          Work In Progress.
        </span>
      ) : null}
    </span>
  );
}
