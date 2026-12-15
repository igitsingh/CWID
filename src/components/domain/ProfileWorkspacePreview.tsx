"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Eye, Lock, ShieldCheck } from "lucide-react";
import {
  AVAILABILITY_LABELS,
  PROJECT_MEDIUM_LABELS,
  getCreditsForPerson,
  getPersonByHandle,
  getPortfolioForPerson,
  getProjectById,
} from "@/data/demo";
import type { CreditVisibility } from "@/modules/projects";
import {
  AuthActionButton,
  Badge,
  buttonClasses,
  StatusNotice,
  Surface,
} from "@/components/ui";

export function ProfileWorkspacePreview() {
  const demoPerson = getPersonByHandle("tomasz-kowalski");
  const initialCredits = demoPerson ? getCreditsForPerson(demoPerson.id) : [];
  const portfolioEntries = demoPerson
    ? getPortfolioForPerson(demoPerson.id)
    : [];

  const [visibilityOverrides, setVisibilityOverrides] = useState<
    Record<string, CreditVisibility>
  >({});
  const [previewMode, setPreviewMode] = useState<"governance" | "public">(
    "governance",
  );

  if (!demoPerson) return null;

  return (
    <div className="space-y-8">
      <StatusNotice title="Demonstration Identity Preview (Not Authenticated)">
        You are previewing how contributor credit governance works using the
        fictional record for <strong>{demoPerson.displayName}</strong>. Local
        visibility preview toggles below reset on refresh; saving real profile
        and credit edits arrives with Supabase Auth in Milestone 3.
      </StatusNotice>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-5">
        <div className="flex items-center gap-4">
          <Image
            src={demoPerson.avatarUrl}
            alt={demoPerson.displayName}
            width={64}
            height={64}
            unoptimized
            className="size-16 rounded-[6px] border border-rule object-cover"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-medium text-ink">
                {demoPerson.displayName}
              </h2>
              <Badge tone="accent">
                {AVAILABILITY_LABELS[demoPerson.availability]}
              </Badge>
            </div>
            <p className="text-sm text-accent">{demoPerson.primaryDiscipline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode("governance")}
            aria-pressed={previewMode === "governance"}
            className={buttonClasses({
              variant: previewMode === "governance" ? "primary" : "secondary",
              size: "sm",
            })}
          >
            <span>Contributor Controls</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode("public")}
            aria-pressed={previewMode === "public"}
            className={buttonClasses({
              variant: previewMode === "public" ? "primary" : "secondary",
              size: "sm",
            })}
          >
            <Eye aria-hidden="true" className="size-3.5" />
            <span>Public Visibility Preview</span>
          </button>
          <Link
            href={`/people/${demoPerson.handle}`}
            className={buttonClasses({ variant: "ghost", size: "sm" })}
          >
            <span>Open Full Profile</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Credits Governance Table */}
      <section aria-labelledby="my-credits-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 id="my-credits-heading" className="type-h2 text-ink">
              Accepted Credits ({initialCredits.length})
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {previewMode === "governance"
                ? "Test how contributor-controlled visibility filters affect public display. Project creators cannot overwrite your accepted description."
                : "Viewing only credits currently set to Public."}
            </p>
          </div>
          <AuthActionButton
            label="Save Changes"
            variant="secondary"
            size="sm"
            actionTitle="Sign In to Save Credit Preferences"
            actionSummary="Persisting visibility, compensation disclosure, and credit description edits requires an authenticated WIP Profile account."
          />
        </div>

        <div className="divide-y divide-rule overflow-hidden rounded-[6px] border border-rule bg-surface shadow-[0_1px_2px_rgba(23,23,23,0.03)]">
          {initialCredits
            .filter((credit) => {
              const eff = visibilityOverrides[credit.id] ?? credit.visibility;
              return previewMode === "governance" || eff === "public";
            })
            .map((credit) => {
              const project = getProjectById(credit.projectId);
              if (!project) return null;
              const effectiveVisibility =
                visibilityOverrides[credit.id] ?? credit.visibility;

              return (
                <div
                  key={credit.id}
                  className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-center"
                >
                  <div className="lg:col-span-4 space-y-1">
                    <p className="font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">
                      {PROJECT_MEDIUM_LABELS[project.medium]} ·{" "}
                      {project.releaseYear}
                    </p>
                    <p className="font-display text-lg font-medium text-ink">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="hover:text-accent hover:underline"
                      >
                        {project.title}
                      </Link>
                    </p>
                    <p className="text-sm font-medium text-accent">
                      {credit.roleTitle}
                    </p>
                  </div>

                  <div className="lg:col-span-5">
                    <p className="text-sm text-ink-secondary">
                      {credit.contributionNote}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 font-mono text-[0.72rem] text-ink-muted">
                      <Lock aria-hidden="true" className="size-3" />
                      <span>
                        {credit.compensation.disclosed
                          ? `Compensation disclosed: ${credit.compensation.arrangement}`
                          : "Compensation kept private"}
                      </span>
                    </p>
                  </div>

                  <div className="lg:col-span-3 flex flex-col gap-2 lg:items-end">
                    <Badge tone="accent">
                      <ShieldCheck aria-hidden="true" className="size-3" />
                      <span>Accepted (Locked)</span>
                    </Badge>

                    {previewMode === "governance" ? (
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`vis-${credit.id}`}
                          className="font-mono text-[0.6875rem] text-ink-muted"
                        >
                          Visibility
                        </label>
                        <select
                          id={`vis-${credit.id}`}
                          value={effectiveVisibility}
                          onChange={(e) =>
                            setVisibilityOverrides((prev) => ({
                              ...prev,
                              [credit.id]: e.target.value as CreditVisibility,
                            }))
                          }
                          className="rounded-[6px] border border-rule bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                        >
                          <option value="public">Public</option>
                          <option value="network_only">Network only</option>
                          <option value="private">Private</option>
                        </select>
                      </div>
                    ) : (
                      <Badge tone="outline">Public</Badge>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Portfolio Entries Preview */}
      <section aria-labelledby="my-portfolio-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 id="my-portfolio-heading" className="type-h2 text-ink">
              Personal Portfolio Curation ({portfolioEntries.length})
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Distinct from the shared Project Record: only you control which
              credits appear as featured case studies here.
            </p>
          </div>
          <AuthActionButton
            label="Add Portfolio Entry"
            variant="secondary"
            size="sm"
            actionTitle="Curate Portfolio Entries"
            actionSummary="Adding or reordering Portfolio Entries on your live WIP Profile requires signing in once authentication is active."
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {portfolioEntries.map((entry) => {
            const project = getProjectById(entry.projectId);
            if (!project) return null;
            return (
              <Surface key={entry.id} tone="muted" className="p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="outline">Display #{entry.displayOrder}</Badge>
                  <Link
                    href={`/projects/${project.slug}`}
                    className="font-mono text-xs text-accent hover:underline"
                  >
                    {project.title}
                  </Link>
                </div>
                <h4 className="font-display text-lg font-medium text-ink">
                  {entry.customHeading}
                </h4>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {entry.curatorCommentary}
                </p>
              </Surface>
            );
          })}
        </div>
      </section>
    </div>
  );
}
