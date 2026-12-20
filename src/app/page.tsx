import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicHomeView } from "@/components/domain/PublicHomeView";
import { SignedInHomeView } from "@/components/domain/SignedInHomeView";
import { AppShell } from "@/components/shell";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSignedInHomeWorkspace } from "@/modules/home";
import { getPublicOpportunitiesDirectory } from "@/modules/opportunities/queries";
import { getPublicOrganisationsDirectory } from "@/modules/organisations/queries";
import { getPublicPeopleDirectory } from "@/modules/people/queries";
import { getPublicProjectsDirectory } from "@/modules/projects/queries";

export const metadata: Metadata = {
  title: {
    absolute: "WIP — Work In Progress.",
  },
  description:
    "Your work. Your people. Your story. A professional network built around work, not popularity.",
};

async function HomePageContent() {
  const { isSupabaseConfigured } = getPublicEnvConfig();
  let signedInData = null;

  if (isSupabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!authError && user) {
        signedInData = await getSignedInHomeWorkspace(user);
      }
    } catch {
      // Expired or unreadable session cookie safely falls back to the public homepage.
      signedInData = null;
    }
  }

  if (signedInData) {
    return (
      <AppShell>
        <SignedInHomeView data={signedInData} />
      </AppShell>
    );
  }

  const [peopleRes, projectsRes, orgsRes, oppsRes] = await Promise.all([
    getPublicPeopleDirectory(),
    getPublicProjectsDirectory(),
    getPublicOrganisationsDirectory(),
    getPublicOpportunitiesDirectory(),
  ]);

  return (
    <PublicHomeView
      isSupabaseConfigured={isSupabaseConfigured}
      peopleRes={peopleRes}
      projectsRes={projectsRes}
      orgsRes={orgsRes}
      oppsRes={oppsRes}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-block-size-[100dvh] flex items-center justify-center bg-[#161513] text-sm text-[#FAF7EF]/70">
          Loading WIP…
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  );
}
