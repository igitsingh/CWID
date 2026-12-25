import type { AvailabilityStatus } from "@/modules/people";
import type { OrganisationType } from "@/modules/organisations";
import type { ProjectMedium } from "@/modules/projects";
import type { EngagementFormat } from "@/modules/opportunities";
import type { VisibilityLevel } from "@/lib/supabase/database.types";

export const VISIBILITY_LABELS: Record<VisibilityLevel, string> = {
  public: "Public — Discoverable in People & Search",
  network_only: "Network only — Visible to accepted connections",
  private: "Private — Hidden from public directories",
};

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  open_to_work: "Open to work",
  selective: "Selective availability",
  booked: "Currently booked",
  unspecified: "Availability unspecified",
};

export const PROJECT_MEDIUM_LABELS: Record<ProjectMedium, string> = {
  film: "Film",
  documentary: "Documentary",
  advertisement: "Advertisement",
  brand_film: "Brand Film",
  digital_series: "Digital Series",
  youtube_production: "YouTube Production",
  podcast: "Podcast",
  photography_campaign: "Photography Campaign",
  publication: "Publication",
  other: "Other Creative Work",
};

export const ORGANISATION_TYPE_LABELS: Record<OrganisationType, string> = {
  production_house: "Production House",
  studio: "Studio",
  agency: "Creative Agency",
  publisher: "Publisher",
  creator_business: "Creator-Led Business",
  brand: "Brand",
};

export const ENGAGEMENT_FORMAT_LABELS: Record<EngagementFormat, string> = {
  freelance_gig: "Freelance Gig",
  project_commission: "Project Commission",
  retainer: "Retainer",
  full_time_employment: "Full-Time Employment",
  production_crew_call: "Production Crew Call",
  creator_collaboration: "Creator Collaboration",
};

export const EXPERIENCE_CATEGORY_LABELS = {
  art_craft: "Art & Craft",
  food_beverage: "Food & Beverage",
  culture_learning: "Culture & Learning",
  personal_growth: "Personal Growth",
  community_networking: "Community & Networking",
  lifestyle: "Lifestyle",
} as const;

export const EXPERIENCE_FORMAT_LABELS = {
  offline: "In-Person",
  online: "Online",
  hybrid: "Hybrid",
} as const;

export const EXPERIENCE_PRICING_LABELS = {
  free: "Free RSVP",
  host_managed: "Host-managed payment",
} as const;
