"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  Clapperboard,
  Copy,
  Film,
  Layers,
  Sliders,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { SignedInHomeDataset } from "@/modules/home/types";

interface HeroFrameItem {
  readonly id: string;
  readonly slug: string | null;
  readonly title: string;
  readonly artworkUrl: string;
}

const FALLBACK_FRAMES: readonly HeroFrameItem[] = [
  {
    id: "fallback-1",
    slug: null,
    title: "An Alien's Guide to New India",
    artworkUrl: "/media/projects/aliens-guide-new-india.png",
  },
  {
    id: "fallback-2",
    slug: null,
    title: "Monsoon Soundings",
    artworkUrl: "/media/projects/monsoon-soundings.jpg",
  },
  {
    id: "fallback-3",
    slug: null,
    title: "Afterlight",
    artworkUrl: "/media/projects/afterlight.jpg",
  },
  {
    id: "fallback-4",
    slug: null,
    title: "Signal & Salt",
    artworkUrl: "/media/projects/signal-and-salt.jpg",
  },
  {
    id: "fallback-5",
    slug: null,
    title: "The Quiet Economy",
    artworkUrl: "/media/projects/the-quiet-economy.jpg",
  },
  {
    id: "fallback-6",
    slug: null,
    title: "Meridian 09",
    artworkUrl: "/media/projects/meridian-09.jpg",
  },
  {
    id: "fallback-7",
    slug: null,
    title: "Atlas of Craft",
    artworkUrl: "/media/projects/atlas-of-craft.jpg",
  },
  {
    id: "fallback-8",
    slug: null,
    title: "Kiln & Harbour",
    artworkUrl: "/media/projects/kiln-and-harbour.jpg",
  },
  {
    id: "fallback-9",
    slug: null,
    title: "Loom & Mineral",
    artworkUrl: "/media/projects/loom-and-mineral.jpg",
  },
];

function collectAllHeroFrames(data: SignedInHomeDataset): readonly HeroFrameItem[] {
  const seen = new Set<string>();
  const collected: HeroFrameItem[] = [];

  for (const project of data.ownProjects) {
    if (!project.artworkUrl || seen.has(project.artworkUrl)) continue;
    seen.add(project.artworkUrl);
    collected.push({
      id: project.id,
      slug: project.slug,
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
      slug: project.slug,
      title: project.title,
      artworkUrl: project.artworkUrl,
    });
  }

  for (const fallback of FALLBACK_FRAMES) {
    if (collected.length >= 10) break;
    if (!seen.has(fallback.artworkUrl)) {
      seen.add(fallback.artworkUrl);
      collected.push(fallback);
    }
  }

  return collected;
}

const CARD_SHAPES = [
  "w-36 sm:w-44 md:w-48 aspect-[4/5]",
  "w-52 sm:w-64 md:w-72 aspect-[16/10] mt-4",
  "w-44 sm:w-56 md:w-60 aspect-[4/3]",
  "w-40 sm:w-48 md:w-52 aspect-[3/4] mt-3",
  "w-52 sm:w-64 md:w-72 aspect-[16/10]",
] as const;

function MarqueeFrameCard({
  frame,
  variantIndex,
  splitGradePortraitUrl,
}: {
  readonly frame: HeroFrameItem;
  readonly variantIndex: number;
  readonly splitGradePortraitUrl: string | null;
}) {
  const isSplitGrade = variantIndex % 5 === 2 && Boolean(splitGradePortraitUrl);
  const shapeClass = CARD_SHAPES[variantIndex % CARD_SHAPES.length] ?? CARD_SHAPES[0];

  const badgeIcon =
    variantIndex % 4 === 0 ? (
      <Clapperboard className="size-3.5" />
    ) : variantIndex % 4 === 1 ? (
      <Film className="size-3.5" />
    ) : variantIndex % 4 === 2 ? (
      <Sliders className="size-3.5" />
    ) : (
      <Layers className="size-3.5" />
    );

  const imageSrc =
    isSplitGrade && splitGradePortraitUrl ? splitGradePortraitUrl : frame.artworkUrl;

  const content = (
    <div
      className={cn(
        "group relative shrink-0 overflow-hidden rounded-[16px] border border-white/15 bg-[#201D1A] shadow-[0_16px_38px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:scale-[1.03]",
        shapeClass,
      )}
    >
      <Image
        src={imageSrc}
        alt={frame.title}
        fill
        unoptimized
        className={cn(
          "object-cover transition-transform duration-500 group-hover:scale-105",
          isSplitGrade ? "object-top" : "object-center",
        )}
      />

      {isSplitGrade ? (
        <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden border-r border-white/80">
          <div className="relative h-full w-[200%]">
            <Image
              src={imageSrc}
              alt=""
              fill
              unoptimized
              className="object-cover object-top grayscale contrast-90 brightness-90"
            />
          </div>
        </div>
      ) : null}

      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15 opacity-80 group-hover:opacity-95 transition-opacity" />

      <span className="absolute top-2.5 right-2.5 inline-flex size-6.5 items-center justify-center rounded-md bg-black/55 text-white/90 backdrop-blur-xs">
        {badgeIcon}
      </span>

      <div className="absolute inset-x-0 bottom-0 p-3">
        <p className="truncate font-mono text-[10px] tracking-wide text-white/80 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          {frame.title}
        </p>
      </div>
    </div>
  );

  if (frame.slug) {
    return (
      <Link href={`/projects/${frame.slug}`} className="block shrink-0">
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Full-viewport matte obsidian signed-in hero stage with opposite-gliding
 * top (rightward) and bottom (leftward) work marquee tracks behind oversized
 * WIP typography and instant sharing controls.
 */
export function SignedInHeroSection({
  data,
}: {
  readonly data: SignedInHomeDataset;
}) {
  const [copiedLink, setCopiedLink] = useState(false);

  const handle = data.profile?.handle ?? null;
  const allFrames = collectAllHeroFrames(data);
  const splitIndex = Math.max(1, Math.ceil(allFrames.length / 2));
  const rawTop = allFrames.slice(0, splitIndex);
  const rawBottom =
    allFrames.slice(splitIndex).length > 0 ? allFrames.slice(splitIndex) : allFrames;

  // Ensure each row has enough cards for seamless 50% infinite loop on wide viewports
  const topTrack =
    rawTop.length >= 5 ? rawTop : [...rawTop, ...allFrames].slice(0, 6);
  const bottomTrack =
    rawBottom.length >= 5 ? rawBottom : [...rawBottom, ...allFrames].slice(0, 6);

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
      className="relative flex min-h-[calc(100dvh-5.75rem)] flex-col justify-between overflow-hidden rounded-[24px] border border-[#2C2824] bg-[#161513] py-6 text-[#FAF7EF] shadow-[0_24px_60px_rgba(22,21,19,0.24)] sm:py-8"
    >
      {/* Top Row: Moving Continuously to the RIGHT */}
      <div className="wip-marquee-x-mask relative z-10 w-full overflow-hidden">
        <div className="wip-track-right flex w-max items-start gap-5 sm:gap-7 px-3 hover:[animation-play-state:paused]">
          {[...topTrack, ...topTrack].map((frame, idx) => (
            <MarqueeFrameCard
              key={`top-${frame.id}-${idx}`}
              frame={frame}
              variantIndex={idx}
              splitGradePortraitUrl={data.profile?.avatarUrl ?? null}
            />
          ))}
        </div>
      </div>

      {/* Bottom Row: Moving Continuously to the LEFT */}
      <div className="wip-marquee-x-mask relative z-10 w-full overflow-hidden mt-8 sm:mt-12">
        <div className="wip-track-left flex w-max items-end gap-5 sm:gap-7 px-3 hover:[animation-play-state:paused]">
          {[...bottomTrack, ...bottomTrack].map((frame, idx) => (
            <MarqueeFrameCard
              key={`bot-${frame.id}-${idx}`}
              frame={frame}
              variantIndex={idx + 3}
              splitGradePortraitUrl={null}
            />
          ))}
        </div>
      </div>

      {/* Protective Center Scrim + Expressive Foreground Overlay */}
      <div className="pointer-events-none absolute inset-0 z-20 flex items-center bg-[radial-gradient(ellipse_at_center,rgba(22,21,19,0.82)_0%,rgba(22,21,19,0.58)_46%,rgba(22,21,19,0.18)_100%)]">
        <div className="pointer-events-auto mx-auto w-full max-w-5xl px-6 sm:px-10 lg:px-14">
          <div className="space-y-6">
            <h1
              id="main-heading"
              tabIndex={-1}
              className="font-sans text-[2.65rem] font-extrabold tracking-[-0.04em] leading-[0.98] text-[#FAF7EF] sm:text-[4rem] lg:text-[4.85rem] xl:text-[5.25rem] drop-shadow-[0_8px_32px_rgba(0,0,0,0.85)] focus:outline-none"
            >
              <span className="block">Your all-in-one</span>
              <span className="mt-1 flex flex-wrap items-baseline gap-x-3.5 sm:gap-x-5">
                <span className="relative inline-block font-display italic font-medium uppercase tracking-[-0.015em] text-[#F4B942] px-0.5">
                  CREDITED
                  <svg
                    viewBox="0 0 260 20"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full sm:h-4 text-[#F4B942]"
                  >
                    <path
                      d="M4 13 C68 5 186 4 256 12"
                      stroke="currentColor"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span>work studio</span>
              </span>
            </h1>

            <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center sm:gap-8">
              <p className="max-w-sm text-xs leading-relaxed text-[#FAF7EF]/85 sm:text-sm drop-shadow">
                {data.activeCreditsCount} credit
                {data.activeCreditsCount === 1 ? "" : "s"},{" "}
                {data.slates.length} pitch slate
                {data.slates.length === 1 ? "" : "s"}, and open briefs ready
                under{" "}
                <span className="font-mono text-[#FAF7EF]">
                  {handle ? `@${handle}` : data.fallbackDisplayName}
                </span>
                .
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {handle ? (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyWipLink}
                      className="inline-flex items-center gap-2 rounded-full bg-[#F4B942] px-6 py-3 text-xs font-bold text-[#14100E] shadow-[0_8px_24px_rgba(244,185,66,0.34)] transition-all hover:bg-[#E6A92E] sm:text-sm"
                    >
                      {copiedLink ? (
                        <>
                          <Check aria-hidden="true" className="size-4" />
                          <span>Copied WIP link</span>
                        </>
                      ) : (
                        <>
                          <Copy aria-hidden="true" className="size-4" />
                          <span>Copy WIP link</span>
                        </>
                      )}
                    </button>
                    <Link
                      href={`/people/${handle}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-5 py-3 text-xs font-semibold text-[#FAF7EF] backdrop-blur-xs transition-colors hover:border-white/50 hover:bg-black/65 sm:text-sm"
                    >
                      <span>Public page</span>
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </>
                ) : (
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center gap-2 rounded-full bg-[#F4B942] px-6 py-3 text-xs font-bold text-[#14100E] shadow-lg transition-colors hover:bg-[#E6A92E] sm:text-sm"
                  >
                    <span>Finish profile setup</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
