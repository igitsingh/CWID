import type { Metadata } from "next";
import { Suspense } from "react";
import { OrganisationsDirectoryView } from "@/components/domain/OrganisationsDirectoryView";
import { SectionHeader, StatusNotice, Surface } from "@/components/ui";
import { getPublicOrganisationsDirectory } from "@/modules/organisations/queries";

export const metadata: Metadata = {
  title: "Organisations",
  description:
    "Production houses, studios, creative agencies, publishers, creator-led businesses, and commissioning brands on WIP.",
};

async function OrganisationsDirectoryContent() {
  const { source, organisations, projectCountByOrgId, professionalCountByOrgId } =
    await getPublicOrganisationsDirectory();

  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="WIP Network · Organisations"
        title="Organisations"
        lead="Production houses, studios, creative agencies, publishers, creator-led businesses, and commissioning brands across WIP Studio and WIP Network."
        statusLabel={source === "supabase" ? "Live Database (RLS)" : "Demonstration Records"}
      />
      <StatusNotice title="Credit Governance Principle">
        Organisations link cleanly to commissioned projects and team rosters,
        while individual project credits remain owned and controlled by each
        contributor.
      </StatusNotice>
      <OrganisationsDirectoryView
        initialOrganisations={organisations}
        projectCountByOrgId={projectCountByOrgId}
        professionalCountByOrgId={professionalCountByOrgId}
        dataSource={source}
      />
    </div>
  );
}

export default function OrganisationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <SectionHeader
            indexCode="WIP Network · Organisations"
            title="Organisations"
            lead="Production houses, studios, creative agencies, publishers, creator-led businesses, and commissioning brands across WIP Studio and WIP Network."
          />
          <Surface className="p-8 text-sm text-ink-secondary">
            Loading organisations directory…
          </Surface>
        </div>
      }
    >
      <OrganisationsDirectoryContent />
    </Suspense>
  );
}
