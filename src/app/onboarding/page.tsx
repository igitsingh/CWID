import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { buttonClasses } from "@/components/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserSession } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Onboarding",
  description: "Claim your WIP handle and configure your primary creative discipline.",
};

async function OnboardingContent() {
  await connection();
  const session = await getCurrentUserSession();

  if (!session.isConfigured) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <AlertCircle aria-hidden="true" className="size-4 text-accent" />
          <span>Supabase keys required for profile onboarding</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-secondary">
          Connect <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> and apply{" "}
          <code className="font-mono text-ink">supabase/seed_taxonomies.sql</code> to claim real
          WIP handles and profiles.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/profile" className={buttonClasses({ variant: "primary", size: "sm" })}>
            preview demo profile
          </Link>
          <Link href="/" className={buttonClasses({ variant: "secondary", size: "sm" })}>
            explore WIP
          </Link>
        </div>
      </div>
    );
  }

  if (!session.user) {
    redirect("/login?next=/onboarding");
  }

  if (session.profile) {
    redirect("/profile");
  }

  const supabase = await createSupabaseServerClient();
  const { data: roles } = await supabase
    .from("professional_roles")
    .select("id, slug, name, category")
    .order("name", { ascending: true });

  const metaName =
    typeof session.user.user_metadata?.full_name === "string"
      ? session.user.user_metadata.full_name
      : "";

  return (
    <OnboardingForm
      initialDisplayName={metaName}
      initialEmail={session.user.email ?? ""}
      roles={roles ?? []}
    />
  );
}

export default function OnboardingPage() {
  return (
    <AuthScreenLayout
      eyebrow="WIP Onboarding"
      title="Claim your handle and creative discipline."
      subtitle="Once your profile is saved, you can showcase credits, invite collaborators, and verify your role across real projects."
    >
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-ink-secondary">
            Preparing your WIP onboarding...
          </div>
        }
      >
        <OnboardingContent />
      </Suspense>
    </AuthScreenLayout>
  );
}
