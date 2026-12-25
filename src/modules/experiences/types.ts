export type ExperienceCategory =
  | "art_craft"
  | "food_beverage"
  | "culture_learning"
  | "personal_growth"
  | "community_networking"
  | "lifestyle";

export type ExperienceFormat = "offline" | "online" | "hybrid";
export type ExperiencePricingKind = "free" | "host_managed";
export type ExperienceVisibility = "public";
export type ExperienceStatus = "draft" | "published" | "cancelled" | "completed";
export type ExperienceBookingStatus =
  | "confirmed"
  | "cancelled_by_participant"
  | "cancelled_by_host";

export interface ExperienceHostSummary {
  readonly kind: "person" | "organisation";
  readonly id: string;
  readonly name: string;
  readonly slugOrHandle: string;
  readonly subtitle: string;
  readonly avatarUrl: string | null;
}

export interface ExperienceSummaryRecord {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly category: ExperienceCategory;
  readonly coverUrl: string | null;
  readonly host: ExperienceHostSummary;
  readonly startsAt: string | null;
  readonly durationMinutes: number | null;
  readonly timezone: string;
  readonly format: ExperienceFormat;
  readonly cityLabel: string;
  readonly publicLocationSummary: string;
  readonly capacity: number | null;
  readonly confirmedCount: number;
  readonly pricingKind: ExperiencePricingKind;
  readonly priceDisplay: string;
  readonly requirements: string;
  readonly cancellationPolicy: string;
  readonly status: ExperienceStatus;
}

export interface ExperiencePrivateAccessDetails {
  readonly venueAddress: string;
  readonly onlineJoiningUrl: string;
  readonly accessNotes: string;
}

export interface ExperienceDetailDataset {
  readonly experience: ExperienceSummaryRecord;
  readonly privateAccess: ExperiencePrivateAccessDetails | null;
  readonly isHost: boolean;
  readonly isPast: boolean;
  readonly viewerBookingId: string | null;
  readonly viewerBookingStatus: ExperienceBookingStatus | null;
  readonly schemaMissing: boolean;
  readonly errorMessage: string | null;
}

export interface ExperiencesDirectoryDataset {
  readonly source: "supabase" | "unconfigured";
  readonly schemaMissing: boolean;
  readonly errorMessage: string | null;
  readonly experiences: readonly ExperienceSummaryRecord[];
}

export interface HostEligibleOrganisation {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly memberRole: "owner" | "admin" | "project_manager";
}

export interface ExperienceParticipantRecord {
  readonly bookingId: string;
  readonly displayName: string;
  readonly handle: string | null;
  readonly status: ExperienceBookingStatus;
  readonly note: string;
  readonly createdAt: string;
}

export interface HostedExperiencesDataset {
  readonly authenticated: boolean;
  readonly profileCompleted: boolean;
  readonly eligibleOrganisations: readonly HostEligibleOrganisation[];
  readonly experiences: readonly ExperienceSummaryRecord[];
  readonly schemaMissing: boolean;
  readonly errorMessage: string | null;
}

export type MyExperienceBucket =
  | "upcoming"
  | "past"
  | "cancelled"
  | "needs_attention";

export interface MyExperienceBookingItem {
  readonly bookingId: string;
  readonly bookingStatus: ExperienceBookingStatus | "unknown";
  readonly note: string;
  readonly bookedAt: string;
  readonly bucket: MyExperienceBucket;
  readonly experience: ExperienceSummaryRecord;
  readonly privateAccess: ExperiencePrivateAccessDetails | null;
}

export interface MyExperiencesDataset {
  readonly authenticated: boolean;
  readonly upcoming: readonly MyExperienceBookingItem[];
  readonly past: readonly MyExperienceBookingItem[];
  readonly cancelled: readonly MyExperienceBookingItem[];
  readonly needsAttention: readonly MyExperienceBookingItem[];
  readonly schemaMissing: boolean;
  readonly errorMessage: string | null;
}
