import type { Metadata } from "next";
import { Suspense } from "react";
import { ExperiencesDirectoryView } from "@/components/domain/ExperiencesDirectoryView";
import { WipPageBanner } from "@/components/domain/WipPageBanner";
import { Surface } from "@/components/ui";
import { getPublicExperiencesDirectory } from "@/modules/experiences/queries";

export const metadata: Metadata = {
  title: "Experiences",
  description:
    "Discover curated workshops, tastings, creative sessions, and community gatherings hosted on WIP.",
};

async function ExperiencesDirectoryContent() {
  const dataset = await getPublicExperiencesDirectory();

  return (
    <div className="space-y-8">
      <WipPageBanner variant="experiences" />
      <div id="experiences-directory">
        <ExperiencesDirectoryView
          initialExperiences={dataset.experiences}
          schemaMissing={dataset.schemaMissing}
          errorMessage={dataset.errorMessage}
        />
      </div>
    </div>
  );
}

export default function ExperiencesPage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading Experiences…
        </Surface>
      }
    >
      <ExperiencesDirectoryContent />
    </Suspense>
  );
}
