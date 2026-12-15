import { Lock, ShieldCheck } from "lucide-react";
import { Badge, Surface } from "@/components/ui";
import type {
  CreditRecord,
  PortfolioEntry,
  ProjectRecord,
} from "@/modules/projects";

const DEMO_PROJECT: ProjectRecord = {
  id: "demo-proj-kiln-harbour",
  slug: "kiln-and-harbour",
  title: "Kiln & Harbour",
  medium: "documentary",
  releaseYear: 2026,
  releaseStatus: "released",
  logline:
    "A 24-minute observational documentary following coastal ceramicists and boatwrights adapting traditional workshops to tidal shifts.",
  commissioningOrganisationName: "North Pier Documentary Unit (Demo)",
};

const DEMO_CREDITS: readonly CreditRecord[] = [
  {
    id: "demo-credit-1",
    projectId: DEMO_PROJECT.id,
    contributorId: "demo-person-1",
    contributorName: "Ananya Deshmukh",
    roleTitle: "Director & Field Producer",
    department: "Direction",
    contributionNote:
      "Directed principal documentary photography across three coastal workshops and led archival research.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
  {
    id: "demo-credit-2",
    projectId: DEMO_PROJECT.id,
    contributorId: "demo-person-2",
    contributorName: "Tomasz Kowalski",
    roleTitle: "Director of Photography",
    department: "Camera & Lighting",
    contributionNote:
      "16mm & digital capture on location; designed natural-light interior setups inside active kilns.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "demo-credit-3",
    projectId: DEMO_PROJECT.id,
    contributorId: "demo-person-3",
    contributorName: "Mei-Ling Tan",
    roleTitle: "Lead Picture Editor",
    department: "Editorial",
    contributionNote:
      "Assembled narrative structure from 48 hours of observational rushes; supervised conform.",
    acceptanceState: "accepted",
    visibility: "network_only",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
      note: "Day-rate buyout",
    },
  },
  {
    id: "demo-credit-4",
    projectId: DEMO_PROJECT.id,
    contributorId: "demo-person-4",
    contributorName: "Devon Alverez",
    roleTitle: "Location Sound & Re-Recording Mixer",
    department: "Sound",
    contributionNote:
      "Captured harbour ambiences and mixed final theatrical 5.1 stem deliverables.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
];

const DEMO_PORTFOLIO_ENTRY: PortfolioEntry = {
  id: "demo-portfolio-1",
  ownerPersonId: "demo-person-2",
  projectId: DEMO_PROJECT.id,
  creditId: "demo-credit-2",
  customHeading: "Kiln & Harbour — Natural-Light 16mm Case Study",
  curatorCommentary:
    "Selected for Tomasz Kowalski's cinematography portfolio to highlight mixed-daylight kiln interiors without artificial rigging.",
  displayOrder: 1,
  isVisibleOnProfile: true,
};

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
  return (
    <Surface className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-surface-muted px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <Badge tone="editorial">Demonstration Data · Structural Specimen</Badge>
          <span className="font-mono text-xs text-ink-muted">
            Static model illustrating Project ↔ Credit ↔ Portfolio Entry
          </span>
        </div>
        <span className="font-mono text-[0.75rem] text-ink-muted">
          No live database or verification claims
        </span>
      </div>

      <div className="p-6 sm:p-8 space-y-8">
        {/* 1. Shared Project Record */}
        <div className="border-b border-rule pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
              1 · Shared Project Record
            </span>
            <Badge tone="outline">Documentary · {DEMO_PROJECT.releaseYear}</Badge>
            <Badge tone="neutral">Released</Badge>
          </div>
          <h3 className="type-h2 mt-3 text-ink">{DEMO_PROJECT.title}</h3>
          <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-secondary">
            {DEMO_PROJECT.logline}
          </p>
          <p className="mt-3 font-mono text-xs text-ink-muted">
            Commissioned with: {DEMO_PROJECT.commissioningOrganisationName}
          </p>
        </div>

        {/* 2. Independent Contributor Credits */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
                2 · Independent Contributor Credits ({DEMO_CREDITS.length} linked)
              </span>
              <p className="mt-1 text-xs text-ink-secondary">
                Each contributor controls their own role description, visibility,
                and compensation disclosure. Accepted credits cannot be silently
                altered by the project creator.
              </p>
            </div>
          </div>

          <div className="divide-y divide-rule border border-rule">
            {DEMO_CREDITS.map((credit) => (
              <article
                key={credit.id}
                className="grid grid-cols-1 gap-4 bg-surface p-4 sm:p-5 lg:grid-cols-12 lg:items-start"
              >
                <div className="lg:col-span-4">
                  <p className="text-sm font-semibold text-ink">
                    {credit.contributorName}
                  </p>
                  <p className="mt-0.5 text-sm text-accent font-medium">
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

        {/* 3. Personal Portfolio Entry */}
        {includePortfolioExample ? (
          <div className="border-t border-rule pt-6">
            <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
              3 · Individual Portfolio Entry (Personal Curation Layer)
            </span>
            <Surface tone="muted" className="mt-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {DEMO_PORTFOLIO_ENTRY.customHeading}
                </p>
                <Badge tone="outline">Curated by Tomasz Kowalski</Badge>
              </div>
              <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-secondary">
                {DEMO_PORTFOLIO_ENTRY.curatorCommentary}
              </p>
              <p className="mt-3 font-mono text-[0.72rem] text-ink-muted">
                Linked to Project #{DEMO_PROJECT.slug} via Credit #
                {DEMO_PORTFOLIO_ENTRY.creditId} · Independent of other
                contributors&apos; portfolio framing.
              </p>
            </Surface>
          </div>
        ) : null}
      </div>
    </Surface>
  );
}
