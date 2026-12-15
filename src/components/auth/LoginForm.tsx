"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, KeyRound, Mail } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { cn } from "@/lib/cn";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "password" | "magic-link";

function safeNextPath(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/profile";
  }
  return value;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isSupabaseConfigured } = getPublicEnvConfig();

  const initialError = searchParams.get("error");
  const nextPath = safeNextPath(searchParams.get("next"));

  const [mode, setMode] = useState<AuthMode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSupabaseConfigured || pending) return;

    setPending(true);
    setErrorMessage(null);
    setMagicLinkSent(false);

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "magic-link") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: redirectTo,
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        setMagicLinkSent(true);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      const userId = data.user?.id;
      if (userId) {
        const { data: existingProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", userId)
          .maybeSingle();

        router.push(existingProfile ? nextPath : "/onboarding");
        router.refresh();
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unable to sign in right now.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="type-h2 text-ink">Sign in to WIP</h2>
        <p className="text-sm text-ink-secondary">
          Access your WIP Profile, manage your credits, and collaborate across projects.
        </p>
      </div>

      {!isSupabaseConfigured ? (
        <div className="rounded-[14px] border border-rule-strong bg-canvas p-5 space-y-2.5 text-sm">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <AlertCircle aria-hidden="true" className="size-4 text-accent" />
            <span>Supabase environment keys not connected yet</span>
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Authentication activates automatically once{" "}
            <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="font-mono text-ink">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> are added to{" "}
            <code className="font-mono text-ink">.env.local</code> (or Vercel project settings).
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

      {/* Auth Mode Toggle */}
      <div
        role="tablist"
        aria-label="Sign in method"
        className="inline-grid grid-cols-2 rounded-[12px] border border-rule bg-surface-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "password"}
          onClick={() => {
            setMode("password");
            setMagicLinkSent(false);
            setErrorMessage(null);
          }}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3.5 py-2 text-xs font-semibold transition-colors",
            mode === "password"
              ? "bg-surface text-ink shadow-xs"
              : "text-ink-secondary hover:text-ink",
          )}
        >
          <KeyRound aria-hidden="true" className="size-3.5" />
          <span>email & password</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === "magic-link"}
          onClick={() => {
            setMode("magic-link");
            setMagicLinkSent(false);
            setErrorMessage(null);
          }}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-[9px] px-3.5 py-2 text-xs font-semibold transition-colors",
            mode === "magic-link"
              ? "bg-surface text-ink shadow-xs"
              : "text-ink-secondary hover:text-ink",
          )}
        >
          <Mail aria-hidden="true" className="size-3.5" />
          <span>magic link</span>
        </button>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[12px] border border-accent/40 bg-accent-tint/50 px-4 py-3 text-xs text-ink"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {magicLinkSent ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[12px] border border-positive/40 bg-canvas px-4 py-3.5 text-xs text-ink"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-positive" />
          <div className="space-y-1">
            <p className="font-semibold">Check your inbox</p>
            <p className="text-ink-secondary">
              We sent a one-time sign-in link to <span className="font-medium text-ink">{email}</span>.
            </p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-semibold text-ink">
            Email address
          </label>
          <input
            id="login-email"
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

        {mode === "password" ? (
          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-semibold text-ink">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              disabled={!isSupabaseConfigured || pending}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none disabled:opacity-60"
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={!isSupabaseConfigured || pending}
          className={buttonClasses({
            variant: "primary",
            size: "md",
            className: "w-full justify-center rounded-[12px] disabled:opacity-60",
          })}
        >
          {pending
            ? "signing in..."
            : mode === "password"
              ? "sign in to wip"
              : "send sign-in link"}
        </button>
      </form>

      <div className="border-t border-rule pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
        <span>New to WIP?</span>
        <Link href="/signup" className="font-semibold text-accent hover:underline">
          create your wip identity →
        </Link>
      </div>
    </div>
  );
}
