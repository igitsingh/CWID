/**
 * Domain contracts for Opportunities in CWID.
 * Built around scoped creative briefs, transparent engagement models, and credited production needs.
 */

export type EngagementFormat =
  | "project_commission"
  | "production_crew"
  | "retainer"
  | "co_production"
  | "full_time_role";

export interface OpportunityRecord {
  readonly id: string;
  readonly title: string;
  readonly issuerName: string;
  readonly engagementFormat: EngagementFormat;
  readonly locationModel: "on_site" | "hybrid" | "remote";
  readonly timelineWindow: string;
  readonly scopeSummary: string;
}
