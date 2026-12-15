"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, type ToggleEvent } from "react";
import { ChevronDown, UserCheck } from "lucide-react";
import { AuthActionButton } from "@/components/ui";

/**
 * Desktop Profile / Avatar menu using native Popover API + CSS Anchor Positioning
 * (with getBoundingClientRect fallback for browsers without position-area).
 */
export function ProfileMenu() {
  const pathname = usePathname();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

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
        className="cwid-profile-trigger touch-target inline-flex items-center gap-2 rounded-[6px] border border-rule bg-surface px-2.5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-rule-strong hover:bg-surface-muted"
        aria-label="Open profile menu"
      >
        <Image
          src="/media/people/tomasz-kowalski.jpg"
          alt="Demo profile avatar"
          width={26}
          height={26}
          priority
          unoptimized
          className="size-6.5 rounded-[4px] bg-surface-muted object-cover"
        />
        <span className="hidden xl:inline text-xs font-medium text-ink">
          Profile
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
        className="cwid-profile-popover w-72 rounded-[6px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_12px_32px_rgba(23,23,23,0.12)]"
      >
        <div className="border-b border-rule bg-surface-muted/70 px-4 py-3">
          <div className="flex items-center gap-2">
            <UserCheck aria-hidden="true" className="size-3.5 text-accent" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
              Demonstration Preview
            </span>
          </div>
          <p className="mt-1 text-sm font-semibold text-ink">
            Tomasz Kowalski
          </p>
          <p className="text-xs text-ink-secondary">
            Director of Photography · Demo session
          </p>
        </div>

        <nav aria-label="Account menu" className="p-2 space-y-0.5 text-sm">
          <Link
            href="/profile"
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 font-medium text-ink transition-colors hover:bg-surface-muted"
          >
            My Profile &amp; Credit Controls
          </Link>
          <Link
            href="/people/tomasz-kowalski"
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            View Public Profile
          </Link>
          <Link
            href="/messages"
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Messages
          </Link>
          <Link
            href="/notifications"
            onClick={closeMenu}
            className="block rounded-[4px] px-3 py-2 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Notifications
          </Link>
        </nav>

        <div className="border-t border-rule p-3">
          <AuthActionButton
            label="Sign in / Create Identity"
            variant="primary"
            size="sm"
            className="w-full"
            actionTitle="Sign In or Create Your CWID Identity"
            actionSummary="Authentication and personal account workspaces launch with Supabase Auth in Milestone 3. Use the Profile workspace to preview contributor credit controls."
          />
        </div>
      </div>
    </div>
  );
}
