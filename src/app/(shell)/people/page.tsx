import type { Metadata } from "next";
import { PeopleDirectoryView } from "@/components/domain/PeopleDirectoryView";
import { SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "People",
  description:
    "Discover creators, filmmakers, editors, cinematographers, designers, writers, and producers by credited work.",
};

export default function PeoplePage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 02 / PEOPLE DIRECTORY"
        title="People"
        lead="Independent practitioners across creative, editorial, technical, and production disciplines—searchable by craft, tools, location, and availability."
        statusLabel="Demonstration Records"
      />
      <PeopleDirectoryView />
    </div>
  );
}
