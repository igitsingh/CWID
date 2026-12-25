/**
 * Maintained PostgreSQL & Supabase TypeScript schema definitions for WIP.
 * Synchronized with migrations 202612150001 through 202612150006.
 * Replace or regenerate via `supabase gen types typescript` once linked to a live Supabase project.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type VisibilityLevel = "public" | "network_only" | "private";
export type ProjectVisibility = "public" | "unlisted" | "confidential";
export type AvailabilityStatus = "open_to_work" | "selective" | "booked" | "unspecified";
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
export type OrganisationMemberRole = "owner" | "admin" | "recruiter" | "project_manager" | "viewer";
export type OrganisationMemberStatus = "invited" | "active" | "suspended" | "removed";
export type ProjectReleaseStatus = "in_production" | "post_production" | "released" | "archived";
export type ProjectOrgRelationship =
  | "client"
  | "commissioning_agency"
  | "production_company"
  | "post_production_studio"
  | "distribution_partner"
  | "other";
export type OrgConfirmationStatus = "proposed" | "confirmed" | "declined";
export type ProjectAssetKind = "artwork" | "still" | "document" | "script_brief";
export type CreditStatus = "proposed" | "claimed" | "accepted" | "confirmed" | "disputed" | "withdrawn";
export type ConfirmationType = "contributor_acceptance" | "creator_confirmation" | "organisation_confirmation";
export type ConfirmationDecision = "confirmed" | "declined";
export type DisputeStatus = "open" | "under_review" | "resolved_upheld" | "resolved_amended" | "dismissed";
export type CompensationArrangement =
  | "paid_commission"
  | "salaried_staff"
  | "revenue_share"
  | "pro_bono_collaborative"
  | "undisclosed";
export type InvitationStatus = "pending" | "accepted" | "rejected" | "expired" | "cancelled";
export type InvitationEventType = "created" | "sent" | "resent" | "accepted" | "rejected" | "expired" | "cancelled";
export type EngagementFormat =
  | "freelance_gig"
  | "full_time_employment"
  | "retainer"
  | "project_commission"
  | "production_crew_call"
  | "creator_collaboration";
export type CompensationKind = "paid" | "unpaid_collaboration";
export type LocationModel = "on_site" | "hybrid" | "remote";
export type OpportunityStatus = "draft" | "open" | "closed" | "archived";
export type ApplicationStatus = "submitted" | "shortlisted" | "declined" | "withdrawn";
export type ConnectionStatus = "pending" | "accepted" | "declined" | "blocked";
export type ConversationContextKind = "project" | "credit_review" | "opportunity" | "direct";
export type ConversationMemberRole = "participant" | "moderator";
export type NotificationCategory =
  | "credit_invitation"
  | "credit_amendment_request"
  | "credit_dispute"
  | "project_published"
  | "opportunity_response"
  | "message_received"
  | "verification_update"
  | "system_notice";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected" | "revoked";
export type VerificationSubjectKind = "profile" | "organisation" | "credit";
export type ReportStatus = "open" | "investigating" | "resolved" | "dismissed";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          handle: string;
          display_name: string;
          headline: string;
          statement: string;
          availability: AvailabilityStatus;
          visibility: VisibilityLevel;
          avatar_storage_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          handle: string;
          display_name: string;
          headline?: string;
          statement?: string;
          availability?: AvailabilityStatus;
          visibility?: VisibilityLevel;
          avatar_storage_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          handle?: string;
          display_name?: string;
          headline?: string;
          statement?: string;
          availability?: AvailabilityStatus;
          visibility?: VisibilityLevel;
          avatar_storage_path?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      professional_roles: {
        Row: {
          id: string;
          slug: string;
          name: string;
          category: CraftCategory;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          category: CraftCategory;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          category?: CraftCategory;
        };
        Relationships: [];
      };
      profile_roles: {
        Row: {
          id: string;
          profile_id: string;
          role_id: string;
          is_primary: boolean;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          role_id: string;
          is_primary?: boolean;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          is_primary?: boolean;
          display_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profile_roles_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_roles_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "professional_roles";
            referencedColumns: ["id"];
          },
        ];
      };
      skills: {
        Row: {
          id: string;
          slug: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
        };
        Relationships: [];
      };
      profile_skills: {
        Row: {
          id: string;
          profile_id: string;
          skill_id: string;
          proficiency_note: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          skill_id: string;
          proficiency_note?: string;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          proficiency_note?: string;
          display_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profile_skills_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_skills_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_locations: {
        Row: {
          id: string;
          profile_id: string;
          city: string;
          region: string;
          country_code: string | null;
          label: string;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          city?: string;
          region?: string;
          country_code?: string | null;
          label: string;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          city?: string;
          region?: string;
          country_code?: string | null;
          label?: string;
          is_primary?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "profile_locations_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_links: {
        Row: {
          id: string;
          profile_id: string;
          label: string;
          url: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          label: string;
          url: string;
          display_order?: number;
          created_at?: string;
        };
        Update: {
          label?: string;
          url?: string;
          display_order?: number;
        };
        Relationships: [];
      };
      profile_experience: {
        Row: {
          id: string;
          profile_id: string;
          organisation_id: string | null;
          organisation_name: string;
          role_title: string;
          period_label: string;
          start_date: string | null;
          end_date: string | null;
          summary: string;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          organisation_id?: string | null;
          organisation_name: string;
          role_title: string;
          period_label: string;
          start_date?: string | null;
          end_date?: string | null;
          summary?: string;
          display_order?: number;
        };
        Update: {
          organisation_id?: string | null;
          organisation_name?: string;
          role_title?: string;
          period_label?: string;
          start_date?: string | null;
          end_date?: string | null;
          summary?: string;
          display_order?: number;
        };
        Relationships: [];
      };
      organisation_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
        };
        Update: {
          slug?: string;
          name?: string;
        };
        Relationships: [];
      };
      organisations: {
        Row: {
          id: string;
          slug: string;
          name: string;
          category_id: string;
          focus_summary: string;
          description: string;
          website_url: string | null;
          logo_storage_path: string | null;
          visibility: VisibilityLevel;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          category_id: string;
          focus_summary?: string;
          description?: string;
          website_url?: string | null;
          logo_storage_path?: string | null;
          visibility?: VisibilityLevel;
          created_by: string;
        };
        Update: {
          name?: string;
          category_id?: string;
          focus_summary?: string;
          description?: string;
          website_url?: string | null;
          logo_storage_path?: string | null;
          visibility?: VisibilityLevel;
        };
        Relationships: [];
      };
      organisation_members: {
        Row: {
          id: string;
          organisation_id: string;
          profile_id: string;
          member_role: OrganisationMemberRole;
          title: string;
          department: string;
          status: OrganisationMemberStatus;
          invited_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          profile_id: string;
          member_role?: OrganisationMemberRole;
          title?: string;
          department?: string;
          status?: OrganisationMemberStatus;
          invited_by?: string | null;
        };
        Update: {
          member_role?: OrganisationMemberRole;
          title?: string;
          department?: string;
          status?: OrganisationMemberStatus;
        };
        Relationships: [];
      };
      organisation_locations: {
        Row: {
          id: string;
          organisation_id: string;
          city: string;
          region: string;
          country_code: string | null;
          label: string;
          is_headquarters: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          city?: string;
          region?: string;
          country_code?: string | null;
          label: string;
          is_headquarters?: boolean;
        };
        Update: {
          city?: string;
          region?: string;
          country_code?: string | null;
          label?: string;
          is_headquarters?: boolean;
        };
        Relationships: [];
      };
      organisation_verifications: {
        Row: {
          id: string;
          organisation_id: string;
          verification_status: VerificationStatus;
          verification_scope: string;
          verified_by: string | null;
          verified_at: string | null;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organisation_id: string;
          verification_status?: VerificationStatus;
          verification_scope?: string;
          verified_by?: string | null;
          verified_at?: string | null;
          notes?: string;
        };
        Update: {
          verification_status?: VerificationStatus;
          verification_scope?: string;
          notes?: string;
        };
        Relationships: [];
      };
      project_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
        };
        Update: {
          slug?: string;
          name?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          slug: string;
          title: string;
          normalized_title_key: string;
          category_id: string;
          release_year: number;
          release_status: ProjectReleaseStatus;
          visibility: ProjectVisibility;
          logline: string;
          description: string;
          runtime_or_format: string;
          artwork_storage_path: string | null;
          created_by: string;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          category_id: string;
          release_year: number;
          release_status?: ProjectReleaseStatus;
          visibility?: ProjectVisibility;
          logline?: string;
          description?: string;
          runtime_or_format?: string;
          artwork_storage_path?: string | null;
          created_by: string;
          deleted_at?: string | null;
        };
        Update: {
          title?: string;
          category_id?: string;
          release_year?: number;
          release_status?: ProjectReleaseStatus;
          visibility?: ProjectVisibility;
          logline?: string;
          description?: string;
          runtime_or_format?: string;
          artwork_storage_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      project_organisations: {
        Row: {
          id: string;
          project_id: string;
          organisation_id: string;
          relationship_type: ProjectOrgRelationship;
          confirmation_status: OrgConfirmationStatus;
          proposed_by: string;
          confirmed_by: string | null;
          confirmed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          organisation_id: string;
          relationship_type: ProjectOrgRelationship;
          confirmation_status?: OrgConfirmationStatus;
          proposed_by: string;
          confirmed_by?: string | null;
          confirmed_at?: string | null;
        };
        Update: {
          confirmation_status?: OrgConfirmationStatus;
          confirmed_by?: string | null;
          confirmed_at?: string | null;
        };
        Relationships: [];
      };
      project_assets: {
        Row: {
          id: string;
          project_id: string;
          uploaded_by: string;
          asset_kind: ProjectAssetKind;
          visibility: VisibilityLevel;
          bucket_id: "project-artwork" | "project-documents";
          storage_path: string;
          title: string;
          mime_type: string;
          byte_size: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          uploaded_by: string;
          asset_kind: ProjectAssetKind;
          visibility?: VisibilityLevel;
          bucket_id: "project-artwork" | "project-documents";
          storage_path: string;
          title?: string;
          mime_type?: string;
          byte_size?: number | null;
        };
        Update: {
          visibility?: VisibilityLevel;
          title?: string;
        };
        Relationships: [];
      };
      project_links: {
        Row: {
          id: string;
          project_id: string;
          label: string;
          url: string;
          visibility: VisibilityLevel;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          label: string;
          url: string;
          visibility?: VisibilityLevel;
          display_order?: number;
        };
        Update: {
          label?: string;
          url?: string;
          visibility?: VisibilityLevel;
          display_order?: number;
        };
        Relationships: [];
      };
      project_credits: {
        Row: {
          id: string;
          project_id: string;
          contributor_id: string | null;
          proposed_by: string;
          role_id: string | null;
          role_title: string;
          department: string;
          contribution_note: string;
          status: CreditStatus;
          visibility: VisibilityLevel;
          is_confidential: boolean;
          locked_at: string | null;
          withdrawn_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          contributor_id?: string | null;
          proposed_by: string;
          role_id?: string | null;
          role_title: string;
          department: string;
          contribution_note?: string;
          status?: CreditStatus;
          visibility?: VisibilityLevel;
          is_confidential?: boolean;
        };
        Update: {
          role_id?: string | null;
          role_title?: string;
          department?: string;
          contribution_note?: string;
          status?: CreditStatus;
          visibility?: VisibilityLevel;
          is_confidential?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "project_credits_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_credits_contributor_id_fkey";
            columns: ["contributor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      credit_confirmations: {
        Row: {
          id: string;
          credit_id: string;
          confirmation_type: ConfirmationType;
          confirmed_by_profile_id: string;
          organisation_id: string | null;
          decision: ConfirmationDecision;
          note: string;
          confirmed_at: string;
        };
        Insert: {
          id?: string;
          credit_id: string;
          confirmation_type: ConfirmationType;
          confirmed_by_profile_id: string;
          organisation_id?: string | null;
          decision: ConfirmationDecision;
          note?: string;
        };
        Update: never;
        Relationships: [];
      };
      credit_disputes: {
        Row: {
          id: string;
          credit_id: string;
          opened_by: string;
          reason: string;
          status: DisputeStatus;
          resolution_note: string;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          credit_id: string;
          opened_by: string;
          reason: string;
          status?: DisputeStatus;
        };
        Update: {
          status?: DisputeStatus;
          resolution_note?: string;
          resolved_by?: string | null;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      credit_compensation: {
        Row: {
          id: string;
          credit_id: string;
          contributor_id: string;
          is_disclosed: boolean;
          arrangement: CompensationArrangement;
          currency_code: string | null;
          amount_min_cents: number | null;
          amount_max_cents: number | null;
          rate_unit: string;
          visibility: VisibilityLevel;
          is_independently_verified: boolean;
          verification_note: string | null;
          private_note: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          credit_id: string;
          contributor_id: string;
          is_disclosed?: boolean;
          arrangement?: CompensationArrangement;
          currency_code?: string | null;
          amount_min_cents?: number | null;
          amount_max_cents?: number | null;
          rate_unit?: string;
          visibility?: VisibilityLevel;
          private_note?: string;
        };
        Update: {
          is_disclosed?: boolean;
          arrangement?: CompensationArrangement;
          currency_code?: string | null;
          amount_min_cents?: number | null;
          amount_max_cents?: number | null;
          rate_unit?: string;
          visibility?: VisibilityLevel;
          private_note?: string;
        };
        Relationships: [];
      };
      credit_history: {
        Row: {
          id: string;
          credit_id: string;
          actor_id: string | null;
          event_type: string;
          previous_status: CreditStatus | null;
          new_status: CreditStatus;
          previous_role_title: string | null;
          new_role_title: string;
          previous_contribution_note: string | null;
          new_contribution_note: string;
          reason: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      project_invitations: {
        Row: {
          id: string;
          project_id: string;
          invited_by: string;
          invitee_profile_id: string | null;
          invitee_email: string;
          role_title: string;
          department: string;
          token_hash: string;
          status: InvitationStatus;
          expires_at: string;
          accepted_at: string | null;
          rejected_at: string | null;
          cancelled_at: string | null;
          credit_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      invitation_events: {
        Row: {
          id: string;
          invitation_id: string;
          actor_id: string | null;
          event_type: InvitationEventType;
          note: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      portfolio_sections: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string;
          display_order: number;
          is_visible: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description?: string;
          display_order?: number;
          is_visible?: boolean;
        };
        Update: {
          title?: string;
          description?: string;
          display_order?: number;
          is_visible?: boolean;
        };
        Relationships: [];
      };
      portfolio_entries: {
        Row: {
          id: string;
          owner_id: string;
          section_id: string | null;
          project_id: string;
          credit_id: string;
          custom_heading: string;
          curator_commentary: string;
          display_order: number;
          is_visible: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          section_id?: string | null;
          project_id: string;
          credit_id: string;
          custom_heading: string;
          curator_commentary?: string;
          display_order?: number;
          is_visible?: boolean;
        };
        Update: {
          section_id?: string | null;
          custom_heading?: string;
          curator_commentary?: string;
          display_order?: number;
          is_visible?: boolean;
        };
        Relationships: [];
      };
      profile_slates: {
        Row: {
          id: string;
          owner_id: string;
          slug: string;
          title: string;
          focus_label: string;
          pitch_note: string;
          share_mode: "unlisted" | "public";
          is_active: boolean;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          slug: string;
          title: string;
          focus_label?: string;
          pitch_note?: string;
          share_mode?: "unlisted" | "public";
          is_active?: boolean;
          display_order?: number;
        };
        Update: {
          slug?: string;
          title?: string;
          focus_label?: string;
          pitch_note?: string;
          share_mode?: "unlisted" | "public";
          is_active?: boolean;
          display_order?: number;
        };
        Relationships: [];
      };
      profile_slate_items: {
        Row: {
          id: string;
          slate_id: string;
          owner_id: string;
          project_id: string;
          credit_id: string;
          custom_note: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slate_id: string;
          owner_id: string;
          project_id: string;
          credit_id: string;
          custom_note?: string;
          display_order?: number;
        };
        Update: {
          custom_note?: string;
          display_order?: number;
        };
        Relationships: [];
      };
      opportunities: {
        Row: {
          id: string;
          slug: string;
          title: string;
          issuer_kind: "organisation" | "person";
          issuer_organisation_id: string | null;
          issuer_profile_id: string | null;
          created_by: string;
          engagement_format: EngagementFormat;
          compensation_kind: CompensationKind;
          compensation_summary: string;
          location_model: LocationModel;
          location_label: string;
          timeline_window: string;
          scope_summary: string;
          application_deadline: string;
          status: OpportunityStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          issuer_kind: "organisation" | "person";
          issuer_organisation_id?: string | null;
          issuer_profile_id?: string | null;
          created_by: string;
          engagement_format: EngagementFormat;
          compensation_kind: CompensationKind;
          compensation_summary: string;
          location_model: LocationModel;
          location_label: string;
          timeline_window?: string;
          scope_summary: string;
          application_deadline: string;
          status?: OpportunityStatus;
        };
        Update: {
          title?: string;
          compensation_summary?: string;
          location_model?: LocationModel;
          location_label?: string;
          timeline_window?: string;
          scope_summary?: string;
          application_deadline?: string;
          status?: OpportunityStatus;
        };
        Relationships: [];
      };
      opportunity_roles: {
        Row: {
          id: string;
          opportunity_id: string;
          role_id: string | null;
          role_title: string;
        };
        Insert: {
          id?: string;
          opportunity_id: string;
          role_id?: string | null;
          role_title: string;
        };
        Update: {
          role_id?: string | null;
          role_title?: string;
        };
        Relationships: [];
      };
      opportunity_skills: {
        Row: {
          id: string;
          opportunity_id: string;
          skill_id: string;
          is_required: boolean;
        };
        Insert: {
          id?: string;
          opportunity_id: string;
          skill_id: string;
          is_required?: boolean;
        };
        Update: {
          is_required?: boolean;
        };
        Relationships: [];
      };
      opportunity_applications: {
        Row: {
          id: string;
          opportunity_id: string;
          applicant_id: string;
          portfolio_entry_id: string | null;
          cover_note: string;
          status: ApplicationStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          opportunity_id: string;
          applicant_id: string;
          portfolio_entry_id?: string | null;
          cover_note: string;
          status?: ApplicationStatus;
        };
        Update: {
          portfolio_entry_id?: string | null;
          cover_note?: string;
          status?: ApplicationStatus;
        };
        Relationships: [];
      };
      opportunity_saves: {
        Row: {
          id: string;
          opportunity_id: string;
          profile_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          opportunity_id: string;
          profile_id: string;
        };
        Update: never;
        Relationships: [];
      };
      connections: {
        Row: {
          id: string;
          requester_id: string;
          recipient_id: string;
          status: ConnectionStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          requester_id: string;
          recipient_id: string;
          status?: ConnectionStatus;
        };
        Update: {
          status?: ConnectionStatus;
        };
        Relationships: [];
      };
      follows: {
        Row: {
          id: string;
          follower_id: string;
          target_kind: "profile" | "organisation";
          target_profile_id: string | null;
          target_organisation_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          follower_id: string;
          target_kind: "profile" | "organisation";
          target_profile_id?: string | null;
          target_organisation_id?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      recommendations: {
        Row: {
          id: string;
          author_id: string;
          recipient_id: string;
          project_id: string | null;
          body: string;
          visibility: VisibilityLevel;
          is_accepted_by_recipient: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          recipient_id: string;
          project_id?: string | null;
          body: string;
          visibility?: VisibilityLevel;
        };
        Update: {
          body?: string;
          visibility?: VisibilityLevel;
          is_accepted_by_recipient?: boolean;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          context_kind: ConversationContextKind;
          project_id: string | null;
          opportunity_id: string | null;
          subject: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          context_kind?: ConversationContextKind;
          project_id?: string | null;
          opportunity_id?: string | null;
          subject: string;
          created_by: string;
        };
        Update: {
          subject?: string;
        };
        Relationships: [];
      };
      conversation_members: {
        Row: {
          id: string;
          conversation_id: string;
          profile_id: string;
          member_role: ConversationMemberRole;
          last_read_at: string | null;
          joined_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          profile_id: string;
          member_role?: ConversationMemberRole;
        };
        Update: {
          last_read_at?: string | null;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          body: string;
          edited_at: string | null;
          deleted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          body: string;
        };
        Update: {
          body?: string;
          edited_at?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          category: NotificationCategory;
          title: string;
          detail: string;
          target_kind: string;
          target_id: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_id: string;
          category: NotificationCategory;
          title: string;
          detail?: string;
          target_kind?: string;
          target_id?: string | null;
        };
        Update: {
          read_at?: string | null;
        };
        Relationships: [];
      };
      verification_cases: {
        Row: {
          id: string;
          subject_kind: VerificationSubjectKind;
          subject_profile_id: string | null;
          subject_organisation_id: string | null;
          subject_credit_id: string | null;
          requested_by: string;
          status: VerificationStatus;
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subject_kind: VerificationSubjectKind;
          subject_profile_id?: string | null;
          subject_organisation_id?: string | null;
          subject_credit_id?: string | null;
          requested_by: string;
          notes?: string;
        };
        Update: {
          notes?: string;
        };
        Relationships: [];
      };
      verification_evidence: {
        Row: {
          id: string;
          case_id: string;
          uploaded_by: string;
          evidence_type: string;
          bucket_id: "verification-evidence";
          storage_path: string;
          description: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          case_id: string;
          uploaded_by: string;
          evidence_type: string;
          bucket_id?: "verification-evidence";
          storage_path: string;
          description?: string;
        };
        Update: never;
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string;
          target_kind: "profile" | "organisation" | "project" | "credit" | "opportunity" | "message" | "experience";
          target_id: string;
          reason: string;
          details: string;
          status: ReportStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          target_kind: "profile" | "organisation" | "project" | "credit" | "opportunity" | "message" | "experience";
          target_id: string;
          reason: string;
          details?: string;
        };
        Update: never;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_table: string;
          entity_id: string;
          summary: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      admin_actions: {
        Row: {
          id: string;
          admin_user_id: string;
          report_id: string | null;
          case_id: string | null;
          action_type: string;
          rationale: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      experiences: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string;
          category: string;
          cover_storage_path: string;
          host_kind: string;
          host_profile_id: string | null;
          host_organisation_id: string | null;
          created_by: string;
          starts_at: string | null;
          duration_minutes: number | null;
          timezone: string;
          format: string;
          city_label: string;
          public_location_summary: string;
          capacity: number | null;
          pricing_kind: string;
          price_display: string;
          requirements: string;
          cancellation_policy: string;
          visibility: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description: string;
          category: string;
          cover_storage_path?: string;
          host_kind: string;
          host_profile_id?: string | null;
          host_organisation_id?: string | null;
          created_by: string;
          starts_at?: string | null;
          duration_minutes?: number | null;
          timezone?: string;
          format: string;
          city_label?: string;
          public_location_summary?: string;
          capacity?: number | null;
          pricing_kind?: string;
          price_display?: string;
          requirements?: string;
          cancellation_policy?: string;
          visibility?: string;
          status?: string;
        };
        Update: Partial<{
          title: string;
          description: string;
          category: string;
          cover_storage_path: string;
          starts_at: string | null;
          duration_minutes: number | null;
          timezone: string;
          format: string;
          city_label: string;
          public_location_summary: string;
          capacity: number | null;
          pricing_kind: string;
          price_display: string;
          requirements: string;
          cancellation_policy: string;
          status: string;
        }>;
        Relationships: [];
      };
      experience_access_details: {
        Row: {
          experience_id: string;
          venue_address: string;
          online_joining_url: string;
          access_notes: string;
          updated_at: string;
        };
        Insert: {
          experience_id: string;
          venue_address?: string;
          online_joining_url?: string;
          access_notes?: string;
        };
        Update: Partial<{
          venue_address: string;
          online_joining_url: string;
          access_notes: string;
        }>;
        Relationships: [];
      };
      experience_bookings: {
        Row: {
          id: string;
          experience_id: string;
          participant_id: string;
          status: string;
          note: string;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      public_project_credits: {
        Row: {
          id: string;
          project_id: string;
          contributor_id: string | null;
          role_id: string | null;
          role_title: string;
          department: string;
          contribution_note: string;
          status: CreditStatus;
          is_displayable_as_confirmed: boolean;
          visibility: VisibilityLevel;
          locked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      create_project_invitation: {
        Args: {
          p_project_id: string;
          p_invitee_email: string;
          p_role_title: string;
          p_department: string;
          p_raw_token: string;
          p_expires_in_hours?: number;
        };
        Returns: string;
      };
      accept_project_invitation: {
        Args: {
          p_raw_token: string;
          p_contribution_note?: string;
        };
        Returns: string;
      };
      reject_project_invitation: {
        Args: {
          p_raw_token: string;
          p_reason?: string;
        };
        Returns: string;
      };
      cancel_project_invitation: {
        Args: {
          p_invitation_id: string;
          p_reason?: string;
        };
        Returns: string;
      };
      find_potential_duplicate_projects: {
        Args: {
          p_title: string;
          p_release_year: number;
        };
        Returns: {
          id: string;
          slug: string;
          title: string;
          release_year: number;
        }[];
      };
      complete_wip_onboarding: {
        Args: {
          p_handle: string;
          p_display_name: string;
          p_headline: string;
          p_availability: AvailabilityStatus;
          p_role_id: string;
          p_location_city?: string;
          p_location_label?: string;
        };
        Returns: string;
      };
      transfer_organisation_ownership: {
        Args: {
          p_organisation_id: string;
          p_new_owner_profile_id: string;
        };
        Returns: string;
      };
      manage_dispute_asset_suspension: {
        Args: {
          p_dispute_id: string;
          p_suspend: boolean;
          p_reason?: string;
        };
        Returns: string;
      };
      is_experience_host: {
        Args: {
          p_experience_id: string;
          p_uid: string;
        };
        Returns: boolean;
      };
      reserve_experience_spot: {
        Args: {
          p_experience_id: string;
          p_note?: string;
        };
        Returns: string;
      };
      cancel_experience_booking: {
        Args: {
          p_booking_id: string;
        };
        Returns: string;
      };
      cancel_experience: {
        Args: {
          p_experience_id: string;
          p_reason?: string;
        };
        Returns: number;
      };
      get_experience_participants: {
        Args: {
          p_experience_id: string;
        };
        Returns: {
          booking_id: string;
          display_name: string;
          handle: string | null;
          status: string;
          note: string;
          created_at: string;
        }[];
      };
      host_cancel_experience_booking: {
        Args: {
          p_booking_id: string;
          p_reason?: string;
        };
        Returns: string;
      };
      get_experience_confirmed_counts: {
        Args: {
          p_experience_ids: string[];
        };
        Returns: {
          experience_id: string;
          confirmed_count: number;
        }[];
      };
    };
    Enums: {
      visibility_level: VisibilityLevel;
      project_visibility: ProjectVisibility;
      availability_status: AvailabilityStatus;
      craft_category: CraftCategory;
      organisation_member_role: OrganisationMemberRole;
      organisation_member_status: OrganisationMemberStatus;
      project_release_status: ProjectReleaseStatus;
      project_org_relationship: ProjectOrgRelationship;
      org_confirmation_status: OrgConfirmationStatus;
      project_asset_kind: ProjectAssetKind;
      credit_status: CreditStatus;
      confirmation_type: ConfirmationType;
      confirmation_decision: ConfirmationDecision;
      dispute_status: DisputeStatus;
      compensation_arrangement: CompensationArrangement;
      invitation_status: InvitationStatus;
      invitation_event_type: InvitationEventType;
      engagement_format: EngagementFormat;
      compensation_kind: CompensationKind;
      location_model: LocationModel;
      opportunity_status: OpportunityStatus;
      application_status: ApplicationStatus;
      connection_status: ConnectionStatus;
      conversation_context_kind: ConversationContextKind;
      conversation_member_role: ConversationMemberRole;
      notification_category: NotificationCategory;
      verification_status: VerificationStatus;
      verification_subject_kind: VerificationSubjectKind;
      report_status: ReportStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
