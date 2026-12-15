"use client";

import Link from "next/link";
import { Check, Crown, Eye, Palette, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { buttonClasses } from "@/components/ui";

const FREE_FEATURES = [
  "Public WIP Profile & unique @handle",
  "Unlimited verified project credits",
  "Full contributor control over credit visibility",
  "Browse People, Projects, Organisations & Opportunities",
] as const;

const PRO_FEATURES = [
  {
    icon: Eye,
    title: "See Who Viewed Your Profile",
    description:
      "Know which agencies, brands, directors, and producers are checking out your profile and credits.",
  },
  {
    icon: TrendingUp,
    title: "Profile Views & Credit Reach",
    description:
      "Track total profile views, project card clicks, and which campaigns bring the most inquiries.",
  },
  {
    icon: Palette,
    title: "18 Custom Profile Themes",
    description:
      "Personalize your WIP Profile with editorial, cinema darkroom, studio, and bold Gen-Z color palettes.",
  },
  {
    icon: ShieldCheck,
    title: "Priority Credit Verification",
    description:
      "Fast-tracked organisation & project credit confirmation badges across campaigns.",
  },
  {
    icon: Sparkles,
    title: "Curated Showcase Controls",
    description:
      "Pin flagship reels, reorder department credits, and highlight key collaborators.",
  },
  {
    icon: Crown,
    title: "WIP Pro Badge",
    description:
      "Stand out across the People directory, project credit rolls, and opportunity briefs.",
  },
] as const;

export default function WipProPage() {
  const { isPro, upgradeToPro, user } = useAuthSession();

  return (
    <div className="space-y-8 py-2">
      {/* Header */}
      <section className="rounded-[20px] border border-rule bg-surface p-7 sm:p-10 space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent-tint px-3 py-1 text-xs font-semibold text-accent">
          <Crown aria-hidden="true" className="size-3.5" />
          <span>WIP Pro</span>
        </div>

        <h1 className="type-display text-ink">
          Present your craft like a studio.
        </h1>

        <p className="type-lead max-w-2xl">
          Every core credit feature on WIP stays free forever. Upgrade to{" "}
          <strong className="text-ink">WIP Pro</strong> for custom profile themes,
          curated showcase controls, and priority credit verification.
        </p>
      </section>

      {/* Plan Comparison */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        {/* Free Plan */}
        <div className="lg:col-span-5 rounded-[20px] border border-rule bg-surface p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Free Forever
              </p>
              <h2 className="mt-1 font-serif text-2xl text-ink">WIP Standard</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Everything you need to claim your work and verify your credits.
              </p>
            </div>

            <ul className="space-y-2.5 pt-2 text-sm text-ink">
              {FREE_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-positive" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href={user ? "/profile" : "/signup"}
            className={buttonClasses({
              variant: "secondary",
              size: "md",
              className: "w-full justify-center rounded-[12px]",
            })}
          >
            {user ? "Back to your profile" : "Create free profile"}
          </Link>
        </div>

        {/* Pro Plan */}
        <div className="lg:col-span-7 rounded-[20px] border border-rule-strong bg-surface p-7 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_14px_40px_rgba(38,27,19,0.06)]">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Paid Membership
                </p>
                <h2 className="mt-1 font-serif text-2xl text-ink">WIP Pro</h2>
              </div>
              {isPro ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-3 py-1 text-xs font-semibold text-accent">
                  <Crown aria-hidden="true" className="size-3.5" />
                  <span>Active on your account</span>
                </span>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {PRO_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-[14px] border border-rule bg-canvas p-4 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Icon aria-hidden="true" className="size-4 text-accent" />
                      <span>{feat.title}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-secondary">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isPro ? (
              <Link
                href="/profile"
                className={buttonClasses({
                  variant: "primary",
                  size: "md",
                  className: "rounded-[12px]",
                })}
              >
                Customize your profile theme →
              </Link>
            ) : (
              <button
                type="button"
                onClick={upgradeToPro}
                className={buttonClasses({
                  variant: "primary",
                  size: "md",
                  className: "gap-2 rounded-[12px]",
                })}
              >
                <Crown aria-hidden="true" className="size-4" />
                <span>Upgrade to WIP Pro</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
