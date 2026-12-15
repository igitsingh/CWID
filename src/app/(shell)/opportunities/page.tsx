import type { Metadata } from "next";
import { SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "Opportunities",
  description:
    "Scoped creative commissions, production crew calls, retainers, and collaborative briefs.",
};

export default function OpportunitiesPage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 05 / COMMISSIONS"
      title="Opportunities"
      lead="Production crew calls, scoped creative commissions, editorial retainers, and co-production briefs structured around craft requirements rather than influencer bidding."
      entityFocus="OpportunityRecord"
      scopeNote="This route is a Milestone 1 structural placeholder. Opportunity publishing, application workflows, and compensation transparency controls are intentionally deferred."
      contractEntries={[
        {
          term: "Engagement Format",
          detail: "Supports `project_commission`, `production_crew`, `retainer`, `co_production`, and `full_time_role`.",
        },
        {
          term: "Issuer Attribution",
          detail: "Anchored to a verifiable `OrganisationRecord` or `PersonProfile` rather than anonymous listings.",
        },
        {
          term: "Timeline & Location",
          detail: "Explicit `on_site`, `hybrid`, or `remote` classification and production window.",
        },
        {
          term: "Scope Clarity",
          detail: "Structured deliverable expectations suitable for crew, post-production, and creator commissions.",
        },
      ]}
      governanceRules={[
        "No marketplace race-to-the-bottom bidding or public follower-count gating.",
        "Applicant submissions remain private between issuer and candidate.",
        "Completed engagements can transition cleanly into shared `ProjectRecord` credits.",
      ]}
      nextMilestoneItems={[
        "Structured opportunity publishing & brief templates.",
        "Credit-aware application submissions (attaching relevant Portfolio Entries).",
        "Discipline, engagement format, and location filtering.",
      ]}
    />
  );
}
