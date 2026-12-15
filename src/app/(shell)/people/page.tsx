import type { Metadata } from "next";
import { SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "People",
  description:
    "Discover creators, crew, directors, editors, and behind-the-scenes professionals by credited work.",
};

export default function PeoplePage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 02 / DIRECTORY"
      title="People"
      lead="An index of creators, filmmakers, editors, cinematographers, designers, writers, producers, and talent managers—ranked by credited craft rather than follower metrics."
      entityFocus="PersonProfile"
      scopeNote="This route is a Milestone 1 structural placeholder. Live directory filtering, profile persistence, and authenticated discovery will connect to PostgreSQL via Supabase in upcoming milestones."
      contractEntries={[
        {
          term: "Identity Handle",
          detail: "Stable canonical slug (`handle`) and display name without vanity follower counters.",
        },
        {
          term: "Craft Disciplines",
          detail: "Structured `craftCategories` and primary discipline covering both on-camera and behind-the-scenes roles.",
        },
        {
          term: "Availability State",
          detail: "Explicit `open_to_work`, `selective`, `booked`, or `unspecified` controlled by the individual.",
        },
        {
          term: "Credit Linkage",
          detail: "Derived solely from accepted `CreditRecord` items and public `PortfolioEntry` curations.",
        },
      ]}
      governanceRules={[
        "Equal structural prominence for behind-the-scenes crew and public-facing creators.",
        "No fabricated popularity scores, follower counts, or synthetic verification badges.",
        "Private contact details and non-public credits are excluded from public directory views.",
      ]}
      nextMilestoneItems={[
        "Craft discipline & location directory filters.",
        "Public profile pages (`/people/[handle]`) backed by Postgres RLS.",
        "Credit-based search ranking without popularity bias.",
      ]}
    />
  );
}
