import type { ReactNode } from "react";
import { SkipLink } from "./SkipLink";
import { TopHeader } from "./TopHeader";
import { WorkspaceFooter } from "./WorkspaceFooter";

export interface AppShellProps {
  readonly children: ReactNode;
}

/**
 * Shared application shell wrapping all CWID routes.
 * Includes a discreet demonstration-environment banner and consistent landmarks.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-block-size-[100dvh] flex-col bg-canvas text-ink">
      <SkipLink />
      <TopHeader />
      <div className="border-b border-rule bg-surface-muted/70">
        <div className="mx-auto flex w-full max-w-[82rem] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[0.75rem] text-ink-secondary sm:px-6 lg:px-10">
          <div className="flex items-center gap-2">
            <span className="inline-block rounded-[2px] border border-editorial/30 bg-editorial-tint px-1.5 py-0.5 font-mono text-[0.65rem] font-medium uppercase tracking-wider text-editorial">
              Demonstration Environment
            </span>
            <span>
              Interactive Milestone 2 prototype using coherent fictional records—not live users or verified accounts.
            </span>
          </div>
          <span className="font-mono text-[0.7rem] text-ink-muted">
            Your work. Your identity.
          </span>
        </div>
      </div>
      <main className="mx-auto w-full max-w-[82rem] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {children}
      </main>
      <WorkspaceFooter />
    </div>
  );
}
