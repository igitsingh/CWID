"use client";

import Link from "next/link";
import { useAuthSession } from "./AuthSessionProvider";

/**
 * Displays live account status when authenticated, auth CTA when Supabase is connected,
 * or an honest demonstration workspace badge when keys are not yet configured.
 */
export function WorkspaceModeBadge() {
  const { isConfigured, user, profile } = useAuthSession();

  if (user && profile) {
    return (
      <Link
        href="/profile"
        className="rounded-full bg-surface border border-rule px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-rule-strong"
      >
        @{profile.handle}
      </Link>
    );
  }

  if (user && !profile) {
    return (
      <Link
        href="/onboarding"
        className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-medium text-accent hover:underline"
      >
        finish onboarding
      </Link>
    );
  }

  if (isConfigured) {
    return (
      <Link
        href="/login"
        className="rounded-full bg-surface border border-rule px-2.5 py-0.5 text-[11px] font-medium text-ink hover:border-rule-strong"
      >
        sign in
      </Link>
    );
  }

  return (
    <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-medium text-accent">
      demo workspace
    </span>
  );
}
