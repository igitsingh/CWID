"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ParsedImdbCredit } from "@/app/api/connectors/imdb/route";
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Trash2,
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
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { EditProfileModal } from "@/components/domain/EditProfileModal";
import { ImdbConnectorModal } from "@/components/domain/ImdbConnectorModal";
import { ThemePaletteSwitcher } from "@/components/ui/ThemePaletteSwitcher";
import { cn } from "@/lib/cn";
import { AuthActionButton, GlyphStamp } from "@/components/ui";
import { resolveCreditStatusDisplay } from "@/modules/projects";

type ProfileTab = "work" | "credits" | "about";

const SHORT_CRAFT_PILLS = [
  "Offline Edit",
  "Brand Films",
  "Sound & Pacing",
  "Color Finishing",
] as const;

export function ProfileWorkspacePreview() {
  const { user, profile: liveProfile } = useAuthSession();
  const isFlagshipDemoIdentity = !user || liveProfile?.handle === "isachinsingh";
  const activeHandle = user
    ? (liveProfile?.handle ?? user.email?.split("@")[0]?.toLowerCase() ?? "member")
    : "isachinsingh";
  const storageKey = `wip_imdb_credits_${activeHandle}`;

  return (
    <ProfileWorkspaceBody
      key={`${storageKey}:${isFlagshipDemoIdentity ? "demo" : "member"}`}
      storageKey={storageKey}
      activeHandle={activeHandle}
      isFlagshipDemoIdentity={isFlagshipDemoIdentity}
      user={user}
      liveProfile={liveProfile}
    />
  );
}

interface ProfileWorkspaceBodyProps {
  readonly storageKey: string;
  readonly activeHandle: string;
  readonly isFlagshipDemoIdentity: boolean;
  readonly user: ReturnType<typeof useAuthSession>["user"];
  readonly liveProfile: ReturnType<typeof useAuthSession>["profile"];
}

function ProfileWorkspaceBody({
  storageKey,
  activeHandle,
  isFlagshipDemoIdentity,
  user,
  liveProfile,
}: ProfileWorkspaceBodyProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("work");
  const DEFAULT_IMDB_CREDITS: readonly ParsedImdbCredit[] = [
    {
      id: "imdb-nm10663511-1",
      title: "Patna Shukla",
      year: "2024",
      role: "Assistant Editor",
      imdbUrl: "https://www.imdb.com/name/nm10663511/",
    },
    {
      id: "imdb-nm10663511-2",
      title: "Trial by Fire",
      year: "2023",
      role: "Assistant Editor · 7 episodes",
      imdbUrl: "https://www.imdb.com/name/nm10663511/",
    },
    {
      id: "imdb-nm10663511-3",
      title: "Planet Zero",
      year: "2023",
      role: "Editor · Short",
      imdbUrl: "https://www.imdb.com/name/nm10663511/",
    },
    {
      id: "imdb-nm10663511-4",
      title: "Moh Maya Machine",
      year: "2022",
      role: "Editor · 1 episode",
      imdbUrl: "https://www.imdb.com/name/nm10663511/",
    },
    {
      id: "imdb-nm10663511-5",
      title: "Chamber of Reflection",
      year: "2023",
      role: "Actor (The Doctor) · Short",
      imdbUrl: "https://www.imdb.com/name/nm10663511/",
    },
  ];

  const [imdbCredits, setImdbCredits] = useState<readonly ParsedImdbCredit[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) return JSON.parse(saved) as ParsedImdbCredit[];
      } catch {
        // ignore invalid storage
      }
    }
    return isFlagshipDemoIdentity ? DEFAULT_IMDB_CREDITS : [];
  });

  function handleImportImdb(incoming: readonly ParsedImdbCredit[]) {
    setImdbCredits((prev) => {
      const existingTitles = new Set(prev.map((c) => c.title.toLowerCase()));
      const merged = [
        ...prev,
        ...incoming.filter((c) => !existingTitles.has(c.title.toLowerCase())),
      ];
      window.localStorage.setItem(storageKey, JSON.stringify(merged));
      return merged;
    });
    setActiveTab("credits");
  }

  function handleRemoveImdbCredit(id: string) {
    setImdbCredits((prev) => {
      const next = prev.filter((item) => item.id !== id);
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }

  const demoPerson = getPersonByHandle("isachinsingh");
  if (!demoPerson) return null;

  const displayName = user
    ? (liveProfile?.display_name ?? user.email?.split("@")[0] ?? "WIP Member")
    : demoPerson.displayName;
  const displayHandle = activeHandle;
  const displayHeadline = user
    ? (liveProfile?.headline?.trim() ||
        "WIP member workspace — complete your credits and reel portfolio.")
    : demoPerson.statement;
  const displayAvailability =
    user && liveProfile
      ? AVAILABILITY_LABELS[liveProfile.availability]
      : AVAILABILITY_LABELS[demoPerson.availability];
  const displaySubtitle = isFlagshipDemoIdentity
    ? `${demoPerson.primaryDiscipline.toLowerCase()} · ${demoPerson.locationLabel.toLowerCase()}`
    : (liveProfile?.headline?.trim() || "creative contributor · wip workspace").toLowerCase();

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "W";

  const credits = isFlagshipDemoIdentity ? getCreditsForPerson(demoPerson.id) : [];
  const collaborators = isFlagshipDemoIdentity ? getCollaboratorsForPerson(demoPerson.id) : [];
  const organisations = isFlagshipDemoIdentity ? getOrganisationsForPerson(demoPerson.id) : [];
  const craftPills = isFlagshipDemoIdentity ? SHORT_CRAFT_PILLS : [];

  const primaryProject = isFlagshipDemoIdentity ? getProjectById("proj-kiln-and-harbour") : undefined;
  const secondaryProject = isFlagshipDemoIdentity ? getProjectById("proj-meridian-09") : undefined;
  const thirdProject = isFlagshipDemoIdentity ? getProjectById("proj-loom-and-mineral") : undefined;

  return (
    <div className="flex flex-1 flex-col lg:h-[calc(100dvh-5.5rem)] lg:min-h-[580px]">
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12 lg:grid-rows-1">
        {/* LEFT PILLAR: Warm Espresso Anchor Card */}
        <aside className="lg:col-span-4 xl:col-span-3 flex flex-col justify-between overflow-hidden rounded-[22px] bg-[#261912] text-[#FAF7EF] shadow-[0_14px_34px_rgba(38,27,19,0.14)]">
          <div className="flex flex-1 flex-col min-h-0">
            {/* Seamless Portrait Bleed filling available height cleanly */}
            <div className="relative h-64 sm:h-72 lg:h-auto lg:flex-1 lg:min-h-[210px] w-full overflow-hidden">
              {isFlagshipDemoIdentity ? (
                <Image
                  src={demoPerson.avatarUrl}
                  alt={displayName}
                  width={560}
                  height={520}
                  priority
                  unoptimized
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#3B2213] via-[#261912] to-[#17110D] p-6">
                  <div className="flex size-24 items-center justify-center rounded-full border border-white/20 bg-white/10 font-display text-4xl font-medium text-[#FAF7EF]">
                    {initials}
                  </div>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-white/60">
                    WIP Member Identity
                  </p>
                </div>
              )}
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
                  <span>{displayAvailability.toLowerCase()}</span>
                </span>
                <span className="rounded-full bg-black/65 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                  @{displayHandle}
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
                  {displayName.toLowerCase()}
                </h1>
                <p className="font-display italic text-[1.15rem] leading-snug text-[#F0D3C6]">
                  {displaySubtitle}
                </p>
              </div>

              <p className="text-[13px] leading-snug text-white/80">
                {displayHeadline}
              </p>

              {craftPills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {craftPills.map((pill) => (
                    <span
                      key={pill}
                      className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-white/85"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Bottom Collaborators + Actions */}
          <div className="border-t border-white/10 px-5 py-4 space-y-3.5 bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {collaborators.length > 0 ? (
                  <>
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
                  </>
                ) : (
                  <span className="text-[11px] text-white/65">
                    0 project collaborators yet
                  </span>
                )}
              </div>

              {isFlagshipDemoIdentity ? (
                <Link
                  href={`/people/${displayHandle}`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75 hover:text-white"
                >
                  <span>Public page</span>
                  <ArrowUpRight aria-hidden="true" className="size-3" />
                </Link>
              ) : (
                <Link
                  href="/people"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-white/75 hover:text-white"
                >
                  <span>Directory</span>
                  <ArrowUpRight aria-hidden="true" className="size-3" />
                </Link>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <AuthActionButton
                label="Book / Inquire"
                variant="primary"
                size="sm"
                className="w-full justify-center rounded-full border-0 bg-accent text-white hover:bg-accent-hover"
                actionTitle={`Contact ${displayName}`}
                actionSummary="Direct production bookings and creative briefs open once your WIP session is authenticated."
              />
              {user && liveProfile ? (
                <EditProfileModal
                  initialDisplayName={liveProfile.display_name}
                  initialHeadline={liveProfile.headline}
                  initialStatement={displayHeadline}
                  initialAvailability={liveProfile.availability}
                />
              ) : user && !liveProfile ? (
                <Link
                  href="/onboarding"
                  className="inline-flex w-full items-center justify-center rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:border-white/35 hover:bg-white/15"
                >
                  Finish Setup
                </Link>
              ) : (
                <AuthActionButton
                  label="Edit Profile"
                  variant="secondary"
                  size="sm"
                  className="w-full justify-center rounded-full border-white/20 bg-white/10 text-white hover:border-white/35 hover:bg-white/15 hover:text-white"
                  actionTitle="Edit Your WIP Profile"
                  actionSummary="Sign in to customize your showcase stills, reel links, and private credit controls."
                />
              )}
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
                  { id: "credits", label: `credits · ${credits.length + imdbCredits.length}` },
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

            <div className="flex items-center gap-2">
              <ImdbConnectorModal onImportCredits={handleImportImdb} />
              <ThemePaletteSwitcher />
              {organisations[0] ? (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href={`/organisations/${organisations[0].slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    <span>{organisations[0].name}</span>
                    <ArrowUpRight aria-hidden="true" className="size-3 text-ink-secondary" />
                  </Link>
                </div>
              ) : null}
            </div>
          </div>

          {/* TAB 1: WORK (Full uncropped thumbnails inside single viewport) */}
          {activeTab === "work" ? (
            !isFlagshipDemoIdentity ? (
              <div className="flex-1 flex flex-col justify-between rounded-[22px] border border-rule bg-surface p-6 sm:p-8">
                <div className="max-w-xl space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-accent">
                    Your WIP Showcase · @{displayHandle}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                    Build your verifiable reel and project credits.
                  </h2>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    Projects and credits you create, claim, or accept appear here on
                    your workspace. Start by connecting external IMDb credits or
                    exploring existing WIP productions.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("credits")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#3B2213] px-4 py-2 text-xs font-semibold text-[#FDFBF6] hover:bg-accent transition-colors"
                    >
                      View Credits Ledger ({credits.length + imdbCredits.length})
                    </button>
                    <Link
                      href="/projects"
                      className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink transition-colors"
                    >
                      <span>Explore WIP Projects</span>
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </div>
                <p className="border-t border-rule pt-4 text-xs text-ink-secondary">
                  Signed in as {displayName}. No sample data from other creator accounts is shown on your profile.
                </p>
              </div>
            ) : (
            <div className="flex-1 flex flex-col justify-between gap-3.5 min-h-0">
              {/* Top Row: Two Uncropped 16:9 Cinema Posters */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-stretch">
                {primaryProject ? (
                  <Link
                    href={`/projects/${primaryProject.slug}`}
                    className="group sm:col-span-6 flex flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_6px_20px_rgba(38,27,19,0.08)] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="relative w-full overflow-hidden bg-black">
                      <Image
                        src={primaryProject.artworkUrl}
                        alt={primaryProject.title}
                        width={1920}
                        height={1080}
                        priority
                        unoptimized
                        className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                          {PROJECT_MEDIUM_LABELS[primaryProject.medium]} · {primaryProject.releaseYear}
                        </p>
                        <h2 className="truncate font-display text-xl font-medium text-white group-hover:text-[#F0D3C6]">
                          {primaryProject.title}
                        </h2>
                      </div>
                      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-accent group-hover:text-white">
                        <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      </span>
                    </div>
                  </Link>
                ) : null}

                {secondaryProject ? (
                  <Link
                    href={`/projects/${secondaryProject.slug}`}
                    className="group sm:col-span-6 flex flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_6px_20px_rgba(38,27,19,0.08)] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="relative w-full overflow-hidden bg-black">
                      <Image
                        src={secondaryProject.artworkUrl}
                        alt={secondaryProject.title}
                        width={1920}
                        height={1012}
                        priority
                        unoptimized
                        className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                          {PROJECT_MEDIUM_LABELS[secondaryProject.medium]} · {secondaryProject.releaseYear}
                        </p>
                        <h2 className="truncate font-display text-xl font-medium text-white group-hover:text-[#F0D3C6]">
                          {secondaryProject.title}
                        </h2>
                      </div>
                      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-accent group-hover:text-white">
                        <ArrowUpRight aria-hidden="true" className="size-3.5" />
                      </span>
                    </div>
                  </Link>
                ) : null}
              </div>

              {/* Bottom Row: Uncropped 3rd Project Card + Numbered Filmography + Terracotta Studio Card */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 items-stretch">
                {thirdProject ? (
                  <Link
                    href={`/projects/${thirdProject.slug}`}
                    className="group sm:col-span-4 flex flex-col justify-between overflow-hidden rounded-[20px] border border-rule bg-[#1E140E] text-white shadow-[0_6px_20px_rgba(38,27,19,0.08)]"
                  >
                    <div className="w-full overflow-hidden bg-black">
                      <Image
                        src={thirdProject.artworkUrl}
                        alt={thirdProject.title}
                        width={1920}
                        height={1080}
                        unoptimized
                        className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-white/65">
                          {PROJECT_MEDIUM_LABELS[thirdProject.medium]} · {thirdProject.releaseYear}
                        </p>
                        <h3 className="truncate font-display text-base font-medium text-white">
                          {thirdProject.title}
                        </h3>
                      </div>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 shrink-0 text-white/80 group-hover:text-white"
                      />
                    </div>
                  </Link>
                ) : null}

                {/* Sleek Numbered Credits Card */}
                <div className="sm:col-span-5 flex flex-col justify-between rounded-[22px] border border-rule bg-surface p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-secondary">
                      <GlyphStamp glyph="w" className="h-2.5 text-accent" />
                      <span>Credits · 0{credits.length}</span>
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
                    {credits.slice(0, 3).map((credit, idx) => {
                      const project = getProjectById(credit.projectId);
                      if (!project) return null;
                      const statusDisplay = resolveCreditStatusDisplay(credit, {
                        isDemo: isFlagshipDemoIdentity,
                      });
                      return (
                        <Link
                          key={credit.id}
                          href={`/projects/${project.slug}`}
                          className="group flex items-center justify-between py-2 text-xs"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-[10px] text-ink-secondary">
                              0{idx + 1}
                            </span>
                            <span className="truncate font-semibold text-ink group-hover:text-accent">
                              {project.title}
                            </span>
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-secondary">
                            <span>{credit.roleTitle}</span>
                            {statusDisplay.showVerificationMark ? (
                              <CheckCircle2
                                aria-hidden="true"
                                className="size-3 text-positive"
                              />
                            ) : (
                              <span className="rounded-full bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                                {statusDisplay.shortLabel}
                              </span>
                            )}
                          </span>
                        </Link>
                      );
                    })}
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
            )
          ) : null}

          {/* TAB 2: CREDITS LEDGER */}
          {activeTab === "credits" ? (
            <div className="flex-1 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-2.5">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Filmography &amp; WIP Credits
                  </h2>
                  <span className="font-mono text-[11px] text-ink-secondary">
                    Self-attested &amp; accepted credits · Contributor-owned
                  </span>
                </div>

                {credits.length === 0 && imdbCredits.length === 0 ? (
                  <p className="py-8 text-sm text-ink-secondary">
                    No credits recorded on @{displayHandle} yet. Use “Connect IMDb” above or accept a project credit invitation to populate your ledger.
                  </p>
                ) : null}

                <div className="divide-y divide-rule">
                  {credits.map((credit, idx) => {
                    const project = getProjectById(credit.projectId);
                    if (!project) return null;
                    const statusDisplay = resolveCreditStatusDisplay(credit, {
                      isDemo: isFlagshipDemoIdentity,
                    });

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
                            width={1920}
                            height={1080}
                            unoptimized
                            className="block w-24 h-auto rounded-[6px] border border-rule"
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
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                              statusDisplay.showVerificationMark
                                ? "bg-positive-tint text-positive"
                                : statusDisplay.normalizedState === "self_attested"
                                  ? "bg-accent-tint text-accent"
                                  : "bg-surface-subtle text-ink",
                            )}
                          >
                            {statusDisplay.showVerificationMark ? (
                              <CheckCircle2 aria-hidden="true" className="size-3" />
                            ) : null}
                            <span>{statusDisplay.label}</span>
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                  {imdbCredits.map((item, idx) => (
                    <div
                      key={item.id}
                      className="group grid gap-3 py-3.5 sm:grid-cols-12 sm:items-center transition-colors hover:bg-surface-muted/40 px-2 rounded-[10px]"
                    >
                      <div className="sm:col-span-2 flex items-center gap-2 font-mono text-xs text-ink-secondary">
                        <span>{String(credits.length + idx + 1).padStart(2, "0")}</span>
                        <span>·</span>
                        <span>{item.year}</span>
                      </div>
                      <a
                        href={item.imdbUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="sm:col-span-4"
                      >
                        <p className="font-display text-lg font-medium text-ink group-hover:text-accent">
                          {item.title}
                        </p>
                        <p className="text-xs font-semibold text-accent">
                          {item.role}
                        </p>
                      </a>
                      <p className="sm:col-span-4 text-xs leading-relaxed text-ink-secondary">
                        Imported from IMDb profile
                      </p>
                      <div className="sm:col-span-2 flex items-center gap-2 sm:justify-end">
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-medium text-accent">
                          <span>
                            {
                              resolveCreditStatusDisplay({
                                status: "claimed",
                                sourceLabel: "IMDb",
                              }).label
                            }
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveImdbCredit(item.id)}
                          aria-label={`Remove ${item.title} from IMDb credits`}
                          title="Remove IMDb credit"
                          className="rounded-full p-1 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-accent"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <p className="border-t border-rule pt-3 text-xs text-ink-secondary">
                Credits and descriptions are controlled solely by {displayName}. Accepted and self-attested credits record valid experience; independently confirmed status reflects external collaborator or studio sign-off.
              </p>
            </div>
          ) : null}

          {/* TAB 3: CREW & GEAR */}
          {activeTab === "about" ? (
            !isFlagshipDemoIdentity ? (
              <div className="flex-1 rounded-[20px] border border-rule bg-surface p-6 space-y-3">
                <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                  Experience, Toolkit &amp; Crew
                </h2>
                <p className="text-sm text-ink-secondary">
                  Add your primary discipline, toolkit, and credited collaborators as you join WIP productions.
                </p>
              </div>
            ) : (
            <div className="flex-1 grid grid-cols-1 gap-3.5 md:grid-cols-12">
              <div className="md:col-span-7 flex flex-col justify-between rounded-[20px] border border-rule bg-surface p-5 space-y-4">
                <div className="space-y-3">
                  <h2 className="font-display text-xl font-medium text-ink border-b border-rule pb-2">
                    Experience &amp; Camera Systems
                  </h2>
                  <div className="divide-y divide-rule">
                    {demoPerson.experience.map((exp) => (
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
                    {demoPerson.skills.map((skill) => (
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
            )
          ) : null}
        </section>
      </div>
    </div>
  );
}
