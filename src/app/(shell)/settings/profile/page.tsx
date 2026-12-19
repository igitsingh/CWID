import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsLoadingSkeleton } from "@/components/settings/SettingsLoadingSkeleton";
import { SettingsProfileView } from "@/components/settings/SettingsProfileView";
import { getCurrentUserSettingsSnapshot } from "@/modules/settings";

export const metadata: Metadata = {
  title: "Profile Settings — WIP",
  description: "Manage your personal information, contact details, and WIP profile visibility.",
};

async function ProfileSettingsContent() {
  const snapshot = await getCurrentUserSettingsSnapshot();
  return <SettingsProfileView snapshot={snapshot} />;
}

export default function SettingsProfilePage() {
  return (
    <Suspense fallback={<SettingsLoadingSkeleton />}>
      <ProfileSettingsContent />
    </Suspense>
  );
}
