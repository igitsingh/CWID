import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StatusNoticeProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly tone?: "neutral" | "editorial";
  readonly className?: string;
}

/**
 * Restrained architectural notice banner with explicit icon + text label (WCAG 1.4.1).
 */
export function StatusNotice({
  title,
  children,
  tone = "neutral",
  className,
}: StatusNoticeProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[2px] border px-4 py-3 text-sm",
        tone === "editorial"
          ? "border-editorial/30 bg-editorial-tint text-ink"
          : "border-rule bg-surface-muted text-ink-secondary",
        className,
      )}
    >
      <Info
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-4 shrink-0",
          tone === "editorial" ? "text-editorial" : "text-accent",
        )}
        strokeWidth={1.6}
      />
      <div className="space-y-1">
        <p className="font-medium text-ink">{title}</p>
        <div className="text-xs leading-relaxed text-ink-secondary">{children}</div>
      </div>
    </div>
  );
}
