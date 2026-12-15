import type { Metadata } from "next";
import { Suspense } from "react";
import { OpportunitiesView } from "@/components/domain/OpportunitiesView";
import { SectionHeader, Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "Opportunities",
  description:
    "Scoped freelance gigs, project commissions, retainers, full-time roles, crew calls, and transparent creator collaborations.",
};

export default function OpportunitiesPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 05 / OPPORTUNITIES"
        title="Opportunities"
        lead="Scoped briefs across freelance gigs, project commissions, retainers, full-time employment, production crew calls, and creator collaborations—keeping paid engagements strictly distinct from unpaid collaborations."
        statusLabel="Demonstration Records"
      />
      <Suspense
        fallback={
          <Surface className="p-6 text-sm text-ink-secondary">
            Loading opportunities…
          </Surface>
        }
      >
        <OpportunitiesView />
      </Suspense>
    </div>
  );
}
