import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

export interface StatusNoticeProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly tone?: "neutral" | "editorial";
  readonly className?: string;
}

export function StatusNotice({
  title,
  children,
  tone = "neutral",
  className,
}: StatusNoticeProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[6px] border px-4 py-3.5 text-sm",
        tone === "editorial"
          ? "border-accent/25 bg-accent-tint text-ink"
          : "border-rule bg-surface text-ink-secondary shadow-[0_1px_2px_rgba(23,23,23,0.02)]",
        className,
      )}
    >
      <Info
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-accent"
        strokeWidth={1.7}
      />
      <div className="space-y-0.5">
        <p className="font-semibold text-ink">{title}</p>
        <div className="text-xs leading-relaxed text-ink-secondary">
          {children}
        </div>
      </div>
    </div>
  );
}
