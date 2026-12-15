import type { Metadata } from "next";
import { NotificationsPreviewView } from "@/components/domain/NotificationsPreviewView";
import { SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Notifications",
  description:
    "Credit attribution invitations, amendment requests, and project updates.",
};

export default function NotificationsPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 07 / NOTIFICATIONS"
        title="Notifications"
        lead="High-signal operational updates for credit invitations, consent requests, and opportunity deadlines."
        statusLabel="Auth-Gated Preview"
      />
      <NotificationsPreviewView />
    </div>
  );
}
