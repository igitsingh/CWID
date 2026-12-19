"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BarChart3, CreditCard, User } from "lucide-react";
import { cn } from "@/lib/cn";

const SETTINGS_NAV_ITEMS = [
  {
    href: "/settings/profile",
    label: "Profile",
    description: "Profile & contact info",
    icon: User,
  },
  {
    href: "/settings/billing",
    label: "Billing",
    description: "Plan & invoices",
    icon: CreditCard,
  },
  {
    href: "/settings/usage",
    label: "Usage",
    description: "Storage & limits",
    icon: BarChart3,
  },
] as const;

export function SettingsShell({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto w-full max-w-6xl py-2 sm:py-4">
      <div className="flex flex-col gap-8 md:flex-row md:items-start md:gap-10 lg:gap-14">
        {/* Left Settings Sub-Navigation */}
        <aside aria-label="Settings navigation" className="w-full shrink-0 md:w-[228px]">
          <h2 className="px-3 text-[1.25rem] font-bold tracking-tight text-ink">
            settings
          </h2>

          <nav aria-label="Settings sections" className="mt-4 flex flex-row gap-1.5 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
            {SETTINGS_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-w-[168px] shrink-0 items-start gap-3 rounded-[12px] px-3.5 py-2.5 transition-colors md:min-w-0",
                    active
                      ? "bg-[#EFE0CB] text-ink shadow-[inset_0_0_0_1px_rgba(216,193,160,0.6)]"
                      : "text-ink-secondary hover:bg-surface-muted/80 hover:text-ink",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      active ? "text-ink" : "text-ink-secondary",
                    )}
                    strokeWidth={1.75}
                  />
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block text-sm leading-tight",
                        active ? "font-semibold text-ink" : "font-medium text-ink",
                      )}
                    >
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] leading-tight text-ink-secondary">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Right Settings Content */}
        <div className="min-w-0 flex-1 max-w-3xl">{children}</div>
      </div>
    </div>
  );
}
