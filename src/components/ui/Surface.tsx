import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SurfaceTone = "paper" | "muted" | "canvas";

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  readonly tone?: SurfaceTone;
  readonly bordered?: boolean;
}

const TONE_CLASSES: Record<SurfaceTone, string> = {
  paper: "bg-surface text-ink",
  muted: "bg-surface-muted text-ink",
  canvas: "bg-canvas text-ink",
};

/**
 * Architectural surface block with crisp 1px hairlines and minimal corner radius.
 * Avoids heavy drop shadows and generic SaaS card aesthetics.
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
        "rounded-[2px]",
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
