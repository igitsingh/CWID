import type { Metadata } from "next";
import { Suspense } from "react";
import { OpportunitiesView } from "@/components/domain/OpportunitiesView";
import { Surface } from "@/components/ui";

export const metadata: Metadata = {
  title: "Opportunities",
  description:
    "Scoped freelance gigs, project commissions, retainers, full-time roles, crew calls, and transparent creator collaborations.",
};

export default function OpportunitiesPage() {
  return (
    <Suspense
      fallback={
        <Surface className="p-6 text-sm text-ink-secondary">
          Loading opportunities…
        </Surface>
      }
    >
      <OpportunitiesView />
    </Suspense>
  );
}
