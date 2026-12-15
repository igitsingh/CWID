import type { Metadata } from "next";
import { SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "Messages",
  description:
    "Direct project inquiries, credit coordination, and production communication threads.",
};

export default function MessagesPage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 06 / WORKSPACE"
      title="Messages"
      lead="Context-anchored threads for project inquiries, production coordination, opportunity discussions, and credit verification requests."
      entityFocus="MessageThreadSummary"
      scopeNote="This route is a Milestone 1 structural placeholder. Real-time messaging, thread persistence, and authenticated participant access are deferred to later milestones."
      contractEntries={[
        {
          term: "Context Binding",
          detail: "Each thread carries a `contextKind`: `project`, `credit_review`, `opportunity`, or `direct`.",
        },
        {
          term: "Strict Privacy",
          detail: "Messages are strictly private between explicit participants and never exposed in public routes.",
        },
        {
          term: "Structured Subjects",
          detail: "Threads stay tied to concrete work records or briefs to reduce unsolicited noise.",
        },
        {
          term: "Participant Scope",
          detail: "Supports two-party and production-team correspondence.",
        },
      ]}
      governanceRules={[
        "Private correspondence is never exposed to unauthenticated routes or public profiles.",
        "Credit amendment negotiations happen transparently with explicit audit trails.",
        "No spam broadcast channels or automated engagement nudges.",
      ]}
      nextMilestoneItems={[
        "Authenticated thread storage with Supabase Row Level Security.",
        "Project-linked and opportunity-linked conversation initiation.",
        "Attachment references and read-state synchronization.",
      ]}
    />
  );
}
