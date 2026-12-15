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

export interface PersonProfile {
  readonly id: string;
  readonly handle: string;
  readonly displayName: string;
  readonly primaryDiscipline: string;
  readonly craftCategories: readonly CraftCategory[];
  readonly locationLabel: string | null;
  readonly statement: string;
  readonly availability: AvailabilityStatus;
}
