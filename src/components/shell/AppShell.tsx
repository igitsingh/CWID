import type { ReactNode } from "react";
import { MobileBottomNav } from "./MobileBottomNav";
import { ShellFrame } from "./ShellFrame";
import { SkipLink } from "./SkipLink";
import { TopHeader } from "./TopHeader";

export interface AppShellProps {
  readonly children: ReactNode;
}

/**
 * Shared light-editorial application shell wrapping all WIP routes.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-block-size-[100dvh] flex-col bg-canvas text-ink pb-14 md:pb-0">
      <SkipLink />
      <TopHeader />
      <div className="border-b border-rule bg-surface-muted/80">
        <div className="mx-auto flex w-full max-w-[96rem] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-ink-secondary sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[4px] bg-accent-tint px-2 py-0.5 text-[11px] font-semibold text-accent">
              Demo Environment
            </span>
            <span>
              Interactive prototype populated with fictional demonstration records.
            </span>
          </div>
          <span className="hidden sm:inline text-xs font-medium text-ink-secondary">
            Your work. Your people. Your story.
          </span>
        </div>
      </div>
      <ShellFrame>{children}</ShellFrame>
      <MobileBottomNav />
    </div>
  );
}
