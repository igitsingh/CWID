import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create Identity",
  description: "Claim your WIP handle and start building a verified work-credit identity.",
};

export default function SignupPage() {
  return (
    <AuthScreenLayout
      eyebrow="New WIP Identity"
      title="Build your identity around actual work."
      subtitle="Every contributor—directors, editors, cinematographers, writers, designers, crew, and studios—owns their own verified record."
    >
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-ink-secondary">
            Loading registration...
          </div>
        }
      >
        <SignupForm />
      </Suspense>
    </AuthScreenLayout>
  );
}
