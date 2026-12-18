import Image from "next/image";
import Link from "next/link";
import { PROJECT_MEDIUM_LABELS } from "@/lib/labels";
import { cn } from "@/lib/cn";
import type { ProjectRecord } from "@/modules/projects";

export interface HeroProjectMarqueeProps {
  readonly projects: readonly ProjectRecord[];
}

interface MarqueeColumnProps {
  readonly items: readonly ProjectRecord[];
  readonly direction: "up" | "down";
  readonly className?: string;
}

function MarqueeColumn({ items, direction, className }: MarqueeColumnProps) {
  const doubled = [...items, ...items];

  return (
    <div className={cn("overflow-hidden", className)}>
      <div
        className={cn(
          "flex flex-col gap-3.5 will-change-transform hover:[animation-play-state:paused]",
          direction === "up" ? "wip-marquee-up" : "wip-marquee-down",
        )}
      >
        {doubled.map((project, index) => (
          <Link
            key={`${project.id}-${index}`}
            href={`/projects/${project.slug}`}
            className="group block overflow-hidden rounded-[12px] border border-rule bg-surface shadow-[0_4px_16px_rgba(38,27,19,0.05)] transition-colors hover:border-rule-strong"
          >
            <Image
              src={project.artworkUrl}
              alt={`${project.title} thumbnail`}
              width={1920}
              height={1080}
              unoptimized
              className="block w-full h-auto bg-surface-muted transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="border-t border-rule bg-surface px-3 py-2">
              <p className="truncate font-display text-xs font-medium text-ink group-hover:text-accent">
                {project.title}
              </p>
              <p className="truncate text-[10px] text-ink-secondary">
                {PROJECT_MEDIUM_LABELS[project.medium]} · {project.releaseYear}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * Slow 3-column vertical marquee (up / down / up) showcasing all 8 projects
 * with top and bottom opacity fade masks.
 */
export function HeroProjectMarquee({ projects }: HeroProjectMarqueeProps) {
  const col1 = projects.filter((_, i) => i % 3 === 0);
  const col2 = projects.filter((_, i) => i % 3 === 1);
  const col3 = projects.filter((_, i) => i % 3 === 2);

  return (
    <div
      aria-label="Featured WIP project thumbnails"
      className="wip-marquee-mask relative h-[30rem] sm:h-[34rem] lg:h-[35rem] overflow-hidden"
    >
      <div className="grid h-full grid-cols-2 xl:grid-cols-3 gap-3.5">
        <MarqueeColumn items={col1.length > 0 ? col1 : projects} direction="up" />
        <MarqueeColumn items={col2.length > 0 ? col2 : projects} direction="down" />
        <MarqueeColumn
          items={col3.length > 0 ? col3 : projects}
          direction="up"
          className="hidden xl:block"
        />
      </div>
    </div>
  );
}
