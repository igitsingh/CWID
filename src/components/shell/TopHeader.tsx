"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DIRECTORY_SECTIONS, WORKSPACE_SECTIONS } from "@/lib/navigation";
import { cn } from "@/lib/cn";
import { SearchField } from "@/components/ui";
import { MobileNavDrawer } from "./MobileNavDrawer";

function isSectionActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Primary institutional masthead and responsive navigation bar.
 * Displays all eight CWID sections cleanly on desktop and collapses to an
 * accessible native <dialog> drawer on smaller viewports.
 */
export function TopHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-[82rem] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
        <div className="flex items-center gap-4 min-w-0">
          <Link
            href="/"
            className="group inline-flex items-baseline gap-2.5 shrink-0"
          >
            <span className="font-display text-xl font-semibold tracking-tight text-ink">
              CWID
            </span>
            <span
              aria-hidden="true"
              className="hidden h-3.5 w-px bg-rule-strong sm:inline-block"
            />
            <span className="hidden font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-muted sm:inline-block lg:hidden 2xl:inline-block">
              Creative Work &amp; Identity
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden lg:flex lg:items-center lg:gap-1"
          >
            <ul className="flex items-center gap-0.5">
              {DIRECTORY_SECTIONS.map((item) => {
                const active = isSectionActive(pathname, item.href);
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex items-center px-2.5 py-2 text-[0.8125rem] whitespace-nowrap transition-colors",
                        active
                          ? "nav-link-active font-semibold text-ink"
                          : "font-medium text-ink-secondary hover:text-ink",
                      )}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-2.5 -bottom-[13px] h-[2px] bg-accent"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <span
              aria-hidden="true"
              className="mx-2 h-4 w-px bg-rule"
            />

            <ul className="flex items-center gap-0.5">
              {WORKSPACE_SECTIONS.map((item) => {
                const active = isSectionActive(pathname, item.href);
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex items-center px-2.5 py-2 text-[0.8125rem] whitespace-nowrap transition-colors",
                        active
                          ? "nav-link-active font-semibold text-ink"
                          : "font-medium text-ink-secondary hover:text-ink",
                      )}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-2.5 -bottom-[13px] h-[2px] bg-accent"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden xl:block xl:w-56 2xl:w-64">
            <SearchField
              compact
              label="Quick search CWID"
              placeholder="Search index…"
            />
          </div>
          <MobileNavDrawer />
        </div>
      </div>
    </header>
  );
}
