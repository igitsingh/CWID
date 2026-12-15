"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignupForm() {
  const router = useRouter();
  const { isSupabaseConfigured } = getPublicEnvConfig();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSupabaseConfigured || pending) return;

    if (password.length < 8) {
      setErrorMessage("Please use a password with at least 8 characters.");
      return;
    }

    setPending(true);
    setErrorMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/onboarding")}`;

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (data.session) {
        router.push("/onboarding");
        router.refresh();
        return;
      }

      setConfirmationEmail(email.trim());
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unable to create account right now.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="type-h2 text-ink">Create your WIP identity</h2>
        <p className="text-sm text-ink-secondary">
          Start with your account, then claim your unique <code className="font-mono text-ink">@handle</code>{" "}
          and primary creative discipline.
        </p>
      </div>

      {!isSupabaseConfigured ? (
        <div className="rounded-[14px] border border-rule-strong bg-canvas p-5 space-y-2.5 text-sm">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <AlertCircle aria-hidden="true" className="size-4 text-accent" />
            <span>Supabase environment keys not connected yet</span>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Account registration connects once{" "}
            <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are set in your
            environment.
          </p>
          <div className="pt-1">
            <Link
              href="/profile"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              preview demo workspace instead
            </Link>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-accent/40 bg-accent-tint/50 px-4 py-3 text-xs text-ink"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {confirmationEmail ? (
        <div className="rounded-[14px] border border-positive/40 bg-canvas p-5 space-y-3 text-sm">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <CheckCircle2 aria-hidden="true" className="size-4 text-positive" />
            <span>Confirm your email address</span>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            We sent a verification link to <strong className="text-ink">{confirmationEmail}</strong>.
            Opening that link will bring you straight into WIP Profile onboarding.
          </p>
          <Link
            href="/login"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="block text-xs font-semibold text-ink">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              disabled={!isSupabaseConfigured || pending}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="e.g. Sachin Singh"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="block text-xs font-semibold text-ink">
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              disabled={!isSupabaseConfigured || pending}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@studio.com"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-password" className="block text-xs font-semibold text-ink">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              disabled={!isSupabaseConfigured || pending}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={!isSupabaseConfigured || pending}
            className={buttonClasses({
              variant: "primary",
              size: "md",
              className: "w-full justify-center rounded-[12px] disabled:opacity-60",
            })}
          >
            {pending ? "creating account..." : "continue to onboarding"}
          </button>
        </form>
      )}

      <div className="border-t border-rule pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
        <span>Already have a WIP identity?</span>
        <Link href="/login" className="font-semibold text-accent hover:underline">
          sign in →
        </Link>
      </div>
    </div>
  );
}
