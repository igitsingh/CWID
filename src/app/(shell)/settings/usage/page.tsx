import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsLoadingSkeleton } from "@/components/settings/SettingsLoadingSkeleton";
import { SettingsUsageView } from "@/components/settings/SettingsUsageView";
import { getCurrentUserSettingsSnapshot } from "@/modules/settings";

export const metadata: Metadata = {
  title: "Usage & Limits — WIP",
  description: "Track your WIP slates, portfolio entries, vault items, storage, and plan limits.",
};

async function UsageSettingsContent() {
  const snapshot = await getCurrentUserSettingsSnapshot();
  return <SettingsUsageView snapshot={snapshot} />;
}

export default function SettingsUsagePage() {
  return (
    <Suspense fallback={<SettingsLoadingSkeleton />}>
      <UsageSettingsContent />
    </Suspense>
  );
}
