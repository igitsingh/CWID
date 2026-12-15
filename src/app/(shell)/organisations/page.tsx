import type { Metadata } from "next";
import { SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "Organisations",
  description:
    "Production houses, agencies, studios, creator-led businesses, publishers, and brands.",
};

export default function OrganisationsPage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 04 / INSTITUTIONS"
      title="Organisations"
      lead="Production houses, agencies, creative studios, publishers, creator-led businesses, and commissioning brands indexed by the work they produce and commission."
      entityFocus="OrganisationRecord"
      scopeNote="This route is a Milestone 1 structural placeholder. Organisation entity pages, team memberships, and commissioned project ledgers will be implemented after database schema setup."
      contractEntries={[
        {
          term: "Organisation Classification",
          detail: "Covers `production_house`, `studio`, `agency`, `publisher`, `creator_business`, and `brand`.",
        },
        {
          term: "Commissioned Slate",
          detail: "Links transparently to shared `ProjectRecord` entries produced or commissioned.",
        },
        {
          term: "Roster & Representation",
          detail: "Supports explicit studio staff and talent management affiliations without owning individual credits.",
        },
        {
          term: "Jurisdiction & Base",
          detail: "Headquarters and operating regions for production and commissioning clarity.",
        },
      ]}
      governanceRules={[
        "Organisations cannot override or censor an individual's accepted contribution note on a project.",
        "No paid placement or opaque enterprise ranking in directory listings.",
        "Clear separation between an organisation's commissioned project record and individual staff portfolios.",
      ]}
      nextMilestoneItems={[
        "Organisation profile creation and role-based team administration.",
        "Commissioned project linking and opportunity publishing.",
        "Studio and production house directory browsing.",
      ]}
    />
  );
}
