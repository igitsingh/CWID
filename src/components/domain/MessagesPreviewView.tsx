"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { AuthActionButton, Badge, StatusNotice, Surface } from "@/components/ui";

interface DemoThread {
  readonly id: string;
  readonly subject: string;
  readonly contextLabel: string;
  readonly contextHref: string;
  readonly participantName: string;
  readonly participantHandle: string;
  readonly participantRole: string;
  readonly updatedLabel: string;
  readonly previewLines: readonly {
    readonly speaker: string;
    readonly text: string;
  }[];
}

const DEMO_THREADS: readonly DemoThread[] = [
  {
    id: "thread-1",
    subject: "Main Title Sequence Credit Confirmation",
    contextLabel: "Project · Afterlight (Season 1)",
    contextHref: "/projects/afterlight",
    participantName: "Mei-Ling Tan",
    participantHandle: "meiling-tan",
    participantRole: "Supervising Editor",
    updatedLabel: "Demonstration thread",
    previewLines: [
      {
        speaker: "Mei-Ling Tan",
        text: "We locked the conform for Episodes 1–4 and sent your Main Title Sequence Designer credit invitation for review.",
      },
      {
        speaker: "Context Note",
        text: "On WIP, Kenji Takahashi reviews and accepts the exact role title and contribution description before it becomes part of the public ledger.",
      },
    ],
  },
  {
    id: "thread-2",
    subject: "1st AC Availability — Paris & Lyon Architectural Shoot",
    contextLabel: "Opportunity · Production Crew Call",
    contextHref: "/opportunities?selected=first-ac-steadicam-autumn-shoot",
    participantName: "Claire Beaumont",
    participantHandle: "claire-beaumont",
    participantRole: "Creative Director, Atelier Sable",
    updatedLabel: "Demonstration thread",
    previewLines: [
      {
        speaker: "Claire Beaumont",
        text: "Sharing the 5-day location schedule and rental house prep window in Paris ahead of February shooting.",
      },
    ],
  },
  {
    id: "thread-3",
    subject: "Build with Purpose — Employer Branding Master Credit Sheet",
    contextLabel: "Project · Build with Purpose — Naukri.com (InfoEdge)",
    contextHref: "/projects/build-with-purpose",
    participantName: "Sachin Singh",
    participantHandle: "sachin-singh",
    participantRole: "Editor, TRING APPS",
    updatedLabel: "Project thread",
    previewLines: [
      {
        speaker: "Sachin Singh",
        text: "Final Naukri.com (InfoEdge) master exported with TRING APPS credits locked for Sarthak Modi (Director) and Shiv (Creative Director).",
      },
    ],
  },
];

export function MessagesPreviewView() {
  const [selectedId, setSelectedId] = useState(DEMO_THREADS[0]?.id ?? "thread-1");
  const activeThread =
    DEMO_THREADS.find((t) => t.id === selectedId) ?? DEMO_THREADS[0];

  return (
    <div className="space-y-6">
      <StatusNotice title="Authentication Required for Live Messaging">
        WIP threads are private correspondence anchored to WIP Projects, WIP
        Credits, and WIP Opportunities. Below is a static UX demonstration;
        sending and receiving real messages requires an authenticated session.
      </StatusNotice>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Surface className="divide-y divide-rule lg:col-span-5">
          <div className="bg-surface-muted px-4 py-3 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
              Sample Context Threads
            </span>
            <Badge tone="editorial">Demo</Badge>
          </div>
          {DEMO_THREADS.map((thread) => {
            const active = thread.id === activeThread?.id;
            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => setSelectedId(thread.id)}
                aria-current={active ? "true" : undefined}
                className={`w-full p-4 text-start transition-colors ${
                  active ? "bg-accent-tint/60" : "hover:bg-surface-muted"
                }`}
              >
                <p className="text-xs font-medium text-accent">
                  {thread.contextLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {thread.subject}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  With {thread.participantName} ({thread.participantRole})
                </p>
              </button>
            );
          })}
        </Surface>

        {activeThread ? (
          <Surface className="flex flex-col justify-between p-6 lg:col-span-7 space-y-6">
            <div className="space-y-5">
              <div className="border-b border-rule pb-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="outline">{activeThread.contextLabel}</Badge>
                  <Link
                    href={activeThread.contextHref}
                    className="inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
                  >
                    <span>Open linked record</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
                <h2 className="type-h2 text-ink">{activeThread.subject}</h2>
                <p className="text-xs text-ink-secondary">
                  Correspondent:{" "}
                  <Link
                    href={`/people/${activeThread.participantHandle}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {activeThread.participantName}
                  </Link>{" "}
                  — {activeThread.participantRole}
                </p>
              </div>

              <div className="space-y-3">
                {activeThread.previewLines.map((line) => (
                  <div
                    key={line.text}
                    className="rounded-[6px] border border-rule bg-canvas p-4 space-y-1"
                  >
                    <p className="font-mono text-xs font-medium text-ink">
                      {line.speaker}
                    </p>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {line.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-rule pt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs text-ink-muted">
                Private correspondence requires an authenticated session.
              </span>
              <AuthActionButton
                label="Sign in to Reply"
                variant="primary"
                size="sm"
                actionTitle="Sign In to Send Messages"
                actionSummary="Private production threads and inquiry replies require Supabase Auth and Row Level Security, arriving in Milestone 3."
              />
            </div>
          </Surface>
        ) : null}
      </div>
    </div>
  );
}
