"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Compass, FolderKanban, User, Users } from "lucide-react";
import { cn } from "@/lib/cn";

const MOBILE_TABS = [
  { label: "Home", href: "/", icon: Compass },
  { label: "People", href: "/people", icon: Users },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Opps", href: "/opportunities", icon: Briefcase },
  { label: "Profile", href: "/profile", icon: User },
] as const;

/**
 * Fixed mobile bottom navigation bar (shown below md breakpoint).
 */
export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-surface/95 backdrop-blur-sm md:hidden"
    >
      <ul className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-block-size-[3.5rem] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors",
                  active ? "text-accent font-semibold" : "text-ink-secondary",
                )}
              >
                <Icon aria-hidden="true" className="size-4.5" strokeWidth={active ? 2 : 1.6} />
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
