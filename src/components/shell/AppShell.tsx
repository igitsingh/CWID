import type { ReactNode } from "react";
import { SkipLink } from "./SkipLink";
import { TopHeader } from "./TopHeader";
import { WorkspaceFooter } from "./WorkspaceFooter";

export interface AppShellProps {
  readonly children: ReactNode;
}

/**
 * Shared application shell wrapping all eight primary CWID routes.
 * Provides consistent landmarks (<header>, <main>, <footer>) and generous editorial spacing.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-block-size-[100dvh] flex-col bg-canvas text-ink">
      <SkipLink />
      <TopHeader />
      <main className="mx-auto w-full max-w-[82rem] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {children}
      </main>
      <WorkspaceFooter />
    </div>
  );
}
