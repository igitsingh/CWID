"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Sparkles,
} from "lucide-react";
import {
  AVAILABILITY_LABELS,
  PROJECT_MEDIUM_LABELS,
  getCollaboratorsForPerson,
  getCreditsForPerson,
  getOrganisationsForPerson,
  getPersonByHandle,
  getPortfolioForPerson,
  getProjectById,
} from "@/data/demo";
import { cn } from "@/lib/cn";
import { AuthActionButton } from "@/components/ui";

type ProfileTab = "work" | "credits" | "about";

export function ProfileWorkspacePreview() {
  const [activeTab, setActiveTab] = useState<ProfileTab>("work");

  const person = getPersonByHandle("tomasz-kowalski");
  if (!person) return null;

  const credits = getCreditsForPerson(person.id);
  const portfolioEntries = getPortfolioForPerson(person.id);
  const collaborators = getCollaboratorsForPerson(person.id);
  const organisations = getOrganisationsForPerson(person.id);

  return (
    <div className="lg:-mt-5 space-y-4">
      {/* Main Single-Viewport Bento Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT COLUMN: Identity Anchor Card */}
        <aside className="lg:col-span-4 flex flex-col justify-between overflow-hidden rounded-[14px] border border-rule bg-surface p-5 shadow-[0_2px_12px_rgba(23,23,23,0.04)]">
          <div className="space-y-4">
            {/* Portrait with subtle editorial status pill */}
            <div className="relative overflow-hidden rounded-[10px] border border-rule bg-surface-muted">
              <Image
                src={person.avatarUrl}
                alt={person.displayName}
                width={420}
                height={340}
                priority
                unoptimized
                className="aspect-[16/11] sm:aspect-[16/10] lg:aspect-[5/4] w-full object-cover object-top"
              />
              <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-emerald-400"
                  />
                  <span>{AVAILABILITY_LABELS[person.availability]}</span>
                </span>
                <span className="rounded-full bg-surface/90 px-2.5 py-1 font-mono text-[10px] font-medium text-ink backdrop-blur-md">
                  @{person.handle}
                </span>
              </div>
            </div>

            {/* Identity & Pitch */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="font-display text-3xl font-medium tracking-tight text-ink focus:outline-none"
                >
                  {person.displayName}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-accent">
                  {person.primaryDiscipline}
                </span>
                <span aria-hidden="true" className="text-rule-strong">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-ink-secondary">
                  <MapPin aria-hidden="true" className="size-3" />
                  <span>{person.locationLabel}</span>
                </span>
              </div>

              <p className="pt-1 text-xs leading-relaxed text-ink-secondary line-clamp-3">
                {person.headline}. {person.statement}
              </p>
            </div>

            {/* Compact Craft Tags */}
            <div className="flex flex-wrap gap-1.5">
              {person.skills.slice(0, 4).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-rule bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Collaborator Micro-Stack + Primary Actions */}
          <div className="mt-5 space-y-3 border-t border-rule pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {collaborators.slice(0, 4).map((collab) => (
                    <Link
                      key={collab.id}
                      href={`/people/${collab.handle}`}
                      title={`${collab.displayName} · ${collab.primaryDiscipline}`}
                      className="block rounded-full ring-2 ring-surface transition-transform hover:z-10 hover:scale-105"
                    >
                      <Image
                        src={collab.avatarUrl}
                        alt={collab.displayName}
                        width={28}
                        height={28}
                        unoptimized
                        className="size-7 rounded-full object-cover"
                      />
                    </Link>
                  ))}
                </div>
                <span className="text-[11px] font-medium text-ink-secondary">
                  {collaborators.length} collaborators
                </span>
              </div>

              <Link
                href={`/people/${person.handle}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-secondary hover:text-accent"
              >
                <span>Public link</span>
                <ArrowUpRight aria-hidden="true" className="size-3" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <AuthActionButton
                label="Book / Inquire"
                variant="primary"
                size="sm"
                className="w-full justify-center"
                actionTitle={`Contact ${person.displayName}`}
                actionSummary="Direct production bookings and creative briefs open once your WIP session is authenticated."
              />
              <AuthActionButton
                label="Edit Profile"
                variant="secondary"
                size="sm"
                className="w-full justify-center"
                actionTitle="Edit Your WIP Profile"
                actionSummary="Sign in to customize your showcase stills, reel links, and private credit settings."
              />
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Interactive Bento Stage (Zero-Scroll Overview + Tab Switcher) */}
        <section
          aria-label="Work and credits showcase"
          className="lg:col-span-8 flex flex-col justify-between gap-4"
        >
          {/* Compact Top Bar: Segmented Pill Tabs + Studio Tag */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-rule bg-surface px-4 py-2.5 shadow-[0_2px_12px_rgba(23,23,23,0.03)]">
            <div
              role="tablist"
              aria-label="Profile sections"
              className="inline-flex items-center gap-1 rounded-full bg-surface-muted p-1"
            >
              {(
                [
                  { id: "work", label: "Showcase" },
                  { id: "credits", label: `Credits (${credits.length})` },
                  { id: "about", label: "Gear & Network" },
                ] as const
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-xs font-medium transition-all",
                      selected
                        ? "bg-surface text-ink shadow-[0_1px_3px_rgba(23,23,23,0.08)]"
                        : "text-ink-secondary hover:text-ink",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-ink-secondary">
              <Sparkles aria-hidden="true" className="size-3.5 text-accent" />
              <span>
                Roster:{" "}
                <Link
                  href="/organisations/north-pier-unit"
                  className="font-medium text-ink hover:text-accent hover:underline"
                >
                  North Pier Unit
                </Link>
              </span>
            </div>
          </div>

          {/* TAB 1: SHOWCASE (Fits completely in viewport!) */}
          {activeTab === "work" ? (
            <div className="flex-1 grid grid-cols-1 gap-4 lg:grid-rows-[minmax(0,1fr)_auto]">
              {/* Top: 2 Full-Bleed Visual Case Studies Side-by-Side */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {portfolioEntries.slice(0, 2).map((entry) => {
                  const project = getProjectById(entry.projectId);
                  if (!project) return null;

                  return (
                    <Link
                      key={entry.id}
                      href={`/projects/${project.slug}`}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-[14px] border border-rule bg-surface shadow-[0_2px_12px_rgba(23,23,23,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-rule-strong hover:shadow-[0_10px_24px_rgba(23,23,23,0.08)]"
                    >
                      <div className="relative overflow-hidden bg-surface-muted">
                        <Image
                          src={project.artworkUrl}
                          alt={`${project.title} still`}
                          width={720}
                          height={420}
                          priority
                          unoptimized
                          className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                          <span className="rounded-full bg-ink/75 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-md">
                            {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                            {project.releaseYear}
                          </span>
                          <span className="inline-flex size-7 items-center justify-center rounded-full bg-surface/90 text-ink opacity-90 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent">
                            <ArrowUpRight aria-hidden="true" className="size-3.5" />
                          </span>
                        </div>
                      </div>

                      <div className="p-4 space-y-1">
                        <h2 className="font-display text-xl font-medium text-ink group-hover:text-accent">
                          {project.title}
                        </h2>
                        <p className="text-xs leading-relaxed text-ink-secondary line-clamp-2">
                          {entry.curatorCommentary}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Bottom Bento Row: Credits Snapshot + Quick Dossier */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                {/* Credits Strip */}
                <div className="md:col-span-7 rounded-[14px] border border-rule bg-surface p-4 shadow-[0_2px_12px_rgba(23,23,23,0.03)]">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                      Verified Credits ({credits.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("credits")}
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      All credits →
                    </button>
                  </div>

                  <div className="divide-y divide-rule">
                    {credits.slice(0, 3).map((credit) => {
                      const project = getProjectById(credit.projectId);
                      if (!project) return null;
                      return (
                        <Link
                          key={credit.id}
                          href={`/projects/${project.slug}`}
                          className="group flex items-center justify-between gap-3 py-2 text-xs transition-colors hover:text-accent"
                        >
                          <div className="min-w-0 flex items-center gap-2.5">
                            <span className="font-mono text-[11px] text-ink-secondary">
                              {project.releaseYear}
                            </span>
                            <span className="truncate font-semibold text-ink group-hover:text-accent">
                              {project.title}
                            </span>
                            <span className="hidden sm:inline truncate text-ink-secondary">
                              · {credit.roleTitle}
                            </span>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-positive">
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                            <span>Confirmed</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Experience & Link Snapshot */}
                <div className="md:col-span-5 flex flex-col justify-between rounded-[14px] border border-rule bg-surface p-4 shadow-[0_2px_12px_rgba(23,23,23,0.03)]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                        Practice &amp; Stills
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("about")}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Full dossier →
                      </button>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {person.experience.slice(0, 2).map((exp) => (
                        <div
                          key={exp.id}
                          className="flex items-baseline justify-between gap-2"
                        >
                          <span className="truncate font-medium text-ink">
                            {exp.organisationName}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-ink-secondary">
                            {exp.periodLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {person.portfolioLinks[0] ? (
                    <div className="mt-3 flex items-center justify-between border-t border-rule pt-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                        <Camera aria-hidden="true" className="size-3.5 text-accent" />
                        <span className="truncate">{person.portfolioLinks[0].label}</span>
                      </span>
                      <ExternalLink
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-ink-secondary"
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {/* TAB 2: CREDITS LEDGER */}
          {activeTab === "credits" ? (
            <div className="flex-1 rounded-[14px] border border-rule bg-surface p-5 shadow-[0_2px_12px_rgba(23,23,23,0.04)] flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-rule pb-2.5">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Filmography &amp; WIP Credits
                  </h2>
                  <span className="font-mono text-xs text-ink-secondary">
                    Contributor-controlled records
                  </span>
                </div>

                <div className="divide-y divide-rule">
                  {credits.map((credit) => {
                    const project = getProjectById(credit.projectId);
                    if (!project) return null;

                    return (
                      <Link
                        key={credit.id}
                        href={`/projects/${project.slug}`}
                        className="group grid grid-cols-1 gap-3 py-3.5 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="sm:col-span-2">
                          <Image
                            src={project.artworkUrl}
                            alt={project.title}
                            width={180}
                            height={110}
                            unoptimized
                            className="aspect-[16/10] w-full rounded-[6px] border border-rule object-cover"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                            {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                            {project.releaseYear}
                          </p>
                          <p className="font-display text-lg font-medium text-ink group-hover:text-accent">
                            {project.title}
                          </p>
                          <p className="text-xs font-semibold text-accent">
                            {credit.roleTitle}
                          </p>
                        </div>
                        <p className="sm:col-span-4 text-xs leading-relaxed text-ink-secondary">
                          {credit.contributionNote}
                        </p>
                        <div className="sm:col-span-2 flex sm:justify-end">
                          <span className="inline-flex items-center gap-1 rounded-full bg-positive-tint px-2.5 py-0.5 text-[11px] font-medium text-positive">
                            <CheckCircle2 aria-hidden="true" className="size-3" />
                            <span>Confirmed</span>
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <p className="border-t border-rule pt-3 text-xs text-ink-secondary">
                All credits above are locked under Tomasz Kowalski&apos;s contributor control.
              </p>
            </div>
          ) : null}

          {/* TAB 3: GEAR, EXPERIENCE & NETWORK */}
          {activeTab === "about" ? (
            <div className="flex-1 grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-7 flex flex-col justify-between rounded-[14px] border border-rule bg-surface p-5 shadow-[0_2px_12px_rgba(23,23,23,0.04)] space-y-4">
                <div className="space-y-3">
                  <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                    Experience &amp; Camera Systems
                  </h2>
                  <div className="divide-y divide-rule">
                    {person.experience.map((exp) => (
                      <div key={exp.id} className="py-2.5 space-y-0.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {exp.roleTitle}
                          </p>
                          <span className="font-mono text-[11px] text-ink-secondary">
                            {exp.periodLabel}
                          </span>
                        </div>
                        {exp.organisationSlug ? (
                          <Link
                            href={`/organisations/${exp.organisationSlug}`}
                            className="text-xs font-medium text-accent hover:underline"
                          >
                            {exp.organisationName}
                          </Link>
                        ) : null}
                        <p className="text-xs text-ink-secondary">{exp.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-rule pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Camera &amp; Lighting Toolkit
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {person.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-rule bg-canvas px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="md:col-span-5 flex flex-col justify-between rounded-[14px] border border-rule bg-surface p-5 shadow-[0_2px_12px_rgba(23,23,23,0.04)] space-y-4">
                <div className="space-y-2.5">
                  <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                    Frequent Collaborators
                  </h2>
                  <ul className="divide-y divide-rule">
                    {collaborators.slice(0, 4).map((collab) => (
                      <li key={collab.id} className="py-2">
                        <Link
                          href={`/people/${collab.handle}`}
                          className="group flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Image
                              src={collab.avatarUrl}
                              alt={collab.displayName}
                              width={36}
                              height={36}
                              unoptimized
                              className="size-9 shrink-0 rounded-full border border-rule object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-ink group-hover:text-accent">
                                {collab.displayName}
                              </p>
                              <p className="truncate text-[11px] text-ink-secondary">
                                {collab.primaryDiscipline}
                              </p>
                            </div>
                          </div>
                          <ArrowUpRight className="size-3.5 shrink-0 text-ink-secondary group-hover:text-accent" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {organisations.length > 0 ? (
                  <div className="border-t border-rule pt-3 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Affiliated Studios
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {organisations.map((org) => (
                        <Link
                          key={org.id}
                          href={`/organisations/${org.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                        >
                          <span>{org.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
