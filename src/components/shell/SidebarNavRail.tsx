"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Compass,
  Eye,
  FolderKanban,
  LogIn,
  LogOut,
  MessageSquare,
  Paintbrush,
  Settings,
  Share2,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { initialsFromName, useAuthSession } from "@/components/auth/AuthSessionProvider";
import { cn } from "@/lib/cn";
import { buttonClasses, WipWordmark } from "@/components/ui";

const DISCOVERY_RAIL_LINKS = [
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
  {
    id: "experiences",
    label: "experiences",
    href: "/experiences",
    icon: CalendarDays,
  },
] as const;

const WORKSPACE_RAIL_LINKS = [
  { id: "profile", label: "my profile", href: "/profile", icon: User },
  { id: "messages", label: "messages", href: "/messages", icon: MessageSquare },
  {
    id: "notifications",
    label: "notifications",
    href: "/notifications",
    icon: Bell,
  },
] as const;

const NAV_ACTIVE_STYLES: Readonly<
  Record<
    string,
    { readonly pill: string; readonly icon: string }
  >
> = {
  home: {
    pill: "bg-[#F9EDE8] text-[#7A2819] border border-[#DFA092]",
    icon: "text-[#B64A35]",
  },
  people: {
    pill: "bg-[#E2EBF8] text-[#1C3563] border border-[#B8CBE8]",
    icon: "text-[#1C3563]",
  },
  projects: {
    pill: "bg-[#E8F0D8] text-[#2E4822] border border-[#BFD0A6]",
    icon: "text-[#2E4822]",
  },
  organisations: {
    pill: "bg-[#EAE0D1] text-[#4B3724] border border-[#D5C7B2]",
    icon: "text-[#4B3724]",
  },
  opportunities: {
    pill: "bg-[#F7E8B6] text-[#5B4209] border border-[#E2C97D]",
    icon: "text-[#5B4209]",
  },
  experiences: {
    pill: "bg-[#EAE1F6] text-[#43256E] border border-[#CBB8E6]",
    icon: "text-[#43256E]",
  },
  profile: {
    pill: "bg-[#F9EDE8] text-[#7A2819] border border-[#DFA092]",
    icon: "text-[#B64A35]",
  },
  messages: {
    pill: "bg-[#EFE7DA] text-[#4E3C2D] border border-[#D9CEBC]",
    icon: "text-[#4E3C2D]",
  },
  notifications: {
    pill: "bg-[#F4E1D9] text-[#78301F] border border-[#DFBCB0]",
    icon: "text-[#78301F]",
  },
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Collapsible floating warm-cream sidebar inspired by modern creator workspaces.
 * Features a bottom-left account dock with an upward floating profile riseup card.
 */
export function SidebarNavRail() {
  const pathname = usePathname();
  const {
    isConfigured,
    user,
    profile,
    isPro,
    openUpgradeModal,
    openThemeStudio,
    signOut,
  } = useAuthSession();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const riseupId = useId();

  const isSignedIn = Boolean(user);
  const displayName = isSignedIn
    ? profile?.display_name ||
      (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      user?.email?.split("@")[0] ||
      "WIP Member"
    : "Guest";
  const handleSlug = isSignedIn ? profile?.handle ?? null : "isachinsingh";
  const publicHref = handleSlug ? `/people/${handleSlug}` : "/onboarding";

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleShareProfile() {
    const sharePath = publicHref;
    const shareUrl =
      typeof window !== "undefined" ? `${window.location.origin}${sharePath}` : sharePath;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <aside
      aria-label="Workspace navigation"
      className={cn(
        "hidden lg:flex lg:flex-col lg:justify-between sticky top-4 z-30 h-[calc(100dvh-2rem)] shrink-0 rounded-[22px] border border-rule bg-surface shadow-[0_8px_28px_rgba(38,27,19,0.05)] transition-[width] duration-200 relative",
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
          {DISCOVERY_RAIL_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            const activeTone = NAV_ACTIVE_STYLES[item.id];

            return (
              <Link
                key={item.id}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[12px] px-3 py-2 text-[13px] transition-all",
                  collapsed && "justify-center px-0 py-2.5",
                  active && activeTone
                    ? `${activeTone.pill} font-semibold shadow-[0_1px_2px_rgba(38,27,19,0.04)]`
                    : "font-medium text-ink-secondary hover:bg-surface-muted/60 hover:text-ink",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-4 shrink-0",
                    active && activeTone ? activeTone.icon : "text-ink-secondary",
                  )}
                  strokeWidth={1.8}
                />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}

          <div className="my-2 border-t border-rule pt-2 space-y-1">
            {WORKSPACE_RAIL_LINKS.map((item) => {
              const Icon = item.icon;
              const href =
                item.id === "profile" && isSignedIn && !profile ? "/onboarding" : item.href;
              const active = isActive(pathname, item.href);
              const activeTone = NAV_ACTIVE_STYLES[item.id];

              return (
                <Link
                  key={item.id}
                  href={href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-[12px] px-3 py-2 text-[13px] transition-all",
                    collapsed && "justify-center px-0 py-2.5",
                    active && activeTone
                      ? `${activeTone.pill} font-semibold shadow-[0_1px_2px_rgba(38,27,19,0.04)]`
                      : "font-medium text-ink-secondary hover:bg-surface-muted/60 hover:text-ink",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0",
                      active && activeTone ? activeTone.icon : "text-ink-secondary",
                    )}
                    strokeWidth={1.8}
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Bottom Account Dock + Profile Riseup Card */}
      <div ref={dockRef} className="relative border-t border-rule pt-3 space-y-2">
        {/* Riseup Menu Card */}
        {menuOpen ? (
          <div
            id={riseupId}
            role="region"
            aria-label="Profile quick menu"
            className="absolute bottom-full left-0 z-40 mb-2.5 w-[15.25rem] rounded-[20px] border border-rule bg-surface p-2.5 shadow-[0_18px_46px_rgba(38,27,19,0.14)]"
          >
            {/* Riseup Header */}
            <div className="border-b border-rule px-3 pb-3 pt-1.5">
              <p className="truncate text-sm font-semibold text-ink">
                {displayName}
              </p>
              {handleSlug ? (
                <Link
                  href={publicHref}
                  onClick={() => setMenuOpen(false)}
                  className="mt-0.5 block truncate font-serif italic text-xs text-ink-secondary transition-colors hover:text-accent"
                >
                  /people/{handleSlug}
                </Link>
              ) : (
                <p className="mt-0.5 truncate font-serif italic text-xs text-ink-secondary">
                  profile setup pending
                </p>
              )}
            </div>

            {/* Menu Actions */}
            <nav aria-label="Account actions" className="py-2 space-y-0.5">
              <Link
                href={isSignedIn && !profile ? "/onboarding" : "/profile"}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <Eye aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.7} />
                <span>{isSignedIn && !profile ? "finish onboarding" : "view my page"}</span>
              </Link>

              <button
                type="button"
                onClick={handleShareProfile}
                className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                {copied ? (
                  <Check aria-hidden="true" className="size-4 text-positive" strokeWidth={1.7} />
                ) : (
                  <Share2 aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.7} />
                )}
                <span>{copied ? "link copied" : "share my wip"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openThemeStudio();
                }}
                className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <Paintbrush aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.7} />
                <span>theme studio</span>
              </button>

              <Link
                href="/settings/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <Settings aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.7} />
                <span>settings</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openUpgradeModal();
                }}
                className="flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                <span className="flex items-center gap-3">
                  <Coins aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.7} />
                  <span>plan</span>
                </span>
                <span className="text-xs font-normal text-ink-secondary">
                  {isPro ? "pro" : "free"}
                </span>
              </button>
            </nav>

            {/* Bottom Sign-In / Log-Out Row */}
            <div className="border-t border-rule pt-1.5">
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void signOut();
                  }}
                  className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-surface-muted"
                >
                  <LogOut aria-hidden="true" className="size-4 text-ink-secondary" strokeWidth={1.7} />
                  <span>log out</span>
                </button>
              ) : isConfigured ? (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className={buttonClasses({
                      variant: "secondary",
                      size: "sm",
                      className: "justify-center gap-1 rounded-[10px]",
                    })}
                  >
                    <LogIn aria-hidden="true" className="size-3.5" />
                    <span>sign in</span>
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMenuOpen(false)}
                    className={buttonClasses({
                      variant: "primary",
                      size: "sm",
                      className: "justify-center gap-1 rounded-[10px]",
                    })}
                  >
                    <UserPlus aria-hidden="true" className="size-3.5" />
                    <span>join wip</span>
                  </Link>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className={buttonClasses({
                    variant: "primary",
                    size: "sm",
                    className: "w-full justify-center rounded-[10px]",
                  })}
                >
                  sign in / create profile
                </Link>
              )}
            </div>
          </div>
        ) : null}

        {/* Status Bar above Trigger when Expanded */}
        {!collapsed ? (
          <div className="flex items-center justify-between px-2 text-[11px]">
            <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-semibold text-ink">
              {isPro ? "Pro" : "Free"}
            </span>
            {isPro ? (
              <button
                type="button"
                onClick={openUpgradeModal}
                className="font-medium text-accent hover:underline"
              >
                Manage
              </button>
            ) : (
              <button
                type="button"
                onClick={openUpgradeModal}
                className="font-medium text-[#D49A0B] hover:underline"
              >
                Upgrade
              </button>
            )}
          </div>
        ) : null}

        {/* Trigger Button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls={riseupId}
          aria-label="Open account menu"
          title={collapsed ? `${displayName} · Account menu` : undefined}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-[12px] p-1.5 text-left transition-colors",
            collapsed && "justify-center",
            menuOpen || pathname === "/profile" || pathname.startsWith("/settings")
              ? "bg-surface-muted border border-rule"
              : "hover:bg-surface-muted/70",
          )}
        >
          {isSignedIn && profile?.handle === "isachinsingh" ? (
            <Image
              src="/media/people/sachin-singh.png"
              alt={displayName}
              width={34}
              height={34}
              unoptimized
              className="size-8.5 shrink-0 rounded-[9px] border border-rule object-cover object-top"
            />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex size-8.5 shrink-0 items-center justify-center rounded-[9px] border border-rule bg-rail-ink text-[11px] font-semibold text-surface"
            >
              {isSignedIn ? initialsFromName(displayName) : "G"}
            </span>
          )}
          {!collapsed ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[11px] text-ink-secondary">
                  {handleSlug ? `@${handleSlug}` : "account"}
                </p>
                <p className="truncate text-xs font-semibold text-ink">
                  {displayName}
                </p>
              </div>
              {menuOpen ? (
                <ChevronDown
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-ink-secondary"
                />
              ) : (
                <ChevronUp
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-ink-secondary"
                />
              )}
            </>
          ) : null}
        </button>
      </div>
    </aside>
  );
}
