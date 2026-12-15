import type { Metadata } from "next";
import { ProfileWorkspacePreview } from "@/components/domain/ProfileWorkspacePreview";
import { SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Preview your WIP Profile—contributor-controlled WIP Credits visibility, compensation privacy, and personal portfolio curation.",
};

export default function MyProfilePage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="WIP Profile"
        title="My Profile"
        lead="Preview how WIP separates your personal Portfolio Entries from shared WIP Projects and gives you sole authority over WIP Credits visibility and compensation privacy."
        statusLabel="Demonstration Workspace"
      />
      <ProfileWorkspacePreview />
    </div>
  );
}
