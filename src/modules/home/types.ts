import type {
  AvailabilityStatus,
  ProjectReleaseStatus,
  ProjectVisibility,
} from "@/lib/supabase/database.types";
import type { OpportunityRecord } from "@/modules/opportunities";
import type { PeopleDirectoryRecord } from "@/modules/people/queries";
import type { ProjectMedium, ProjectRecord } from "@/modules/projects";
import type { LiveCreditRecord } from "@/modules/projects/queries";

export interface HomeOwnProfileSummary {
  readonly id: string;
  readonly handle: string;
  readonly displayName: string;
  readonly headline: string;
  readonly primaryDiscipline: string;
  readonly availability: AvailabilityStatus;
  readonly avatarUrl: string | null;
}

export interface HomeSlateSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly focusLabel: string;
  readonly shareMode: "unlisted" | "public";
  readonly updatedAt: string;
}

export interface HomeOwnProjectSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly medium: ProjectMedium;
  readonly releaseYear: number;
  readonly releaseStatus: ProjectReleaseStatus;
  readonly visibility: ProjectVisibility;
  readonly artworkUrl: string;
  readonly roleTitle: string | null;
  readonly updatedAt: string;
}

export interface HomeAttentionItem {
  readonly id: string;
  readonly kind: "invitation" | "credit_request" | "notification";
  readonly title: string;
  readonly detail: string;
  readonly href: string;
  readonly createdAt: string;
}

export interface SignedInHomeDataset {
  readonly userId: string;
  readonly email: string | null;
  readonly fallbackDisplayName: string;
  readonly profile: HomeOwnProfileSummary | null;
  readonly slates: readonly HomeSlateSummary[];
  readonly ownProjects: readonly HomeOwnProjectSummary[];
  readonly slateCreditOptions: readonly {
    readonly credit: LiveCreditRecord;
    readonly project: ProjectRecord;
  }[];
  readonly activeCreditsCount: number;
  readonly attentionItems: readonly HomeAttentionItem[];
  readonly unreadNotificationsCount: number;
  readonly discoverPeople: readonly PeopleDirectoryRecord[];
  readonly discoverProjects: readonly ProjectRecord[];
  readonly openOpportunities: readonly OpportunityRecord[];
}
