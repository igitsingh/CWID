"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Clapperboard, Copy, Film, Layers, Sliders } from "lucide-react";
import type { SignedInHomeDataset } from "@/modules/home/types";

interface HeroFrameItem {
  readonly id: string;
  readonly title: string;
  readonly artworkUrl: string;
}

const FALLBACK_FRAMES: readonly HeroFrameItem[] = [
  {
    id: "fallback-1",
    title: "An Alien's Guide to New India",
    artworkUrl: "/media/projects/aliens-guide-new-india.png",
  },
  {
    id: "fallback-2",
    title: "Monsoon Soundings",
    artworkUrl: "/media/projects/monsoon-soundings.jpg",
  },
  {
    id: "fallback-3",
    title: "Afterlight",
    artworkUrl: "/media/projects/afterlight.jpg",
  },
  {
    id: "fallback-4",
    title: "Signal & Salt",
    artworkUrl: "/media/projects/signal-and-salt.jpg",
  },
  {
    id: "fallback-5",
    title: "The Quiet Economy",
    artworkUrl: "/media/projects/the-quiet-economy.jpg",
  },
  {
    id: "fallback-6",
    title: "Meridian 09",
    artworkUrl: "/media/projects/meridian-09.jpg",
  },
];

function collectHeroFrames(data: SignedInHomeDataset): readonly HeroFrameItem[] {
  const seen = new Set<string>();
  const collected: HeroFrameItem[] = [];

  for (const project of data.ownProjects) {
    if (!project.artworkUrl || seen.has(project.artworkUrl)) continue;
    seen.add(project.artworkUrl);
    collected.push({
      id: project.id,
      title: project.title,
      artworkUrl: project.artworkUrl,
    });
  }

  for (const project of data.discoverProjects) {
    if (project.runtimeOrFormat === "IMDb Credit Import") continue;
    if (!project.artworkUrl || seen.has(project.artworkUrl)) continue;
    seen.add(project.artworkUrl);
    collected.push({
      id: project.id,
      title: project.title,
      artworkUrl: project.artworkUrl,
    });
  }

  for (const fallback of FALLBACK_FRAMES) {
    if (collected.length >= 6) break;
    if (!seen.has(fallback.artworkUrl)) {
      seen.add(fallback.artworkUrl);
      collected.push(fallback);
    }
  }

  return collected.slice(0, 6);
}

/**
 * Signed-in atmospheric workspace hero framing the creator's live projects,
 * DI color-grade wipe card, and instant WIP link / pitch entry points.
 */
export function SignedInHeroSection({
  data,
}: {
  readonly data: SignedInHomeDataset;
}) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handle = data.profile?.handle ?? null;
  const frames = collectHeroFrames(data);
  const f0 = frames[0] ?? FALLBACK_FRAMES[0]!;
  const f1 = frames[1] ?? FALLBACK_FRAMES[1]!;
  const f2 = frames[2] ?? FALLBACK_FRAMES[2]!;
  const f3 = frames[3] ?? FALLBACK_FRAMES[3]!;
  const f4 = frames[4] ?? FALLBACK_FRAMES[4]!;
  const f5 = frames[5] ?? FALLBACK_FRAMES[5]!;

  const portraitStill = data.profile?.avatarUrl || f2.artworkUrl;

  const handleCopyWipLink = async () => {
    if (!handle || typeof window === "undefined") return;
    const url = `${window.location.origin}/people/${handle}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard fallback no-op
    }
  };

  return (
    <section
      aria-labelledby="main-heading"
      className="relative overflow-hidden rounded-[24px] border border-[#2C2824] bg-[#161513] text-[#FAF7EF] shadow-[0_22px_56px_rgba(22,21,19,0.22)] min-h-[370px] sm:min-h-[430px] lg:min-h-[455px] flex items-center"
    >
      {/* Floating Peripheral Production Stills Wall */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        {/* Top-Left Portrait Frame + Hand-Drawn WIP Brush Accent */}
        <div className="absolute -left-5 top-5 w-28 sm:left-6 sm:top-7 sm:w-36 md:w-40 aspect-[4/5] rounded-[14px] overflow-hidden border border-white/12 shadow-[0_14px_34px_rgba(0,0,0,0.45)] opacity-65 sm:opacity-85">
          <Image
            src={f0.artworkUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
          <span className="absolute top-2 right-2 inline-flex size-6 items-center justify-center rounded-md bg-black/55 text-white/85 backdrop-blur-xs">
            <Clapperboard className="size-3.5" />
          </span>
        </div>

        {/* Expressive Single-Stroke Artist Brush Flourish (Left Rim) */}
        <svg
          viewBox="0 0 64 56"
          fill="none"
          className="hidden sm:block absolute left-3 top-[12.5rem] w-11 text-[#F4B942] drop-shadow-sm"
        >
          <path
            d="M14 10 C28 18 10 28 32 30 C46 31 24 44 48 48"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>

        {/* Top-Center Angled Frame Specimen */}
        <div className="hidden md:block absolute left-[24%] -top-4 w-48 lg:w-56 aspect-[16/10] -rotate-3 rounded-[14px] overflow-hidden border border-white/12 shadow-[0_16px_38px_rgba(0,0,0,0.5)] opacity-75">
          <Image
            src={f1.artworkUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-black/75 via-black/25 to-transparent p-3 flex items-end">
            <span className="font-mono text-[10px] tracking-wider text-[#F4B942]">
              01 // {f1.title}
            </span>
          </div>
        </div>

        {/* Top-Right DI Color-Grade Wipe Frame (Split RAW / Graded) */}
        <div className="absolute right-[13%] sm:right-[18%] top-4 sm:top-6 w-40 sm:w-56 lg:w-64 aspect-[16/10] rounded-[14px] overflow-hidden border border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.5)] opacity-55 sm:opacity-90">
          {/* Graded Full Image */}
          <Image
            src={portraitStill}
            alt=""
            fill
            unoptimized
            className="object-cover object-top"
          />
          {/* Left Half Desaturated Grade Wipe */}
          <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden border-r border-white/75">
            <div className="relative h-full w-[200%]">
              <Image
                src={portraitStill}
                alt=""
                fill
                unoptimized
                className="object-cover object-top grayscale contrast-90 brightness-90"
              />
            </div>
          </div>
          <span className="absolute top-2 right-2 inline-flex size-6 items-center justify-center rounded-md bg-black/55 text-white/85 backdrop-blur-xs">
            <Sliders className="size-3" />
          </span>
        </div>

        {/* Top-Far-Right Edge Bleed Frame */}
        <div className="hidden lg:block absolute -right-8 top-10 w-44 aspect-[4/3] rounded-[14px] overflow-hidden border border-white/12 opacity-75 shadow-xl">
          <Image
            src={f3.artworkUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
        </div>

        {/* Bottom-Left Studio Frame */}
        <div className="absolute -left-6 -bottom-6 sm:left-10 sm:-bottom-5 w-48 sm:w-64 aspect-[16/10] rounded-[14px] overflow-hidden border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.55)] opacity-45 sm:opacity-75">
          <Image
            src={f4.artworkUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
          <span className="hidden sm:inline-flex absolute top-2.5 right-2.5 size-6 items-center justify-center rounded-md bg-black/55 text-white/80">
            <Film className="size-3.5" />
          </span>
        </div>

        {/* Bottom-Center Portrait Frame */}
        <div className="hidden lg:block absolute left-[35%] -bottom-8 w-44 aspect-[4/5] rounded-[14px] overflow-hidden border border-white/12 opacity-70 shadow-xl">
          <Image
            src={f5.artworkUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
        </div>

        {/* Bottom-Right Frame + Accent Stroke */}
        <div className="absolute -right-5 -bottom-6 sm:right-6 sm:-bottom-5 w-44 sm:w-60 aspect-[16/10] rounded-[14px] overflow-hidden border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.55)] opacity-50 sm:opacity-80">
          <Image
            src={f2.artworkUrl}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
          <span className="hidden sm:inline-flex absolute top-2.5 left-2.5 size-6 items-center justify-center rounded-md bg-black/55 text-white/80">
            <Layers className="size-3.5" />
          </span>
        </div>

        <svg
          viewBox="0 0 56 56"
          fill="none"
          className="hidden md:block absolute left-[46%] bottom-16 w-10 text-[#C8462B]"
        >
          <path
            d="M12 42 L26 24 L20 22 L38 8"
            stroke="currentColor"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Central Protective Dark Scrim so Foreground White Typography Always Pops */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(22,21,19,0.88)_0%,rgba(22,21,19,0.78)_42%,rgba(22,21,19,0.28)_100%)]" />
      </div>

      {/* Commanding Foreground Typography & Action Bar */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 py-12 sm:px-10 lg:px-12">
        <div className="space-y-6">
          <h1
            id="main-heading"
            tabIndex={-1}
            className="font-sans text-[2.2rem] font-extrabold tracking-[-0.04em] leading-[1.02] text-[#FAF7EF] sm:text-[3.35rem] lg:text-[4.1rem] drop-shadow-[0_4px_24px_rgba(0,0,0,0.75)] focus:outline-none"
          >
            <span className="block">Your all-in-one</span>
            <span className="mt-1 flex flex-wrap items-baseline gap-x-3 sm:gap-x-4">
              <span className="relative inline-block font-display italic font-medium uppercase tracking-[-0.015em] text-[#F4B942] px-0.5">
                CREDITED
                <svg
                  viewBox="0 0 260 20"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-0 w-full h-3 sm:h-3.5 text-[#F4B942]"
                >
                  <path
                    d="M4 13 C68 5 186 4 256 12"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span>work studio</span>
            </span>
          </h1>

          <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-7">
            <p className="max-w-xs text-xs leading-relaxed text-[#FAF7EF]/80 sm:text-sm">
              {data.activeCreditsCount} credit
              {data.activeCreditsCount === 1 ? "" : "s"},{" "}
              {data.slates.length} pitch slate
              {data.slates.length === 1 ? "" : "s"}, and open studio briefs
              ready for{" "}
              <span className="font-mono text-[#FAF7EF]">
                {handle ? `@${handle}` : data.fallbackDisplayName}
              </span>
              .
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              {handle ? (
                <>
                  <button
                    type="button"
                    onClick={handleCopyWipLink}
                    className="inline-flex items-center gap-2 rounded-full bg-[#F4B942] px-5 py-2.5 text-xs font-bold text-[#14100E] shadow-[0_6px_20px_rgba(244,185,66,0.28)] transition-all hover:bg-[#E6A92E] sm:text-sm"
                  >
                    {copiedLink ? (
                      <>
                        <Check aria-hidden="true" className="size-4" />
                        <span>Copied WIP link</span>
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" className="size-3.5" />
                        <span>Copy WIP link</span>
                      </>
                    )}
                  </button>
                  <Link
                    href={`/people/${handle}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-[#FAF7EF] backdrop-blur-xs transition-colors hover:border-white/45 hover:bg-white/15 sm:text-sm"
                  >
                    <span>Public page</span>
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </>
              ) : (
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F4B942] px-5 py-2.5 text-xs font-bold text-[#14100E] shadow-lg transition-colors hover:bg-[#E6A92E] sm:text-sm"
                >
                  <span>Finish profile setup</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
