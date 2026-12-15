"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, MessageSquare, Search } from "lucide-react";
import { PRIMARY_DISCOVERY_NAV } from "@/lib/navigation";
import { cn } from "@/lib/cn";
import { SearchField } from "@/components/ui";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { ProfileMenu } from "./ProfileMenu";

function isSectionActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Spacious editorial navigation bar:
 * - Left: CWID wordmark
 * - Primary nav: People, Projects, Organisations, Opportunities
 * - Dedicated Search bar (non-overlapping flex slot)
 * - Right: Messages, Notifications, Profile/Avatar menu
 */
export function TopHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-[84rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-6 lg:gap-8 shrink-0">
          <Link
            href="/"
            className="inline-flex items-baseline gap-1 shrink-0"
            aria-label="CWID Home"
          >
            <span className="font-display text-2xl font-semibold tracking-tight text-ink">
              CWID
            </span>
            <span
              aria-hidden="true"
              className="inline-block size-1.5 rounded-full bg-accent"
            />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden lg:flex lg:items-center lg:gap-1"
          >
            <ul className="flex items-center gap-1">
              {PRIMARY_DISCOVERY_NAV.map((item) => {
                const active = isSectionActive(pathname, item.href);
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative inline-flex items-center px-3 py-2 text-sm whitespace-nowrap transition-colors",
                        active
                          ? "nav-link-active font-semibold text-ink"
                          : "font-medium text-ink-secondary hover:text-ink",
                      )}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-3 -bottom-[14px] h-[2px] bg-accent"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Center/Right: Dedicated Search Slot (never overlaps nav) */}
        <div className="hidden md:block flex-1 max-w-xs lg:max-w-sm">
          <SearchField
            compact
            label="Search CWID"
            placeholder="Search people, projects, studios…"
          />
        </div>

        {/* Right: Utility Actions & Mobile Drawer */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/search"
            aria-label="Search CWID"
            aria-current={isSectionActive(pathname, "/search") ? "page" : undefined}
            className="touch-target inline-flex items-center justify-center rounded-[6px] p-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink md:hidden"
          >
            <Search aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
          </Link>

          <Link
            href="/messages"
            aria-label="Messages"
            aria-current={isSectionActive(pathname, "/messages") ? "page" : undefined}
            className={cn(
              "touch-target inline-flex items-center justify-center rounded-[6px] p-2 transition-colors",
              isSectionActive(pathname, "/messages")
                ? "bg-accent-tint text-accent"
                : "text-ink-secondary hover:bg-surface-muted hover:text-ink",
            )}
          >
            <MessageSquare aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
          </Link>

          <Link
            href="/notifications"
            aria-label="Notifications"
            aria-current={
              isSectionActive(pathname, "/notifications") ? "page" : undefined
            }
            className={cn(
              "touch-target inline-flex items-center justify-center rounded-[6px] p-2 transition-colors",
              isSectionActive(pathname, "/notifications")
                ? "bg-accent-tint text-accent"
                : "text-ink-secondary hover:bg-surface-muted hover:text-ink",
            )}
          >
            <Bell aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
          </Link>

          <div className="hidden sm:block">
            <ProfileMenu />
          </div>

          <MobileNavDrawer />
        </div>
      </div>
    </header>
  );
}
