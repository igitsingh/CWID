"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderKanban,
  MessageSquare,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { WipWordmark } from "@/components/ui";

const RAIL_LINKS = [
  { id: "home", label: "home", href: "/", icon: Compass },
  { id: "people", label: "people", href: "/people", icon: Users },
  { id: "projects", label: "projects", href: "/projects", icon: FolderKanban },
  {
    id: "organisations",
    label: "organisations",
    href: "/organisations",
    icon: Building2,
  },
  {
    id: "opportunities",
    label: "opportunities",
    href: "/opportunities",
    icon: Briefcase,
  },
  { id: "messages", label: "messages", href: "/messages", icon: MessageSquare },
  {
    id: "notifications",
    label: "notifications",
    href: "/notifications",
    icon: Bell,
  },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Collapsible floating warm-cream sidebar inspired by modern creator workspaces.
 * Renders on desktop (lg+) with expanded labeled state and collapsed icon rail.
 */
export function SidebarNavRail() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Workspace navigation"
      className={cn(
        "hidden lg:flex lg:flex-col lg:justify-between sticky top-4 h-[calc(100dvh-2rem)] shrink-0 rounded-[22px] border border-rule bg-surface shadow-[0_8px_28px_rgba(38,27,19,0.05)] transition-[width] duration-200 relative",
        collapsed ? "w-[4.5rem] px-2.5 py-4" : "w-[14.25rem] px-3.5 py-4",
      )}
    >
      {/* Collapse / Expand Edge Toggle */}
      <button
        type="button"
        onClick={() => setCollapsed((prev) => !prev)}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="absolute -right-3 top-6 z-10 inline-flex size-6 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-secondary shadow-sm transition-colors hover:bg-surface-muted hover:text-ink"
      >
        {collapsed ? (
          <ChevronRight aria-hidden="true" className="size-3.5" />
        ) : (
          <ChevronLeft aria-hidden="true" className="size-3.5" />
        )}
      </button>

      {/* Top Brand + Nav Stack */}
      <div className="space-y-5">
        <Link
          href="/"
          aria-label="WIP Home"
          className={cn(
            "flex items-center px-2 pt-0.5",
            collapsed ? "justify-center px-0" : "justify-start",
          )}
        >
          {collapsed ? (
            <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-[#261912] p-1.5">
              <svg viewBox="0 0 123 105" aria-hidden="true" className="h-4 w-auto fill-[#FAF7EF]">
                <path d="M0 0 H123 L89 105 L61.5 61.5 L34 105 Z" />
              </svg>
            </span>
          ) : (
            <WipWordmark size="sm" />
          )}
        </Link>

        <nav aria-label="Primary" className="space-y-1">
          {RAIL_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);

            return (
              <Link
                key={item.id}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[12px] px-3 py-2 text-[13px] transition-all",
                  collapsed && "justify-center px-0 py-2.5",
                  active
                    ? "bg-surface-muted font-semibold text-ink shadow-[0_1px_2px_rgba(38,27,19,0.04)] border border-rule"
                    : "font-medium text-ink-secondary hover:bg-surface-muted/60 hover:text-ink",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-accent" : "text-ink-secondary",
                  )}
                  strokeWidth={1.8}
                />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Account / Profile Dock */}
      <div className="border-t border-rule pt-3 space-y-2.5">
        {!collapsed ? (
          <div className="flex items-center justify-between px-2 text-[11px]">
            <span className="rounded-full bg-surface-muted px-2 py-0.5 font-medium text-ink-secondary">
              demo
            </span>
            <Link
              href="/profile"
              className="font-medium text-accent hover:underline"
            >
              wip profile
            </Link>
          </div>
        ) : null}

        <Link
          href="/profile"
          title="My WIP Profile — Tomasz Kowalski"
          aria-current={pathname === "/profile" ? "page" : undefined}
          className={cn(
            "flex items-center gap-2.5 rounded-[12px] p-1.5 transition-colors",
            collapsed && "justify-center",
            pathname === "/profile"
              ? "bg-surface-muted border border-rule"
              : "hover:bg-surface-muted/70",
          )}
        >
          <Image
            src="/media/people/tomasz-kowalski.jpg"
            alt="Tomasz Kowalski"
            width={34}
            height={34}
            unoptimized
            className="size-8.5 shrink-0 rounded-[9px] border border-rule object-cover object-top"
          />
          {!collapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] text-ink-secondary">account</p>
              <p className="truncate text-xs font-semibold text-ink">
                Tomasz Kowalski
              </p>
            </div>
          ) : null}
        </Link>
      </div>
    </aside>
  );
}
