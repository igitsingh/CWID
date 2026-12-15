import type { Metadata } from "next";
import { SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "Notifications",
  description:
    "Credit attribution invitations, amendment requests, and collaboration updates.",
};

export default function NotificationsPage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 07 / WORKSPACE"
      title="Notifications"
      lead="High-signal operational notices focused on credit invitations, credit amendment requests, project publications, and opportunity responses—never engagement bait."
      entityFocus="NotificationItem"
      scopeNote="This route is a Milestone 1 structural placeholder. Event delivery, unread state, and consent action handlers will be connected once Supabase Auth and database triggers are active."
      contractEntries={[
        {
          term: "Credit Invitations",
          detail: "Alerts when a collaborator proposes a `CreditRecord` linking you to a shared project.",
        },
        {
          term: "Amendment Consent",
          detail: "Explicit approval requests if a project owner proposes edits affecting a shared record.",
        },
        {
          term: "Project Milestones",
          detail: "Status updates when a credited project transitions to released or archived.",
        },
        {
          term: "Opportunity Notices",
          detail: "Direct status changes on active commission or crew applications.",
        },
      ]}
      governanceRules={[
        "Zero vanity notifications (no 'someone viewed your profile' or synthetic streak prompts).",
        "Credit acceptance requires explicit action—credits are never auto-published without consent.",
        "User-private notification stream protected by session ownership.",
      ]}
      nextMilestoneItems={[
        "Consent-based credit accept / decline / request-revision actions.",
        "Transactional email & in-app notification preferences.",
        "Real-time subscription updates per authenticated user.",
      ]}
    />
  );
}
