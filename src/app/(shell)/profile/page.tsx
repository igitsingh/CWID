import type { Metadata } from "next";
import { ProfileWorkspacePreview } from "@/components/domain/ProfileWorkspacePreview";
import { SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Preview contributor-controlled credit visibility, compensation privacy, and personal portfolio curation.",
};

export default function MyProfilePage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 08 / MY PROFILE"
        title="My Profile"
        lead="Preview how CWID separates your personal Portfolio Entries from shared Project Records and gives you sole authority over credit visibility and compensation privacy."
        statusLabel="Demonstration Workspace"
      />
      <ProfileWorkspacePreview />
    </div>
  );
}
