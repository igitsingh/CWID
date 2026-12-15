import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreenLayout } from "@/components/auth/AuthScreenLayout";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your WIP Profile and creative credits workspace.",
};

export default function LoginPage() {
  return (
    <AuthScreenLayout
      eyebrow="WIP Account"
      title="Your work. Your people. Your story."
      subtitle="Sign in to maintain your public credits, confirm project collaborations, and showcase your craft without vanity metrics."
    >
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-ink-secondary">
            Loading sign-in form...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthScreenLayout>
  );
}
