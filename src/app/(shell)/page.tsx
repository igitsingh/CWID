import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProjectCreditSpecimen } from "@/components/domain";
import {
  Badge,
  buttonClasses,
  SearchField,
  SectionHeader,
  StatusNotice,
  Surface,
} from "@/components/ui";
import { CWID_SECTIONS } from "@/lib/navigation";
import { getSupabaseReadiness } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Home",
  description:
    "CWID — A professional network built around work, not popularity.",
};

const CORE_PRINCIPLES = [
  {
    number: "01",
    title: "Work over followers",
    body: "Identity is anchored to shipped projects, documented roles, and collaborative history—not audience size or social feed velocity.",
  },
  {
    number: "02",
    title: "Credibility over popularity",
    body: "Credits represent real contributions shared across creators, crew, production houses, and commissioning organisations.",
  },
  {
    number: "03",
    title: "Privacy & credit control",
    body: "Each contributor owns their credit description, visibility, and optional compensation disclosure. Accepted credits cannot be silently altered.",
  },
  {
    number: "04",
    title: "Equal recognition across crafts",
    body: "Directors, editors, cinematographers, writers, animators, producers, and creators share one canonical work record.",
  },
] as const;

const CORE_ENTITIES = [
  {
    name: "People",
    role: "Independent practitioners across creative & production disciplines.",
    href: "/people",
  },
  {
    name: "Organisations",
    role: "Production houses, studios, agencies, publishers, and brands.",
    href: "/organisations",
  },
  {
    name: "Projects",
    role: "Shared canonical records of creative work connecting contributors.",
    href: "/projects",
  },
  {
    name: "Credits",
    role: "Contributor-owned attribution records with independent privacy controls.",
    href: "/projects",
  },
  {
    name: "Opportunities",
    role: "Scoped project commissions, crew calls, and collaborative engagements.",
    href: "/opportunities",
  },
] as const;

export default function HomePage() {
  const supabaseReadiness = getSupabaseReadiness();

  return (
    <div className="space-y-12">
      <SectionHeader
        indexCode="CWID · 01 / FOUNDATION"
        title="A professional network built around work, not popularity."
        lead="Creative Work & Identity Database (CWID) is work-credit infrastructure for filmmakers, video editors, creators, photographers, writers, studios, and commissioning brands."
        statusLabel="Milestone 1 · Foundation Shell"
        actions={
          <>
            <Link
              href="/projects"
              className={buttonClasses({ variant: "primary" })}
            >
              <span>Inspect Project Ledger</span>
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/profile"
              className={buttonClasses({ variant: "secondary" })}
            >
              <span>My Profile Architecture</span>
            </Link>
          </>
        }
      />

      <section aria-labelledby="search-heading" className="space-y-3">
        <h2 id="search-heading" className="visually-hidden">
          Directory search
        </h2>
        <Surface tone="muted" className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
                Global Index Search (UI Shell)
              </p>
              <p className="text-sm text-ink-secondary">
                Locate professionals, projects, credits, organisations, and
                opportunities without algorithmic feed ranking.
              </p>
            </div>
            <div className="w-full lg:max-w-md">
              <SearchField />
            </div>
          </div>
        </Surface>
      </section>

      <StatusNotice title="Milestone 1 Architectural Scope">
        {supabaseReadiness.message} Authentication, database migrations,
        messaging, and opportunity workflows are intentionally excluded from
        this milestone.
      </StatusNotice>

      {/* Core Principles */}
      <section aria-labelledby="principles-heading" className="space-y-5">
        <div className="flex items-baseline justify-between border-b border-rule pb-3">
          <h2 id="principles-heading" className="type-h2 text-ink">
            Core Product Principles
          </h2>
          <span className="font-mono text-xs text-ink-muted">
            Your work. Your identity.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {CORE_PRINCIPLES.map((item) => (
            <article key={item.number} className="bg-surface p-6 space-y-3">
              <span className="font-mono text-xs text-accent">
                {item.number}
              </span>
              <h3 className="type-h3 text-ink">{item.title}</h3>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Five Foundational Entities */}
      <section aria-labelledby="entities-heading" className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <h2 id="entities-heading" className="type-h2 text-ink">
            Foundational Data Architecture
          </h2>
          <Badge tone="outline">Modular Monolith · 5 Core Entities</Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CORE_ENTITIES.map((entity) => (
            <Surface key={entity.name} className="flex flex-col justify-between p-5">
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-ink">
                  {entity.name}
                </h3>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {entity.role}
                </p>
              </div>
              <Link
                href={entity.href}
                className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-accent hover:underline"
              >
                <span>Open section</span>
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Surface>
          ))}
        </div>
      </section>

      {/* Structural Specimen */}
      <section aria-labelledby="specimen-heading" className="space-y-4">
        <div>
          <h2 id="specimen-heading" className="type-h2 text-ink">
            Project, Credit &amp; Portfolio Distinction
          </h2>
          <p className="mt-1 max-w-[68ch] text-sm text-ink-secondary">
            A Project is a shared record of creative work. A Credit belongs to
            one contributor. A Portfolio Entry is how an individual chooses to
            curate that work.
          </p>
        </div>
        <ProjectCreditSpecimen />
      </section>

      {/* Eight Sections Index */}
      <section aria-labelledby="sections-heading" className="space-y-5">
        <div className="border-b border-rule pb-3">
          <h2 id="sections-heading" className="type-h2 text-ink">
            Application Sections (8 Routes Prepared)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CWID_SECTIONS.map((section, idx) => (
            <Link
              key={section.id}
              href={section.href}
              className="group block rounded-[2px] border border-rule bg-surface p-5 transition-colors hover:border-rule-strong hover:bg-surface-muted"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink-muted">
                  {String(idx + 1).padStart(2, "0")} · {section.group}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 text-ink-muted transition-colors group-hover:text-accent"
                />
              </div>
              <h3 className="mt-3 text-base font-semibold text-ink">
                {section.label}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                {section.summary}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
