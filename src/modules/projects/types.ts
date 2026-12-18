/**
 * Domain contracts for Projects, Credits, and Portfolio Entries in WIP.
 *
 * Core architectural distinctions:
 * 1. Project: A shared record of creative work with canonical metadata.
 * 2. Credit: One individual's contribution to that project. Contributors own and control
 *    their own credit description, visibility, and optional compensation disclosure.
 *    Accepted credits cannot be silently modified by project creators or organisations.
 * 3. PortfolioEntry: How an individual chooses to curate and showcase a credited project
 *    within their personal profile.
 */

export type ProjectMedium =
  | "film"
  | "documentary"
  | "advertisement"
  | "brand_film"
  | "digital_series"
  | "youtube_production"
  | "podcast"
  | "photography_campaign"
  | "publication"
  | "other";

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
  readonly releaseYear: number;
  readonly releaseStatus: ProjectReleaseStatus;
  readonly visibility?: "public" | "unlisted" | "confidential";
  readonly logline: string;
  readonly description: string;
  readonly artworkUrl: string;
  readonly runtimeOrFormat: string;
  readonly createdBy?: string;
  readonly commissioningOrganisationId: string | null;
  readonly productionOrganisationId: string | null;
  readonly associatedOrganisationIds: readonly string[];
}

export type CreditAcceptanceState = "proposed" | "accepted" | "disputed" | "withdrawn";

export type CreditVisibility = "public" | "network_only" | "private";

export type CompensationDisclosure =
  | { readonly disclosed: false }
  | {
      readonly disclosed: true;
      readonly arrangement:
        | "paid_commission"
        | "salaried_staff"
        | "revenue_share"
        | "pro_bono_collaborative";
      readonly note?: string;
    };

export interface CreditRecord {
  readonly id: string;
  readonly projectId: string;
  readonly contributorId: string;
  readonly contributorHandle: string;
  readonly contributorName: string;
  readonly roleTitle: string;
  readonly department: string;
  /** Controlled solely by the contributor once the credit is accepted. */
  readonly contributionNote: string;
  readonly acceptanceState: CreditAcceptanceState;
  /** Distinguishes self-attested/accepted credits from independently confirmed cross-party credits. */
  readonly confirmationState?: "self_attested" | "accepted" | "confirmed";
  readonly visibility: CreditVisibility;
  /** Optional and private by default unless explicitly disclosed by the contributor. */
  readonly compensation: CompensationDisclosure;
}

export interface PortfolioEntry {
  readonly id: string;
  readonly ownerPersonId: string;
  readonly projectId: string;
  readonly creditId: string;
  readonly customHeading: string;
  readonly curatorCommentary: string;
  readonly displayOrder: number;
  readonly isVisibleOnProfile: boolean;
}
