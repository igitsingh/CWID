import type { Metadata } from "next";
import { Suspense } from "react";
import { GlobalSearchView } from "@/components/domain/GlobalSearchView";
import { SectionHeader, Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search across demonstration records for people, projects, credits, organisations, and opportunities on WIP.",
};

export default function SearchPage() {
  return (
    <div className="space-y-8">
      <SectionHeader
        indexCode="Index Search"
        title="Search WIP"
        lead="Query across WIP Profile records, WIP Projects, WIP Credits, organisations, and scoped WIP Opportunities."
        statusLabel="Demonstration Index"
      />
      <Suspense
        fallback={
          <Surface className="p-6 text-sm text-ink-secondary">
            Loading index search…
          </Surface>
        }
      >
        <GlobalSearchView />
      </Suspense>
    </div>
  );
}
