import { io } from "next/cache";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface LiveNotificationRecord {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly detail: string;
  readonly targetKind: string;
  readonly targetId: string | null;
  readonly readAt: string | null;
  readonly createdAt: string;
  readonly actionHref: string | null;
  readonly actionLabel: string | null;
}

export interface LiveNotificationsDataset {
  readonly authenticated: boolean;
  readonly notifications: readonly LiveNotificationRecord[];
  readonly unreadCount: number;
  readonly errorMessage: string | null;
}

function resolveNonExperienceTarget(targetKind: string): {
  readonly href: string | null;
  readonly label: string | null;
} {
  switch (targetKind) {
    case "project":
    case "credit":
    case "credit_invitation":
      return { href: "/projects", label: "View projects" };
    case "opportunity":
      return { href: "/opportunities", label: "View opportunities" };
    case "organisation":
      return { href: "/organisations", label: "View organisations" };
    case "profile":
      return { href: "/profile", label: "View profile" };
    default:
      return { href: null, label: null };
  }
}

export async function getLiveNotificationsForCurrentUser(): Promise<LiveNotificationsDataset> {
  await io();
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return {
      authenticated: false,
      notifications: [],
      unreadCount: 0,
      errorMessage: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authenticated: false,
      notifications: [],
      unreadCount: 0,
      errorMessage: null,
    };
  }

  const { data: rows, error } = await supabase
    .from("notifications")
    .select("id, category, title, detail, target_kind, target_id, read_at, created_at")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return {
      authenticated: true,
      notifications: [],
      unreadCount: 0,
      errorMessage: error.message || "Unable to load notifications.",
    };
  }

  const expIds = Array.from(
    new Set(
      (rows ?? [])
        .filter((r) => r.target_kind === "experience" && Boolean(r.target_id))
        .map((r) => r.target_id as string),
    ),
  );

  // Uses authenticated client so RLS determines which experiences the user may access.
  // Inaccessible or deleted experiences resolve cleanly to /experiences/my without leaking existence.
  const expSlugById = new Map<string, string>();
  if (expIds.length > 0) {
    const { data: expRows } = await supabase
      .from("experiences")
      .select("id, slug")
      .in("id", expIds);
    for (const exp of expRows ?? []) {
      if (exp.slug) {
        expSlugById.set(exp.id, exp.slug);
      }
    }
  }

  const notifications: LiveNotificationRecord[] = (rows ?? []).map((row) => {
    if (row.target_kind === "experience") {
      const slug = row.target_id ? expSlugById.get(row.target_id) : undefined;
      return {
        id: row.id,
        category: row.category,
        title: row.title,
        detail: row.detail,
        targetKind: row.target_kind,
        targetId: row.target_id,
        readAt: row.read_at,
        createdAt: row.created_at,
        actionHref: slug ? `/experiences/${slug}` : "/experiences/my",
        actionLabel: slug ? "View experience" : "View My Experiences",
      };
    }

    const resolved = resolveNonExperienceTarget(row.target_kind);
    return {
      id: row.id,
      category: row.category,
      title: row.title,
      detail: row.detail,
      targetKind: row.target_kind,
      targetId: row.target_id,
      readAt: row.read_at,
      createdAt: row.created_at,
      actionHref: resolved.href,
      actionLabel: resolved.label,
    };
  });

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return {
    authenticated: true,
    notifications,
    unreadCount,
    errorMessage: null,
  };
}
