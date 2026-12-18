import type { Metadata } from "next";
import { ProfileWorkspacePreview } from "@/components/domain/ProfileWorkspacePreview";

export const metadata: Metadata = {
  title: "My WIP Profile — Work In Progress",
  description:
    "Manage your WIP professional identity, curated creative work, contributor-owned project credits, and profile themes.",
};

export default function MyProfilePage() {
  return <ProfileWorkspacePreview />;
}
