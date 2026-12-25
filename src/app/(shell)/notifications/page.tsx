import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveNotificationsView } from "@/components/domain/LiveNotificationsView";
import { NotificationsPreviewView } from "@/components/domain/NotificationsPreviewView";
import { WipPageBanner } from "@/components/domain/WipPageBanner";
import { Surface } from "@/components/ui";
import { getLiveNotificationsForCurrentUser } from "@/modules/notifications/queries";

export const metadata: Metadata = {
  title: "Notifications",
  description:
    "Credit attribution invitations, amendment requests, experience updates, and project alerts.",
};

async function NotificationsContent() {
  const dataset = await getLiveNotificationsForCurrentUser();

  if (!dataset.authenticated) {
    return <NotificationsPreviewView />;
  }

  return (
    <LiveNotificationsView
      notifications={dataset.notifications}
      unreadCount={dataset.unreadCount}
      errorMessage={dataset.errorMessage}
    />
  );
}

export default function NotificationsPage() {
  return (
    <div className="space-y-8">
      <WipPageBanner variant="notifications" />
      <Suspense
        fallback={
          <Surface className="p-8 text-sm text-ink-secondary">
            Loading notifications…
          </Surface>
        }
      >
        <NotificationsContent />
      </Suspense>
    </div>
  );
}
