import type { Metadata } from "next";
import { Suspense } from "react";
import { OpportunitiesView } from "@/components/domain/OpportunitiesView";
import { WipPageBanner } from "@/components/domain/WipPageBanner";
import { Surface } from "@/components/ui";
import { getPublicOpportunitiesDirectory } from "@/modules/opportunities/queries";

export const metadata: Metadata = {
  title: "Opportunities",
  description:
    "Scoped freelance gigs, project commissions, retainers, full-time roles, crew calls, and transparent creator collaborations.",
};

async function OpportunitiesContent() {
  const { source, opportunities } = await getPublicOpportunitiesDirectory();
  return (
    <div className="space-y-8">
      <WipPageBanner variant="opportunities" />
      <OpportunitiesView initialOpportunities={opportunities} dataSource={source} />
    </div>
  );
}

export default function OpportunitiesPage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-6 text-sm text-ink-secondary">
          Loading opportunities…
        </Surface>
      }
    >
      <OpportunitiesContent />
    </Suspense>
  );
}
