"use client";

import { useEffect } from "react";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";

export interface RecentVisitEntry {
  readonly kind: "project" | "person" | "organisation";
  readonly href: string;
  readonly title: string;
  readonly subtitle: string;
  readonly visitedAt: string;
}

const MAX_RECENT_ITEMS = 5;
const EMPTY_RECENT: readonly RecentVisitEntry[] = [];
const snapshotCache = new Map<
  string,
  { raw: string | null; items: readonly RecentVisitEntry[] }
>();

function storageKeyForUser(userId: string): string {
  return `wip_recent_${userId}`;
}

export function readRecentVisitsForUser(userId: string): readonly RecentVisitEntry[] {
  if (typeof window === "undefined" || !userId) return EMPTY_RECENT;
  const key = storageKeyForUser(userId);
  try {
    const raw = window.localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.items;
    }

    if (!raw) {
      snapshotCache.set(key, { raw: null, items: EMPTY_RECENT });
      return EMPTY_RECENT;
    }

    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is RecentVisitEntry =>
            Boolean(item) &&
            typeof item.href === "string" &&
            typeof item.title === "string" &&
            typeof item.subtitle === "string",
        )
      : EMPTY_RECENT;

    const stableItems = items.length > 0 ? items : EMPTY_RECENT;
    snapshotCache.set(key, { raw, items: stableItems });
    return stableItems;
  } catch {
    return EMPTY_RECENT;
  }
}

export function RecentVisitTracker({
  kind,
  href,
  title,
  subtitle,
}: {
  readonly kind: RecentVisitEntry["kind"];
  readonly href: string;
  readonly title: string;
  readonly subtitle: string;
}) {
  const { user } = useAuthSession();

  useEffect(() => {
    if (!user?.id || typeof window === "undefined") return;
    const key = storageKeyForUser(user.id);
    const existing = readRecentVisitsForUser(user.id).filter(
      (entry) => entry.href !== href,
    );
    const next: RecentVisitEntry[] = [
      {
        kind,
        href,
        title,
        subtitle,
        visitedAt: new Date().toISOString(),
      },
      ...existing,
    ].slice(0, MAX_RECENT_ITEMS);

    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(key, serialized);
      snapshotCache.set(key, { raw: serialized, items: next });
    } catch {
      // Ignore storage quota errors
    }
  }, [href, kind, subtitle, title, user?.id]);

  return null;
}
