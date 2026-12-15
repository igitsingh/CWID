/**
 * Domain contracts for People in CWID.
 * Professionals are indexed by craft disciplines and credited projects—never follower counts.
 */

export type CraftCategory =
  | "direction"
  | "cinematography"
  | "editing"
  | "design"
  | "animation"
  | "photography"
  | "writing"
  | "production"
  | "sound"
  | "creator_publishing"
  | "management";

export type AvailabilityStatus = "open_to_work" | "selective" | "booked" | "unspecified";

export interface ExperienceItem {
  readonly id: string;
  readonly roleTitle: string;
  readonly organisationName: string;
  readonly organisationSlug: string | null;
  readonly periodLabel: string;
  readonly summary: string;
}

export interface PortfolioLink {
  readonly label: string;
  readonly urlLabel: string;
}

export interface PersonProfile {
  readonly id: string;
  readonly handle: string;
  readonly displayName: string;
  readonly headline: string;
  readonly primaryDiscipline: string;
  readonly secondaryDisciplines: readonly string[];
  readonly craftCategories: readonly CraftCategory[];
  readonly locationLabel: string;
  readonly statement: string;
  readonly availability: AvailabilityStatus;
  readonly avatarUrl: string;
  readonly skills: readonly string[];
  readonly experience: readonly ExperienceItem[];
  readonly portfolioLinks: readonly PortfolioLink[];
}
