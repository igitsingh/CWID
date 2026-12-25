import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExperienceDetailView } from "@/components/domain/ExperienceDetailView";
import { Surface } from "@/components/ui";
import { getExperienceBySlug } from "@/modules/experiences/queries";

export const metadata: Metadata = {
  title: "Experience Details",
  description: "Schedule, host details, and participation information on WIP Experiences.",
};

async function ExperienceDetailContent({ slug }: { readonly slug: string }) {
  const dataset = await getExperienceBySlug(slug);
  if (!dataset) {
    notFound();
  }
  return <ExperienceDetailView dataset={dataset} />;
}

export default async function ExperienceDetailPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading experience…
        </Surface>
      }
    >
      <ExperienceDetailContent slug={slug} />
    </Suspense>
  );
}
