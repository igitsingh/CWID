"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check } from "lucide-react";
import type { LiveNotificationRecord } from "@/modules/notifications/queries";
import { Badge, Button, StatusNotice, Surface } from "@/components/ui";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(shell)/notifications/actions";

export interface LiveNotificationsViewProps {
  readonly notifications: readonly LiveNotificationRecord[];
  readonly unreadCount: number;
  readonly errorMessage: string | null;
}

type FilterMode = "all" | "unread" | "experience" | "other";

export function LiveNotificationsView({
  notifications,
  unreadCount,
  errorMessage,
}: LiveNotificationsViewProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterMode>("all");
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  const visible = notifications.filter((item) => {
    if (filter === "unread") return !item.readAt;
    if (filter === "experience") return item.targetKind === "experience";
    if (filter === "other") return item.targetKind !== "experience";
    return true;
  });

  function handleMarkRead(id: string) {
    setActionError(null);
    startTransition(async () => {
      const res = await markNotificationReadAction(id);
      if (!res.ok) {
        setActionError(res.error || "Unable to mark notification as read.");
        return;
      }
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    setActionError(null);
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.ok) {
        setActionError(res.error || "Unable to mark all notifications as read.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <StatusNotice title="Unable to load notifications">{errorMessage}</StatusNotice>
      ) : null}

      {actionError ? (
        <StatusNotice title="Action failed">{actionError}</StatusNotice>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter notifications"
        >
          {[
            { value: "all", label: `All (${notifications.length})` },
            { value: "unread", label: `Unread (${unreadCount})` },
            { value: "experience", label: "Experiences" },
            { value: "other", label: "Credits & Projects" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value as FilterMode)}
              aria-pressed={filter === tab.value}
              className={`min-h-[36px] rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === tab.value
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-rule bg-surface text-ink-secondary hover:border-rule-strong hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {unreadCount > 0 ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isPending}
            onClick={handleMarkAllRead}
          >
            <Check aria-hidden="true" className="size-3.5" />
            <span>Mark all read</span>
          </Button>
        ) : null}
      </div>

      {!errorMessage && visible.length === 0 ? (
        <Surface className="p-8 text-center text-sm text-ink-secondary">
          {filter === "unread"
            ? "You have no unread notifications."
            : "No notifications to show right now."}
        </Surface>
      ) : (
        <Surface className="divide-y divide-rule">
          {visible.map((notice) => {
            const isUnread = !notice.readAt;
            return (
              <article
                key={notice.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={isUnread ? "accent" : "outline"}>
                      {isUnread ? "Unread" : "Read"}
                    </Badge>
                    <Badge tone="outline">
                      {notice.targetKind === "experience"
                        ? "Experiences"
                        : notice.category.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <h2 className="text-base font-semibold text-ink">
                    {notice.title}
                  </h2>
                  {notice.detail ? (
                    <p className="text-sm text-ink-secondary">{notice.detail}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {notice.actionHref && notice.actionLabel ? (
                    <Link
                      href={notice.actionHref}
                      className="inline-flex items-center gap-1 font-mono text-xs font-medium text-accent hover:underline"
                    >
                      <span>{notice.actionLabel}</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  ) : null}
                  {isUnread ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleMarkRead(notice.id)}
                    >
                      Mark read
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </Surface>
      )}
    </div>
  );
}
