import type { Metadata } from "next";
import { Suspense } from "react";
import { GlobalSearchView } from "@/components/domain/GlobalSearchView";
import { SectionHeader, Surface } from "@/components/ui";
import { getGlobalSearchDataset } from "@/modules/search/queries";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search across people, projects, credits, organisations, and opportunities on WIP.",
};

async function SearchContent() {
  const dataset = await getGlobalSearchDataset();

  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="Index Search"
        title="Search WIP"
        lead="Query across WIP Profile records, WIP Projects, WIP Credits, organisations, and scoped WIP Opportunities."
        statusLabel={dataset.source === "supabase" ? "Live Database (RLS)" : "Demonstration Index"}
      />
      <GlobalSearchView dataset={dataset} />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <SectionHeader
            indexCode="Index Search"
            title="Search WIP"
            lead="Query across WIP Profile records, WIP Projects, WIP Credits, organisations, and scoped WIP Opportunities."
          />
          <Surface className="p-6 text-sm text-ink-secondary">
            Loading index search…
          </Surface>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
