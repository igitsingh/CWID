import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectsDirectoryView } from "@/components/domain/ProjectsDirectoryView";
import { WipProjectsBanner } from "@/components/domain/WipProjectsBanner";
import { SectionHeader, Surface } from "@/components/ui";
import { getPublicProjectsDirectory } from "@/modules/projects/queries";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Shared records of creative work spanning films, documentaries, brand films, series, podcasts, campaigns, and publications.",
};

async function ProjectsDirectoryContent() {
  const { source, projects, creditsByProjectId, organisationsById } =
    await getPublicProjectsDirectory();

  return (
    <div className="space-y-8">
      <WipProjectsBanner showDirectoryCta={false} />
      <SectionHeader
        indexCode="WIP Projects"
        title="Projects"
        lead="Canonical project records across film, documentary, advertising, digital series, YouTube productions, podcasts, photography, and print—each linking independent WIP Credits."
        statusLabel={source === "supabase" ? "Live Database (RLS)" : "Demonstration Records"}
      />
      <ProjectsDirectoryView
        initialProjects={projects}
        creditsByProjectId={creditsByProjectId}
        organisationsById={organisationsById}
        dataSource={source}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <SectionHeader
            indexCode="WIP Projects"
            title="Projects"
            lead="Canonical project records across film, documentary, advertising, digital series, YouTube productions, podcasts, photography, and print—each linking independent WIP Credits."
          />
          <Surface className="p-8 text-sm text-ink-secondary">
            Loading projects directory…
          </Surface>
        </div>
      }
    >
      <ProjectsDirectoryContent />
    </Suspense>
  );
}
