import type { ReactNode } from "react";
import { SearchField } from "@/components/ui";
import { MobileBottomNav } from "./MobileBottomNav";
import { ShellFrame } from "./ShellFrame";
import { SidebarNavRail } from "./SidebarNavRail";
import { SkipLink } from "./SkipLink";
import { TopHeader } from "./TopHeader";

export interface AppShellProps {
  readonly children: ReactNode;
}

/**
 * Shared warm-editorial application shell wrapping all WIP routes:
 * - Desktop (lg+): Collapsible floating left sidebar rail + compact search header
 * - Mobile/Tablet (<lg): Compact top bar + drawer + mobile bottom bar
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-block-size-[100dvh] bg-canvas text-ink pb-14 lg:pb-0">
      <SkipLink />

      {/* Mobile & Tablet Header */}
      <div className="lg:hidden">
        <TopHeader />
      </div>

      {/* Main Responsive Workspace Container */}
      <div className="mx-auto flex w-full max-w-[104rem] gap-5 px-4 py-3 sm:px-6 lg:px-6 lg:py-4">
        <SidebarNavRail />

        <div className="min-w-0 flex-1 flex flex-col">
          {/* Desktop Compact Search & Brand Strip */}
          <div className="hidden lg:flex items-center justify-between gap-4 pb-3">
            <div className="w-full max-w-md">
              <SearchField
                compact
                label="Search WIP"
                placeholder="search people, projects, studios…"
              />
            </div>
            <div className="flex items-center gap-3 text-xs text-ink-secondary shrink-0">
              <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-medium text-accent">
                demo workspace
              </span>
              <span>your work. your people. your story.</span>
            </div>
          </div>

          <ShellFrame>{children}</ShellFrame>
        </div>
      </div>

      <MobileBottomNav />
    </div>
  );
}
