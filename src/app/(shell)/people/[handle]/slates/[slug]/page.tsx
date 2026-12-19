import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight, CheckCircle2, Layers, Lock, MapPin } from "lucide-react";
import { AVAILABILITY_LABELS, PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import { getPublicSlateByHandleAndSlug } from "@/modules/people/slates";
import { resolveCreditStatusDisplay } from "@/modules/projects";
import { AuthActionButton, Badge, CopyLinkButton, Surface } from "@/components/ui";

export function generateStaticParams() {
  return [{ handle: "isachinsingh", slug: "featured-slate" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}): Promise<Metadata> {
  const { handle, slug } = await params;
  const dataset = await getPublicSlateByHandleAndSlug(handle, slug);
  if (!dataset) {
    return { title: "WIP Slate Not Found" };
  }
  return {
    title: `${dataset.slate.title} — ${dataset.person.displayName} | WIP Slate`,
    description:
      dataset.slate.pitchNote ||
      dataset.slate.focusLabel ||
      `Curated WIP Slate by ${dataset.person.displayName}.`,
  };
}

async function SlateDetailContent({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}) {
  const { handle, slug } = await params;
  const dataset = await getPublicSlateByHandleAndSlug(handle, slug);
  if (!dataset) {
    notFound();
  }

  const { person, slate } = dataset;

  return (
    <div className="space-y-10">
      {/* Focused Curated Slate Header */}
      <Surface className="overflow-hidden p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Image
              src={person.avatarUrl}
              alt={person.displayName}
              width={96}
              height={96}
              priority
              unoptimized
              className="size-20 sm:size-24 shrink-0 rounded-[12px] border border-rule object-cover object-top"
            />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="editorial">
                  <Layers aria-hidden="true" className="size-3" />
                  <span>WIP Slate</span>
                </Badge>
                {slate.focusLabel ? (
                  <Badge tone="outline">{slate.focusLabel}</Badge>
                ) : null}
                {slate.shareMode === "unlisted" ? (
                  <Badge tone="neutral">
                    <Lock aria-hidden="true" className="size-3" />
                    <span>Shared Directly</span>
                  </Badge>
                ) : null}
              </div>

              <div>
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="type-display text-ink focus:outline-none"
                >
                  {slate.title}
                </h1>
                <p className="mt-1.5 text-sm font-medium text-ink-secondary">
                  Curated by{" "}
                  <span className="font-semibold text-ink">{person.displayName}</span>
                  {" · "}
                  <span className="text-accent">{person.primaryDiscipline}</span>
                  {" · "}
                  <span className="inline-flex items-center gap-1">
                    <MapPin aria-hidden="true" className="size-3.5" />
                    {person.locationLabel}
                  </span>
                  {" · "}
                  <span>{AVAILABILITY_LABELS[person.availability]}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <CopyLinkButton
              path={`/people/${person.handle}/slates/${slate.slug}`}
              label="Copy slate link"
              copiedLabel="Link copied"
              variant="secondary"
            />
            <AuthActionButton
              label="Book / Inquire"
              variant="primary"
              actionTitle={`Contact ${person.displayName}`}
              actionSummary={`Reach out to ${person.displayName} regarding "${slate.title}" with an authenticated WIP account.`}
            />
            {slate.shareMode === "public" ? (
              <Link
                href={`/people/${person.handle}`}
                className="inline-flex items-center gap-1 rounded-[8px] border border-rule bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
              >
                <span>Full WIP Profile</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            ) : null}
          </div>
        </div>

        {slate.pitchNote ? (
          <div className="rounded-[14px] border border-[#E6CEC7] bg-accent-tint/50 px-5 py-4 space-y-1">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
              Note from {person.displayName}
            </p>
            <p className="text-sm leading-relaxed text-ink max-w-[70ch]">
              {slate.pitchNote}
            </p>
          </div>
        ) : null}
      </Surface>

      {/* Selected Work Items */}
      <section aria-labelledby="slate-credits-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <div>
            <h2 id="slate-credits-heading" className="type-h2 text-ink">
              Selected Credits ({slate.items.length})
            </h2>
            <p className="mt-0.5 text-sm text-ink-secondary">
              Focused selection of {person.displayName}&apos;s WIP credits prepared for this brief.
            </p>
          </div>
        </div>

        {slate.items.length === 0 ? (
          <Surface className="p-6 text-sm text-ink-secondary">
            No public credits are currently visible inside this Slate.
          </Surface>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {slate.items.map(({ id, credit, project, customNote }) => {
              const statusDisplay = resolveCreditStatusDisplay(
                {
                  status: credit.dbStatus ?? credit.acceptanceState,
                  acceptanceState: credit.acceptanceState,
                  confirmationState: credit.confirmationState,
                  isDisplayableAsConfirmed: credit.isDisplayableAsConfirmed,
                  sourceLabel: credit.sourceLabel,
                },
                {
                  isDemo: false,
                  sourceLabel: credit.sourceLabel,
                },
              );

              return (
                <article
                  key={id}
                  className="flex flex-col justify-between overflow-hidden rounded-[12px] border border-rule bg-surface shadow-[0_2px_10px_rgba(38,27,19,0.04)] transition-all hover:border-rule-strong"
                >
                  <div>
                    <Link href={`/projects/${project.slug}`} className="block bg-[#18120E]">
                      <Image
                        src={project.artworkUrl}
                        alt={`${project.title} artwork`}
                        width={1920}
                        height={1080}
                        unoptimized
                        className="block w-full h-auto border-b border-rule"
                      />
                    </Link>

                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-ink-secondary">
                          <Badge tone="outline">
                            {PROJECT_MEDIUM_LABELS[project.medium]}
                          </Badge>
                          <span className="font-mono">{project.releaseYear}</span>
                        </div>
                        <Badge tone={statusDisplay.badgeTone}>
                          {statusDisplay.showVerificationMark ? (
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                          ) : null}
                          <span>{statusDisplay.label}</span>
                        </Badge>
                      </div>

                      <div>
                        <h3 className="font-display text-2xl font-medium text-ink">
                          <Link
                            href={`/projects/${project.slug}`}
                            className="hover:text-accent"
                          >
                            {project.title}
                          </Link>
                        </h3>
                        <p className="mt-0.5 text-sm font-semibold text-accent">
                          {credit.roleTitle} · {credit.department}
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-ink-secondary">
                        {customNote || credit.contributionNote || project.logline}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-rule bg-surface-muted/40 px-5 py-3 flex items-center justify-between text-xs">
                    <span className="font-mono text-ink-secondary">
                      {project.runtimeOrFormat || "WIP Project Record"}
                    </span>
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                    >
                      <span>Project record</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PersonSlatePage({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Surface className="p-8 text-sm text-ink-secondary">
          Loading WIP Slate…
        </Surface>
      }
    >
      <SlateDetailContent params={params} />
    </Suspense>
  );
}
