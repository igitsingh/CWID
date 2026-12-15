import type { Metadata } from "next";
import { ProfileWorkspacePreview } from "@/components/domain/ProfileWorkspacePreview";

export const metadata: Metadata = {
  title: "Tomasz Kowalski — WIP Profile",
  description:
    "Director of Photography · 16mm, large-format digital, and architectural lighting. Curated work, verified project credits, and studio affiliations on WIP.",
};

export default function MyProfilePage() {
  return <ProfileWorkspacePreview />;
}
