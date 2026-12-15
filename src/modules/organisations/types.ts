/**
 * Domain contracts for Organisations in CWID.
 * Covers production houses, agencies, studios, creator-led businesses, publishers, and brands.
 */

export type OrganisationType =
  | "production_house"
  | "studio"
  | "agency"
  | "publisher"
  | "creator_business"
  | "brand";

export interface OrganisationRecord {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly organisationType: OrganisationType;
  readonly headquartersLabel: string | null;
  readonly focusSummary: string;
}
