import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsBillingView } from "@/components/settings/SettingsBillingView";
import { SettingsLoadingSkeleton } from "@/components/settings/SettingsLoadingSkeleton";
import { getCurrentUserSettingsSnapshot } from "@/modules/settings";

export const metadata: Metadata = {
  title: "Billing & Subscription — WIP",
  description: "Manage your WIP subscription plan, view invoices, and update billing details.",
};

async function BillingSettingsContent() {
  const snapshot = await getCurrentUserSettingsSnapshot();
  return <SettingsBillingView snapshot={snapshot} />;
}

export default function SettingsBillingPage() {
  return (
    <Suspense fallback={<SettingsLoadingSkeleton />}>
      <BillingSettingsContent />
    </Suspense>
  );
}
