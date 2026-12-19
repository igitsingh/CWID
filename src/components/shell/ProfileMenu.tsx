"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, type ToggleEvent } from "react";
import { ChevronDown, LogOut, UserCheck } from "lucide-react";
import { initialsFromName, useAuthSession } from "@/components/auth/AuthSessionProvider";
import { buttonClasses } from "@/components/ui";

/**
 * Desktop Profile / Avatar menu using native Popover API + CSS Anchor Positioning
 * (with getBoundingClientRect fallback for browsers without position-area).
 */
export function ProfileMenu() {
  const pathname = usePathname();
  const { user, profile, isPro, openThemeStudio, openUpgradeModal, signOut } = useAuthSession();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const isSignedIn = Boolean(user);
  const displayName = isSignedIn
    ? profile?.display_name ||
      (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      user?.email?.split("@")[0] ||
      "WIP Member"
    : "Guest";
  const publicHref = isSignedIn
    ? profile
      ? `/people/${profile.handle}`
      : "/onboarding"
    : "/login";

  function closeMenu() {
    const popover = popoverRef.current;
    if (popover && popover.matches(":popover-open")) {
      popover.hidePopover();
    }
  }

  useEffect(() => {
    closeMenu();
  }, [pathname]);

  function handleToggle(event: ToggleEvent<HTMLDivElement>) {
    if (event.newState !== "open") return;
    const popover = popoverRef.current;
    const button = buttonRef.current;
    if (!popover || !button) return;

    if (!CSS.supports("position-area", "block-end")) {
      const rect = button.getBoundingClientRect();
      popover.style.top = `${Math.round(rect.bottom + 8)}px`;
      popover.style.right = `${Math.max(16, Math.round(window.innerWidth - rect.right))}px`;
      popover.style.left = "auto";
    }
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={menuId}
        className="wip-profile-trigger touch-target inline-flex items-center gap-2 rounded-[6px] border border-rule bg-surface px-2.5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-rule-strong hover:bg-surface-muted"
        aria-label="Open profile menu"
      >
        {isSignedIn && profile?.handle === "isachinsingh" ? (
          <Image
            src="/media/people/sachin-singh.png"
            alt={displayName}
            width={26}
            height={26}
            priority
            unoptimized
            className="size-6.5 rounded-[4px] bg-surface-muted object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex size-6.5 items-center justify-center rounded-[4px] bg-rail-ink text-[10px] font-semibold text-surface"
          >
            {isSignedIn ? initialsFromName(displayName) : "G"}
          </span>
        )}
        <span className="hidden xl:inline text-xs font-medium text-ink">
          {isSignedIn ? displayName : "Profile"}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-3.5 text-ink-secondary"
          strokeWidth={1.7}
        />
      </button>

      <div
        ref={popoverRef}
        id={menuId}
        popover="auto"
        onToggle={handleToggle}
        className="wip-profile-popover w-72 rounded-[6px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_12px_32px_rgba(23,23,23,0.12)]"
      >
        <div className="border-b border-rule bg-surface-muted/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <UserCheck aria-hidden="true" className="size-3.5 text-accent" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
              {isSignedIn ? "Active WIP Account" : "Guest Preview"}
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-ink truncate">
            {displayName}
          </p>
          <p className="text-xs text-ink-secondary truncate">
            {isSignedIn
              ? profile
                ? `@${profile.handle}`
                : "Profile setup pending"
              : "Editor · @isachinsingh"}
          </p>
        </div>

        <nav aria-label="Account menu" className="p-2 space-y-0.5 text-sm">
          <Link
            href={isSignedIn && !profile ? "/onboarding" : "/profile"}
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            {isSignedIn && !profile ? "Finish Onboarding" : "My Profile & Credit Controls"}
          </Link>
          <Link
            href={publicHref}
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            {isSignedIn && !profile ? "Claim Handle" : "View Public Profile"}
          </Link>
          <button
            type="button"
            onClick={() => {
              closeMenu();
              openThemeStudio();
            }}
            className="block w-full rounded-[4px] px-3 py-2 text-left text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Theme Studio
          </button>
          <Link
            href="/settings/profile"
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Settings
          </Link>
          <button
            type="button"
            onClick={() => {
              closeMenu();
              openUpgradeModal();
            }}
            className="flex w-full items-center justify-between rounded-[4px] px-3 py-2 text-left text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <span>Plan</span>
            <span className="text-xs font-medium text-ink-secondary">{isPro ? "pro" : "free"}</span>
          </button>
        </nav>

        <div className="border-t border-rule p-3">
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => {
                closeMenu();
                void signOut();
              }}
              className={buttonClasses({
                variant: "secondary",
                size: "sm",
                className: "w-full justify-center gap-1.5",
              })}
            >
              <LogOut aria-hidden="true" className="size-3.5" />
              <span>Sign out</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={closeMenu}
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className: "justify-center",
                })}
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                onClick={closeMenu}
                className={buttonClasses({
                  variant: "primary",
                  size: "sm",
                  className: "justify-center",
                })}
              >
                Create ID
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
