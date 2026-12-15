import type { Metadata } from "next";
import { OrganisationsDirectoryView } from "@/components/domain/OrganisationsDirectoryView";
import { SectionHeader, StatusNotice } from "@/components/ui";

export const metadata: Metadata = {
  title: "Organisations",
  description:
    "Production houses, studios, creative agencies, publishers, creator-led businesses, and commissioning brands on CWID.",
};

export default function OrganisationsPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 04 / ORGANISATIONS"
        title="Organisations"
        lead="Production houses, studios, agencies, publishers, creator-led businesses, and commissioning brands indexed by their work."
        statusLabel="Demonstration Records"
      />
      <StatusNotice title="Credit Governance Boundary">
        Organisations link transparently to commissioned projects and team rosters, but never own or silently edit an individual contributor&apos;s accepted project credit.
      </StatusNotice>
      <OrganisationsDirectoryView />
    </div>
  );
}
