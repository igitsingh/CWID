import type { Metadata } from "next";
import { ProjectsDirectoryView } from "@/components/domain/ProjectsDirectoryView";
import { SectionHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Shared records of creative work spanning films, documentaries, brand films, series, podcasts, campaigns, and publications.",
};

export default function ProjectsPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="CWID · 03 / PROJECT DATABASE"
        title="Projects"
        lead="Canonical records of creative work across film, documentary, advertising, digital series, YouTube productions, podcasts, photography, and print—each linking independent contributor credits."
        statusLabel="Demonstration Records"
      />
      <ProjectsDirectoryView />
    </div>
  );
}
