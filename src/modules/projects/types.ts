/**
 * Domain contracts for Projects, Credits, and Portfolio Entries in CWID.
 *
 * Core architectural distinctions:
 * 1. Project: A shared record of creative work with canonical metadata.
 * 2. Credit: One individual's contribution to that project. Contributors own and control
 *    their own credit description, visibility, and optional compensation disclosure.
 *    Accepted credits cannot be silently modified by project creators.
 * 3. PortfolioEntry: How an individual chooses to curate and showcase a credited project
 *    within their personal profile.
 */

export type ProjectMedium =
  | "narrative_film"
  | "documentary"
  | "commercial"
  | "digital_series"
  | "editorial_publication"
  | "brand_campaign"
  | "animation_motion"
  | "photography_series"
  | "audio_podcast";

export type ProjectReleaseStatus =
  | "in_production"
  | "post_production"
  | "released"
  | "archived";

export interface ProjectRecord {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly medium: ProjectMedium;
  readonly releaseYear: number | null;
  readonly releaseStatus: ProjectReleaseStatus;
  readonly logline: string;
  readonly commissioningOrganisationName: string | null;
}

export type CreditAcceptanceState = "proposed" | "accepted" | "disputed" | "withdrawn";

export type CreditVisibility = "public" | "network_only" | "private";

export type CompensationDisclosure =
  | { readonly disclosed: false }
  | {
      readonly disclosed: true;
      readonly arrangement: "paid_commission" | "salaried_staff" | "revenue_share" | "pro_bono_collaborative";
      readonly note?: string;
    };

export interface CreditRecord {
  readonly id: string;
  readonly projectId: string;
  readonly contributorId: string;
  readonly contributorName: string;
  readonly roleTitle: string;
  readonly department: string;
  /** Controlled solely by the contributor once the credit is accepted. */
  readonly contributionNote: string;
  readonly acceptanceState: CreditAcceptanceState;
  readonly visibility: CreditVisibility;
  /** Optional and private by default unless explicitly disclosed by the contributor. */
  readonly compensation: CompensationDisclosure;
}

export interface PortfolioEntry {
  readonly id: string;
  readonly ownerPersonId: string;
  readonly projectId: string;
  readonly creditId: string;
  readonly customHeading: string | null;
  readonly curatorCommentary: string;
  readonly displayOrder: number;
  readonly isVisibleOnProfile: boolean;
}
