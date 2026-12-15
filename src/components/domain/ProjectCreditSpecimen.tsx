import { Lock, ShieldCheck } from "lucide-react";
import {
  getCreditsForProject,
  getOrganisationById,
  getPersonById,
  getPortfolioForProject,
  getProjectBySlug,
} from "@/data/demo";
import type { CreditRecord } from "@/modules/projects";
import { Badge, Surface } from "@/components/ui";

function formatVisibilityLabel(visibility: CreditRecord["visibility"]): string {
  switch (visibility) {
    case "public":
      return "Public";
    case "network_only":
      return "Network only";
    case "private":
      return "Private";
  }
}

function formatCompensationLabel(
  compensation: CreditRecord["compensation"],
): string {
  if (!compensation.disclosed) {
    return "Compensation: Kept private by contributor";
  }
  const map: Record<
    Exclude<CreditRecord["compensation"], { disclosed: false }>["arrangement"],
    string
  > = {
    paid_commission: "Paid commission",
    salaried_staff: "Salaried staff",
    revenue_share: "Revenue share",
    pro_bono_collaborative: "Collaborative / Pro bono",
  };
  return compensation.note
    ? `Compensation: ${map[compensation.arrangement]} (${compensation.note})`
    : `Compensation: ${map[compensation.arrangement]}`;
}

export interface ProjectCreditSpecimenProps {
  readonly includePortfolioExample?: boolean;
}

/**
 * Static structural demonstration showing CWID's separation between:
 * 1) Shared Project record
 * 2) Contributor-owned Credit records
 * 3) Individual Portfolio Entry curation
 */
export function ProjectCreditSpecimen({
  includePortfolioExample = true,
}: ProjectCreditSpecimenProps) {
  const project = getProjectBySlug("kiln-and-harbour");
  if (!project) return null;

  const credits = getCreditsForProject(project.id);
  const portfolioEntries = getPortfolioForProject(project.id);
  const firstPortfolio = portfolioEntries[0];
  const firstPortfolioOwner = firstPortfolio
    ? getPersonById(firstPortfolio.ownerPersonId)
    : null;
  const commissioningOrg = project.commissioningOrganisationId
    ? getOrganisationById(project.commissioningOrganisationId)
    : null;

  return (
    <Surface className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-surface-muted px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <Badge tone="editorial">Demonstration Data · Structural Specimen</Badge>
          <span className="font-mono text-xs text-ink-muted">
            Model illustrating Project ↔ Credit ↔ Portfolio Entry
          </span>
        </div>
        <span className="font-mono text-[0.75rem] text-ink-muted">
          No live database or verification claims
        </span>
      </div>

      <div className="p-6 sm:p-8 space-y-8">
        <div className="border-b border-rule pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
              1 · Shared Project Record
            </span>
            <Badge tone="outline">Documentary · {project.releaseYear}</Badge>
            <Badge tone="neutral">Released</Badge>
          </div>
          <h3 className="type-h2 mt-3 text-ink">{project.title}</h3>
          <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-secondary">
            {project.logline}
          </p>
          {commissioningOrg ? (
            <p className="mt-3 font-mono text-xs text-ink-muted">
              Commissioned with: {commissioningOrg.name}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
              2 · Independent Contributor Credits ({credits.length} linked)
            </span>
            <p className="mt-1 text-xs text-ink-secondary">
              Each contributor controls their own role description, visibility,
              and compensation disclosure. Accepted credits cannot be silently
              altered by the project creator.
            </p>
          </div>

          <div className="divide-y divide-rule border border-rule">
            {credits.map((credit) => (
              <article
                key={credit.id}
                className="grid grid-cols-1 gap-4 bg-surface p-4 sm:p-5 lg:grid-cols-12 lg:items-start"
              >
                <div className="lg:col-span-4">
                  <p className="text-sm font-semibold text-ink">
                    {credit.contributorName}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-accent">
                    {credit.roleTitle}
                  </p>
                  <p className="mt-1 font-mono text-[0.72rem] uppercase tracking-wider text-ink-muted">
                    {credit.department}
                  </p>
                </div>

                <div className="lg:col-span-5">
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {credit.contributionNote}
                  </p>
                </div>

                <div className="flex flex-col gap-2 lg:col-span-3 lg:items-end">
                  <div className="flex flex-wrap gap-1.5 lg:justify-end">
                    <Badge tone="accent">
                      <ShieldCheck aria-hidden="true" className="size-3" />
                      <span>Accepted (Locked)</span>
                    </Badge>
                    <Badge tone="outline">
                      {formatVisibilityLabel(credit.visibility)}
                    </Badge>
                  </div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[0.72rem] text-ink-muted">
                    <Lock aria-hidden="true" className="size-3 shrink-0" />
                    <span>{formatCompensationLabel(credit.compensation)}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        {includePortfolioExample && firstPortfolio && firstPortfolioOwner ? (
          <div className="border-t border-rule pt-6">
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
              3 · Individual Portfolio Entry (Personal Curation Layer)
            </span>
            <Surface tone="muted" className="mt-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {firstPortfolio.customHeading}
                </p>
                <Badge tone="outline">
                  Curated by {firstPortfolioOwner.displayName}
                </Badge>
              </div>
              <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-secondary">
                {firstPortfolio.curatorCommentary}
              </p>
            </Surface>
          </div>
        ) : null}
      </div>
    </Surface>
  );
}
