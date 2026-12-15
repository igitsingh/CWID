import type { Metadata } from "next";
import { ProfileWorkspacePreview } from "@/components/domain/ProfileWorkspacePreview";

export const metadata: Metadata = {
  title: "Sachin Singh — WIP Profile",
  description:
    "Film & Commercial Editor crafting employer branding films, narrative pacing, and post-production. Curated work and project credits on WIP.",
};

export default function MyProfilePage() {
  return <ProfileWorkspacePreview />;
}
