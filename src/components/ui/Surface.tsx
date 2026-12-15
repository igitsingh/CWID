import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SurfaceTone = "paper" | "muted" | "canvas";

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  readonly tone?: SurfaceTone;
  readonly bordered?: boolean;
}

const TONE_CLASSES: Record<SurfaceTone, string> = {
  paper: "bg-surface text-ink shadow-[0_1px_2px_rgba(23,23,23,0.03)]",
  muted: "bg-surface-muted text-ink",
  canvas: "bg-canvas text-ink",
};

/**
 * Clean editorial container surface with restrained borders and gentle depth.
 */
export function Surface({
  tone = "paper",
  bordered = true,
  className,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div
      className={cn(
        "rounded-[6px]",
        TONE_CLASSES[tone],
        bordered && "border border-rule",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
