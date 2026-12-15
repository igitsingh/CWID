/**
 * Domain contracts for Opportunities in CWID.
 * Built around scoped creative briefs, transparent engagement models, and credited production needs.
 * Paid employment/commissions and unpaid creative collaborations are strictly separated.
 */

export type EngagementFormat =
  | "freelance_gig"
  | "project_commission"
  | "retainer"
  | "full_time_employment"
  | "production_crew_call"
  | "creator_collaboration";

export type CompensationKind = "paid" | "unpaid_collaboration";

export interface OpportunityRecord {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly issuerName: string;
  readonly issuerKind: "organisation" | "person";
  readonly issuerSlug: string;
  readonly engagementFormat: EngagementFormat;
  readonly compensationKind: CompensationKind;
  readonly compensationSummary: string;
  readonly locationModel: "on_site" | "hybrid" | "remote";
  readonly locationLabel: string;
  readonly timelineWindow: string;
  readonly deadlineLabel: string;
  readonly deadlineIso: string;
  readonly scopeSummary: string;
  readonly deliverables: readonly string[];
}
