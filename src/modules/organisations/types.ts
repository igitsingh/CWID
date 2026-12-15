/**
 * Domain contracts for Organisations in CWID.
 * Covers production houses, agencies, studios, creator-led businesses, publishers, and brands.
 * Organisations never own individual contributor credits.
 */

export type OrganisationType =
  | "production_house"
  | "studio"
  | "agency"
  | "publisher"
  | "creator_business"
  | "brand";

export interface OrganisationTeamMember {
  readonly personId: string;
  readonly roleTitle: string;
  readonly department: string;
}

export interface OrganisationRecord {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly organisationType: OrganisationType;
  readonly headquartersLabel: string;
  readonly websiteLabel: string;
  readonly logoUrl: string;
  readonly focusSummary: string;
  readonly description: string;
  readonly team: readonly OrganisationTeamMember[];
}
