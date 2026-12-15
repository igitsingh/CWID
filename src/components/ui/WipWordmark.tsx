import { cn } from "@/lib/cn";

export interface WipWordmarkProps {
  readonly size?: "xs" | "sm" | "md" | "lg";
  readonly showMeaning?: boolean;
  readonly className?: string;
}

const HEIGHT_CLASSES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-3.5 w-auto",
  sm: "h-[1.125rem] w-auto",
  md: "h-6 w-auto",
  lg: "h-8 w-auto",
};

/**
 * Exact geometric silhouette vector paths matching the Flegrei Regular typeface
 * for uppercase "WIP", ensuring crisp rendering without external Adobe font latency.
 */
export const FLEGREI_WIP_PATHS = {
  w: "M0 0 H123 L89 105 L61.5 61.5 L34 105 Z",
  i: "M135 0 H170 V101 H135 Z",
  p: "M190 0 H232 C256 0 269 14 269 36 C269 56 254 70 224 71 V101 H190 Z",
} as const;

/**
 * Primary WIP wordmark using the Flegrei geometric display letterforms.
 */
export function WipWordmark({
  size = "md",
  showMeaning = false,
  className,
}: WipWordmarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 270 105"
        role="img"
        aria-label="WIP"
        className={cn("shrink-0 fill-current text-ink select-none", HEIGHT_CLASSES[size])}
      >
        <path d={FLEGREI_WIP_PATHS.w} />
        <path d={FLEGREI_WIP_PATHS.i} />
        <path d={FLEGREI_WIP_PATHS.p} />
      </svg>
      {showMeaning ? (
        <span className="text-xs font-medium tracking-normal text-ink-secondary">
          Work In Progress.
        </span>
      ) : null}
    </span>
  );
}
