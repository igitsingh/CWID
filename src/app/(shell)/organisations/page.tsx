import type { Metadata } from "next";
import { OrganisationsDirectoryView } from "@/components/domain/OrganisationsDirectoryView";
import { SectionHeader, StatusNotice } from "@/components/ui";

export const metadata: Metadata = {
  title: "Organisations",
  description:
    "Production houses, studios, creative agencies, publishers, creator-led businesses, and commissioning brands on WIP.",
};

export default function OrganisationsPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="WIP Network · Organisations"
        title="Organisations"
        lead="Production houses, studios, creative agencies, publishers, creator-led businesses, and commissioning brands across WIP Studio and WIP Network."
        statusLabel="Demonstration Records"
      />
      <StatusNotice title="Credit Governance Principle">
        Organisations link cleanly to commissioned projects and team rosters,
        while individual project credits remain owned and controlled by each
        contributor.
      </StatusNotice>
      <OrganisationsDirectoryView />
    </div>
  );
}
