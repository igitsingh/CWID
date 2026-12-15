import type { Metadata } from "next";
import { Suspense } from "react";
import { PeopleDirectoryView } from "@/components/domain/PeopleDirectoryView";
import { SectionHeader, Surface } from "@/components/ui";
import { getPublicPeopleDirectory } from "@/modules/people/queries";

export const metadata: Metadata = {
  title: "People",
  description:
    "Discover creators, filmmakers, editors, cinematographers, designers, writers, and producers by credited work.",
};

async function PeopleDirectoryContent() {
  const { source, records } = await getPublicPeopleDirectory();

  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="WIP Network · People"
        title="People"
        lead="Independent practitioners across creative, editorial, technical, and production disciplines on WIP Network—searchable by craft, tools, location, and availability."
        statusLabel={source === "supabase" ? "Live Database (RLS)" : "Demonstration Records"}
      />
      <PeopleDirectoryView initialRecords={records} dataSource={source} />
    </div>
  );
}

export default function PeoplePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <SectionHeader
            indexCode="WIP Network · People"
            title="People"
            lead="Independent practitioners across creative, editorial, technical, and production disciplines on WIP Network—searchable by craft, tools, location, and availability."
          />
          <Surface className="p-8 text-sm text-ink-secondary">
            Loading people directory…
          </Surface>
        </div>
      }
    >
      <PeopleDirectoryContent />
    </Suspense>
  );
}
