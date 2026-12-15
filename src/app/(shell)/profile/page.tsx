import type { Metadata } from "next";
import { ProjectCreditSpecimen, SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Manage your professional identity, curated portfolio entries, accepted credits, and privacy settings.",
};

export default function MyProfilePage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 08 / IDENTITY"
      title="My Profile"
      lead="Your personal workspace for curating Portfolio Entries, reviewing accepted Credits, and governing individual visibility and compensation disclosure preferences."
      entityFocus="PersonProfile & PortfolioEntry"
      scopeNote="This route is a Milestone 1 structural placeholder. Authentication is not active yet; no user session or private personal data is stored or displayed."
      contractEntries={[
        {
          term: "Curated Portfolio Layer",
          detail: "Select which accepted credits appear as featured `PortfolioEntry` case studies and set custom headings.",
        },
        {
          term: "Credit Ownership",
          detail: "Edit your own contribution descriptions and toggle `public`, `network_only`, or `private` visibility.",
        },
        {
          term: "Compensation Privacy",
          detail: "Optional per-credit compensation arrangement (`disclosed: false` by default).",
        },
        {
          term: "Discipline & Availability",
          detail: "Maintain primary craft, secondary disciplines, and booking availability status.",
        },
      ]}
      governanceRules={[
        "Portfolio presentation is personal: your framing never alters another contributor's view of the project.",
        "Removing a project from your public portfolio preserves your underlying credit governance choice.",
        "Private preferences and compensation notes are never leaked to public profile endpoints.",
      ]}
      nextMilestoneItems={[
        "Supabase Auth sign-in and session-gated profile editor.",
        "Portfolio ordering, custom case-study commentary, and visibility toggles.",
        "Pending credit invitation review queue.",
      ]}
    >
      <ProjectCreditSpecimen />
    </SectionBlueprint>
  );
}
