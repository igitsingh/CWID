"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
} from "lucide-react";
import {
  AVAILABILITY_LABELS,
  PROJECT_MEDIUM_LABELS,
  getCollaboratorsForPerson,
  getCreditsForPerson,
  getOrganisationsForPerson,
  getPersonByHandle,
  getProjectById,
} from "@/data/demo";
import { cn } from "@/lib/cn";
import { AuthActionButton, GlyphStamp } from "@/components/ui";

type ProfileTab = "work" | "credits" | "about";

const SHORT_CRAFT_PILLS = [
  "16mm Film",
  "Alexa Mini LF",
  "Natural Light",
  "Anamorphic",
] as const;

export function ProfileWorkspacePreview() {
  const [activeTab, setActiveTab] = useState<ProfileTab>("work");

  const person = getPersonByHandle("tomasz-kowalski");
  if (!person) return null;

  const credits = getCreditsForPerson(person.id);
  const collaborators = getCollaboratorsForPerson(person.id);
  const organisations = getOrganisationsForPerson(person.id);

  const kilnProject = getProjectById("proj-kiln-and-harbour");
  const meridianProject = getProjectById("proj-meridian-09");
  const afterlightProject = getProjectById("proj-afterlight");

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-5.5rem)] lg:min-h-[580px]">
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12 lg:grid-rows-1">
        {/* LEFT PILLAR: Warm Espresso Anchor Card */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col justify-between overflow-hidden rounded-[22px] bg-[#261912] text-[#FAF7EF] shadow-[0_14px_34px_rgba(38,27,19,0.14)]">
          <div className="flex flex-1 flex-col min-h-0">
            {/* Seamless Portrait Bleed filling available height cleanly */}
            <div className="relative h-64 sm:h-72 lg:h-auto lg:flex-1 lg:min-h-[210px] w-full overflow-hidden">
              <Image
                src={person.avatarUrl}
                alt={person.displayName}
                width={560}
                height={520}
                priority
                unoptimized
                className="h-full w-full object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#261912] via-[#261912]/15 to-transparent"
              />

              <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-emerald-400"
                  />
                  <span>{AVAILABILITY_LABELS[person.availability].toLowerCase()}</span>
                </span>
                <span className="rounded-full bg-black/65 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                  @{person.handle}
                </span>
              </div>
            </div>

            {/* Identity Copy */}
            <div className="shrink-0 px-6 pt-1 pb-4 space-y-2.5">
              <div>
                <h1
                  id="main-heading"
                  tabIndex={-1}
                  className="text-[1.85rem] leading-[1.08] font-semibold tracking-tight text-[#FAF7EF] focus:outline-none"
                >
                  {person.displayName.toLowerCase()}
                </h1>
                <p className="font-display italic text-[1.15rem] leading-snug text-[#F0D3C6]">
                  director of photography · {person.locationLabel.toLowerCase()}
                </p>
              </div>

              <p className="text-[13px] leading-snug text-white/80">
                16mm, large-format digital, and natural-light architecture for
                docs, brand films &amp; series.
              </p>

              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {SHORT_CRAFT_PILLS.map((pill) => (
                  <span
                    key={pill}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-white/85"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Collaborators + Actions */}
          <div className="border-t border-white/10 px-5 py-4 space-y-3.5 bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {collaborators.slice(0, 4).map((collab) => (
                    <Link
                      key={collab.id}
                      href={`/people/${collab.handle}`}
                      title={`${collab.displayName} · ${collab.primaryDiscipline}`}
                      className="block rounded-full ring-2 ring-[#171717] transition-transform hover:z-10 hover:scale-110"
                    >
                      <Image
                        src={collab.avatarUrl}
                        alt={collab.displayName}
                        width={26}
                        height={26}
                        unoptimized
                        className="size-6.5 rounded-full object-cover"
                      />
                    </Link>
                  ))}
                </div>
                <span className="text-[11px] text-white/65">
                  Credited with {collaborators.length}
                </span>
              </div>

              <Link
                href={`/people/${person.handle}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75 hover:text-white"
              >
                <span>Public page</span>
                <ArrowUpRight aria-hidden="true" className="size-3" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <AuthActionButton
                label="Book / Inquire"
                variant="primary"
                size="sm"
                className="w-full justify-center rounded-full border-0 bg-accent text-white hover:bg-accent-hover"
                actionTitle={`Contact ${person.displayName}`}
                actionSummary="Direct production bookings and creative briefs open once your WIP session is authenticated."
              />
              <AuthActionButton
                label="Edit Profile"
                variant="secondary"
                size="sm"
                className="w-full justify-center rounded-full border-white/20 bg-white/10 text-white hover:border-white/35 hover:bg-white/15 hover:text-white"
                actionTitle="Edit Your WIP Profile"
                actionSummary="Sign in to customize your showcase stills, reel links, and private credit controls."
              />
            </div>
          </div>
        </aside>

        {/* RIGHT STAGE: Full-Bleed Visual Bento + In-Place Switcher */}
        <section
          aria-label="Work and credits bento"
          className="lg:col-span-8 xl:col-span-9 flex flex-col gap-3.5 min-h-0"
        >
          {/* Floating Segmented Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Profile sections"
              className="inline-flex items-center gap-1 rounded-full bg-surface-subtle p-1"
            >
              {(
                [
                  { id: "work", label: "work" },
                  { id: "credits", label: `credits · ${credits.length}` },
                  { id: "about", label: "crew & gear" },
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
                      "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                      selected
                        ? "bg-[#3B2213] text-[#FDFBF6] shadow-sm"
                        : "text-ink-secondary hover:text-ink",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/organisations/north-pier-unit"
                className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
              >
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                <span>North Pier Unit</span>
                <ArrowUpRight aria-hidden="true" className="size-3 text-ink-secondary" />
              </Link>
            </div>
          </div>

          {/* TAB 1: WORK (Full-bleed visual tiles, fills 100% viewport height) */}
          {activeTab === "work" ? (
            <div className="flex-1 grid grid-cols-1 gap-4 lg:grid-rows-[minmax(0,1.45fr)_minmax(0,1fr)] min-h-0">
              {/* Top Row: Two Full-Bleed Cinema Posters */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 min-h-0">
                {kilnProject ? (
                  <Link
                    href={`/projects/${kilnProject.slug}`}
                    className="group relative sm:col-span-7 h-64 sm:h-72 lg:h-full overflow-hidden rounded-[22px] bg-ink"
                  >
                    <Image
                      src={kilnProject.artworkUrl}
                      alt={kilnProject.title}
                      width={760}
                      height={500}
                      priority
                      unoptimized
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10"
                    />
                    <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                      <span className="rounded-full bg-black/55 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-md">
                        {PROJECT_MEDIUM_LABELS[kilnProject.medium]} · {kilnProject.releaseYear}
                      </span>
                      <span className="inline-flex size-8 items-center justify-center rounded-full bg-white text-ink transition-transform group-hover:scale-105 group-hover:bg-accent group-hover:text-white">
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                      </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-4 space-y-1">
                      <h2 className="font-display text-2xl font-medium text-white">
                        {kilnProject.title}
                      </h2>
                      <p className="text-xs text-white/80">
                        16mm &amp; mixed-daylight capture inside coastal kilns.
                      </p>
                    </div>
                  </Link>
                ) : null}

                {meridianProject ? (
                  <Link
                    href={`/projects/${meridianProject.slug}`}
                    className="group relative sm:col-span-5 h-64 sm:h-72 lg:h-full overflow-hidden rounded-[22px] bg-ink"
                  >
                    <Image
                      src={meridianProject.artworkUrl}
                      alt={meridianProject.title}
                      width={640}
                      height={500}
                      priority
                      unoptimized
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10"
                    />
                    <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                      <span className="rounded-full bg-black/55 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-md">
                        {PROJECT_MEDIUM_LABELS[meridianProject.medium]} · {meridianProject.releaseYear}
                      </span>
                      <span className="inline-flex size-8 items-center justify-center rounded-full bg-white text-ink transition-transform group-hover:scale-105 group-hover:bg-accent group-hover:text-white">
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                      </span>
                    </div>
                    <div className="absolute inset-x-4 bottom-4 space-y-1">
                      <h2 className="font-display text-2xl font-medium text-white">
                        {meridianProject.title}
                      </h2>
                      <p className="text-xs text-white/80">
                        Dusk T1.5 prime lens study in alpine workshops.
                      </p>
                    </div>
                  </Link>
                ) : null}
              </div>

              {/* Bottom Row: 3rd Cinema Tile + Numbered Filmography + Terracotta Studio Card */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 min-h-0">
                {afterlightProject ? (
                  <Link
                    href={`/projects/${afterlightProject.slug}`}
                    className="group relative sm:col-span-4 h-48 lg:h-full overflow-hidden rounded-[22px] bg-ink"
                  >
                    <Image
                      src={afterlightProject.artworkUrl}
                      alt={afterlightProject.title}
                      width={480}
                      height={320}
                      unoptimized
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                    />
                    <div className="absolute inset-x-3.5 top-3 flex items-center justify-between">
                      <span className="rounded-full bg-black/55 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-md">
                        Series · 2025
                      </span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 text-white/90 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                    <div className="absolute inset-x-3.5 bottom-3">
                      <h3 className="font-display text-lg font-medium text-white">
                        Afterlight (S1)
                      </h3>
                      <p className="text-[11px] text-white/75">
                        Night-shift sodium &amp; tungsten look.
                      </p>
                    </div>
                  </Link>
                ) : null}

                {/* Sleek Numbered Credits Card */}
                <div className="sm:col-span-5 flex flex-col justify-between rounded-[22px] border border-rule bg-surface p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                      <GlyphStamp glyph="w" className="h-2.5 text-accent" />
                      <span>Credits · 03</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("credits")}
                      className="text-xs font-semibold text-accent hover:underline"
                    >
                      Expand ↗
                    </button>
                  </div>

                  <div className="divide-y divide-rule">
                    {[
                      { num: "01", title: "Kiln & Harbour", role: "DP", slug: "kiln-and-harbour" },
                      { num: "02", title: "Meridian 09", role: "DP", slug: "meridian-09" },
                      { num: "03", title: "Afterlight (S1)", role: "DP (Ep 1–4)", slug: "afterlight" },
                    ].map((row) => (
                      <Link
                        key={row.num}
                        href={`/projects/${row.slug}`}
                        className="group flex items-center justify-between py-2 text-xs"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] text-ink-secondary">
                            {row.num}
                          </span>
                          <span className="truncate font-semibold text-ink group-hover:text-accent">
                            {row.title}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-secondary">
                          <span>{row.role}</span>
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-3 text-positive"
                          />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Tactile Terracotta Accent Tile with Oversized Flegrei P-Arch Watermark */}
                <div className="relative overflow-hidden sm:col-span-3 flex flex-col justify-between rounded-[22px] bg-accent-tint border border-[#E6CEC7] p-5">
                  <svg
                    viewBox="0 0 79 101"
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-4 -bottom-4 h-28 w-auto fill-[#EDD0C6]/75"
                  >
                    <path d="M0 0 H42 C66 0 79 14 79 36 C79 56 64 70 34 71 V101 H0 Z" />
                  </svg>

                  <div className="relative flex items-center justify-between">
                    <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent text-white">
                      <Camera aria-hidden="true" className="size-3.5" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("about")}
                      className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent hover:underline"
                    >
                      Gear →
                    </button>
                  </div>

                  <div className="relative space-y-1">
                    <p className="font-display text-lg font-medium leading-tight text-ink">
                      Stills &amp; Lookbook
                    </p>
                    <p className="text-[11px] leading-snug text-ink-secondary">
                      35mm / 16mm optical tests &amp; frame grabs.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* TAB 2: CREDITS LEDGER */}
          {activeTab === "credits" ? (
            <div className="flex-1 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-rule pb-2.5">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Filmography &amp; WIP Credits
                  </h2>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    Contributor-owned
                  </span>
                </div>

                <div className="divide-y divide-rule">
                  {credits.map((credit, idx) => {
                    const project = getProjectById(credit.projectId);
                    if (!project) return null;

                    return (
                      <Link
                        key={credit.id}
                        href={`/projects/${project.slug}`}
                        className="group grid grid-cols-1 gap-3 py-3 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="sm:col-span-2 flex items-center gap-2.5">
                          <span className="font-mono text-xs text-ink-secondary">
                            0{idx + 1}
                          </span>
                          <Image
                            src={project.artworkUrl}
                            alt={project.title}
                            width={140}
                            height={90}
                            unoptimized
                            className="aspect-[16/10] w-20 rounded-[8px] border border-rule object-cover"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
                            {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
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
                Credits and descriptions are controlled solely by {person.displayName}.
              </p>
            </div>
          ) : null}

          {/* TAB 3: CREW & GEAR */}
          {activeTab === "about" ? (
            <div className="flex-1 grid grid-cols-1 gap-3.5 md:grid-cols-12">
              <div className="md:col-span-7 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5 space-y-4">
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
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                    Toolkit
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

              <div className="md:col-span-5 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5 space-y-4">
                <div className="space-y-2.5">
                  <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                    Crew &amp; Collaborators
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
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                      Studios
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {organisations.map((org) => (
                        <Link
                          key={org.id}
                          href={`/organisations/${org.slug}`}
                          className="rounded-full border border-rule bg-canvas px-2.5 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                        >
                          {org.name}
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
