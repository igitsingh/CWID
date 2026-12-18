-- CWID Migration 0001: Extensions, Enum Types, and Shared Utility Functions

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA extensions;

-- Visibility & Availability
CREATE TYPE public.visibility_level AS ENUM ('public', 'network_only', 'private');
CREATE TYPE public.project_visibility AS ENUM ('public', 'unlisted', 'confidential');
CREATE TYPE public.availability_status AS ENUM ('open_to_work', 'selective', 'booked', 'unspecified');

-- Disciplines & Organisations
CREATE TYPE public.craft_category AS ENUM (
  'direction',
  'cinematography',
  'editing',
  'design',
  'animation',
  'photography',
  'writing',
  'production',
  'sound',
  'creator_publishing',
  'management'
);

CREATE TYPE public.organisation_member_role AS ENUM (
  'owner',
  'admin',
  'recruiter',
  'project_manager',
  'viewer'
);

CREATE TYPE public.organisation_member_status AS ENUM (
  'invited',
  'active',
  'suspended',
  'removed'
);

-- Projects & Credits
CREATE TYPE public.project_release_status AS ENUM (
  'in_production',
  'post_production',
  'released',
  'archived'
);

CREATE TYPE public.project_org_relationship AS ENUM (
  'client',
  'commissioning_agency',
  'production_company',
  'post_production_studio',
  'distribution_partner',
  'other'
);

CREATE TYPE public.org_confirmation_status AS ENUM (
  'proposed',
  'confirmed',
  'declined'
);

CREATE TYPE public.project_asset_kind AS ENUM (
  'artwork',
  'still',
  'document',
  'script_brief'
);

CREATE TYPE public.credit_status AS ENUM (
  'proposed',
  'claimed',
  'accepted',
  'confirmed',
  'disputed',
  'withdrawn'
);

CREATE TYPE public.confirmation_type AS ENUM (
  'contributor_acceptance',
  'creator_confirmation',
  'organisation_confirmation'
);

CREATE TYPE public.confirmation_decision AS ENUM (
  'confirmed',
  'declined'
);

CREATE TYPE public.dispute_status AS ENUM (
  'open',
  'under_review',
  'resolved_upheld',
  'resolved_amended',
  'dismissed'
);

CREATE TYPE public.compensation_arrangement AS ENUM (
  'paid_commission',
  'salaried_staff',
  'revenue_share',
  'pro_bono_collaborative',
  'undisclosed'
);

-- Invitations
CREATE TYPE public.invitation_status AS ENUM (
  'pending',
  'accepted',
  'rejected',
  'expired',
  'cancelled'
);

CREATE TYPE public.invitation_event_type AS ENUM (
  'created',
  'sent',
  'resent',
  'accepted',
  'rejected',
  'expired',
  'cancelled'
);

-- Marketplace
CREATE TYPE public.engagement_format AS ENUM (
  'freelance_gig',
  'full_time_employment',
  'retainer',
  'project_commission',
  'production_crew_call',
  'creator_collaboration'
);

CREATE TYPE public.compensation_kind AS ENUM ('paid', 'unpaid_collaboration');
CREATE TYPE public.location_model AS ENUM ('on_site', 'hybrid', 'remote');
CREATE TYPE public.opportunity_status AS ENUM ('draft', 'open', 'closed', 'archived');
CREATE TYPE public.application_status AS ENUM ('submitted', 'shortlisted', 'declined', 'withdrawn');

-- Network & Communication
CREATE TYPE public.connection_status AS ENUM ('pending', 'accepted', 'declined', 'blocked');
CREATE TYPE public.conversation_context_kind AS ENUM ('project', 'credit_review', 'opportunity', 'direct');
CREATE TYPE public.conversation_member_role AS ENUM ('participant', 'moderator');
CREATE TYPE public.notification_category AS ENUM (
  'credit_invitation',
  'credit_amendment_request',
  'credit_dispute',
  'project_published',
  'opportunity_response',
  'message_received',
  'verification_update',
  'system_notice'
);

-- Trust & Verification
CREATE TYPE public.verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected', 'revoked');
CREATE TYPE public.verification_subject_kind AS ENUM ('profile', 'organisation', 'credit');
CREATE TYPE public.report_status AS ENUM ('open', 'investigating', 'resolved', 'dismissed');

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
-- CWID Migration 0002: Identity (Module A) and Organisations (Module B)

-- =============================================================================
-- MODULE A: IDENTITY
-- =============================================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  handle extensions.citext NOT NULL UNIQUE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  headline text NOT NULL DEFAULT '' CHECK (char_length(headline) <= 240),
  statement text NOT NULL DEFAULT '' CHECK (char_length(statement) <= 2000),
  availability public.availability_status NOT NULL DEFAULT 'unspecified',
  visibility public.visibility_level NOT NULL DEFAULT 'public',
  avatar_storage_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_handle_format CHECK (handle ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$')
);

CREATE INDEX idx_profiles_visibility ON public.profiles(visibility);
CREATE INDEX idx_profiles_availability ON public.profiles(availability);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.professional_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  category public.craft_category NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.profile_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.professional_roles(id) ON DELETE RESTRICT,
  is_primary boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, role_id)
);

CREATE UNIQUE INDEX idx_profile_roles_one_primary
  ON public.profile_roles(profile_id)
  WHERE is_primary = true;
CREATE INDEX idx_profile_roles_role_id ON public.profile_roles(role_id);

CREATE TABLE public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.profile_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE RESTRICT,
  proficiency_note text NOT NULL DEFAULT '' CHECK (char_length(proficiency_note) <= 160),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, skill_id)
);

CREATE INDEX idx_profile_skills_skill_id ON public.profile_skills(skill_id);

CREATE TABLE public.profile_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  city text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  country_code char(2) CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
  label text NOT NULL CHECK (char_length(trim(label)) BETWEEN 2 AND 120),
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_profile_locations_one_primary
  ON public.profile_locations(profile_id)
  WHERE is_primary = true;
CREATE INDEX idx_profile_locations_profile_id ON public.profile_locations(profile_id);

CREATE TABLE public.profile_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) BETWEEN 1 AND 80),
  url text NOT NULL CHECK (url ~ '^https?://'),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_profile_links_profile_id ON public.profile_links(profile_id);

-- =============================================================================
-- MODULE B: ORGANISATIONS
-- =============================================================================

CREATE TABLE public.organisation_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9_]+$'),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug extensions.citext NOT NULL UNIQUE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 140),
  category_id uuid NOT NULL REFERENCES public.organisation_categories(id) ON DELETE RESTRICT,
  focus_summary text NOT NULL DEFAULT '' CHECK (char_length(focus_summary) <= 400),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 4000),
  website_url text CHECK (website_url IS NULL OR website_url ~ '^https?://'),
  logo_storage_path text,
  visibility public.visibility_level NOT NULL DEFAULT 'public',
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organisations_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$')
);

CREATE INDEX idx_organisations_category_id ON public.organisations(category_id);
CREATE INDEX idx_organisations_visibility ON public.organisations(visibility);

CREATE TRIGGER trg_organisations_updated_at
  BEFORE UPDATE ON public.organisations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.organisation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role public.organisation_member_role NOT NULL DEFAULT 'viewer',
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 120),
  department text NOT NULL DEFAULT '' CHECK (char_length(department) <= 100),
  status public.organisation_member_status NOT NULL DEFAULT 'active',
  invited_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, profile_id)
);

CREATE INDEX idx_organisation_members_profile_id ON public.organisation_members(profile_id);
CREATE INDEX idx_organisation_members_active
  ON public.organisation_members(organisation_id, profile_id, member_role)
  WHERE status = 'active';

CREATE TRIGGER trg_organisation_members_updated_at
  BEFORE UPDATE ON public.organisation_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.organisation_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  city text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  country_code char(2) CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
  label text NOT NULL CHECK (char_length(trim(label)) BETWEEN 2 AND 120),
  is_headquarters boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_organisation_locations_one_hq
  ON public.organisation_locations(organisation_id)
  WHERE is_headquarters = true;
CREATE INDEX idx_organisation_locations_org_id ON public.organisation_locations(organisation_id);

CREATE TABLE public.organisation_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  verification_status public.verification_status NOT NULL DEFAULT 'unverified',
  verification_scope text NOT NULL DEFAULT '' CHECK (char_length(verification_scope) <= 240),
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_organisation_verifications_org_id ON public.organisation_verifications(organisation_id);

CREATE TRIGGER trg_organisation_verifications_updated_at
  BEFORE UPDATE ON public.organisation_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Profile Experience belongs in Module A, linked optionally to Module B organisations
CREATE TABLE public.profile_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organisation_id uuid REFERENCES public.organisations(id) ON DELETE SET NULL,
  organisation_name text NOT NULL CHECK (char_length(trim(organisation_name)) BETWEEN 2 AND 140),
  role_title text NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 2 AND 120),
  period_label text NOT NULL CHECK (char_length(trim(period_label)) BETWEEN 2 AND 80),
  start_date date,
  end_date date,
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 1000),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_experience_dates_valid CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_profile_experience_profile_id ON public.profile_experience(profile_id);
CREATE INDEX idx_profile_experience_org_id ON public.profile_experience(organisation_id);

CREATE TRIGGER trg_profile_experience_updated_at
  BEFORE UPDATE ON public.profile_experience
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
-- CWID Migration 0003: Projects (Module C), Credits (Module D), Invitations (Module E), Portfolio (Module F)

-- =============================================================================
-- MODULE C: PROJECTS
-- =============================================================================

CREATE TABLE public.project_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9_]+$'),
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 2),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug extensions.citext NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  normalized_title_key text GENERATED ALWAYS AS (
    regexp_replace(lower(title), '[^a-z0-9]+', '', 'g')
  ) STORED,
  category_id uuid NOT NULL REFERENCES public.project_categories(id) ON DELETE RESTRICT,
  release_year integer NOT NULL CHECK (release_year BETWEEN 1900 AND 2100),
  release_status public.project_release_status NOT NULL DEFAULT 'released',
  visibility public.project_visibility NOT NULL DEFAULT 'public',
  logline text NOT NULL DEFAULT '' CHECK (char_length(logline) <= 500),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
  runtime_or_format text NOT NULL DEFAULT '' CHECK (char_length(runtime_or_format) <= 120),
  artwork_storage_path text,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT projects_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,80}[a-z0-9]$')
);

CREATE INDEX idx_projects_visibility_active
  ON public.projects(visibility, release_year DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_category_id ON public.projects(category_id);
CREATE INDEX idx_projects_duplicate_lookup
  ON public.projects(normalized_title_key, release_year)
  WHERE deleted_at IS NULL;
CREATE INDEX idx_projects_created_by ON public.projects(created_by);

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.project_organisations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE RESTRICT,
  relationship_type public.project_org_relationship NOT NULL,
  confirmation_status public.org_confirmation_status NOT NULL DEFAULT 'proposed',
  proposed_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  confirmed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, organisation_id, relationship_type)
);

CREATE INDEX idx_project_organisations_org_id ON public.project_organisations(organisation_id);
CREATE INDEX idx_project_organisations_project_id ON public.project_organisations(project_id);

CREATE TRIGGER trg_project_organisations_updated_at
  BEFORE UPDATE ON public.project_organisations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.project_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  asset_kind public.project_asset_kind NOT NULL,
  visibility public.visibility_level NOT NULL DEFAULT 'private',
  bucket_id text NOT NULL CHECK (bucket_id IN ('project-artwork', 'project-documents')),
  storage_path text NOT NULL CHECK (char_length(trim(storage_path)) >= 3),
  title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 160),
  mime_type text NOT NULL DEFAULT '',
  byte_size bigint CHECK (byte_size IS NULL OR byte_size >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket_id, storage_path)
);

CREATE INDEX idx_project_assets_project_id ON public.project_assets(project_id);

CREATE TABLE public.project_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) BETWEEN 1 AND 80),
  url text NOT NULL CHECK (url ~ '^https?://'),
  visibility public.visibility_level NOT NULL DEFAULT 'public',
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_links_project_id ON public.project_links(project_id);

-- =============================================================================
-- MODULE D: CREDITS (CORE OWNERSHIP & IMMUTABILITY)
-- =============================================================================

CREATE TABLE public.project_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
  contributor_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  proposed_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  role_id uuid REFERENCES public.professional_roles(id) ON DELETE SET NULL,
  role_title text NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 2 AND 140),
  department text NOT NULL CHECK (char_length(trim(department)) BETWEEN 2 AND 100),
  contribution_note text NOT NULL DEFAULT '' CHECK (char_length(contribution_note) <= 2000),
  status public.credit_status NOT NULL DEFAULT 'proposed',
  visibility public.visibility_level NOT NULL DEFAULT 'public',
  is_confidential boolean NOT NULL DEFAULT false,
  locked_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_credits_accepted_requires_contributor CHECK (
    status IN ('proposed', 'withdrawn') OR contributor_id IS NOT NULL
  )
);

CREATE UNIQUE INDEX idx_project_credits_unique_active
  ON public.project_credits(project_id, contributor_id, lower(role_title))
  WHERE contributor_id IS NOT NULL AND status <> 'withdrawn';
CREATE INDEX idx_project_credits_project_id ON public.project_credits(project_id);
CREATE INDEX idx_project_credits_contributor_id ON public.project_credits(contributor_id);
CREATE INDEX idx_project_credits_status ON public.project_credits(status);

CREATE TRIGGER trg_project_credits_updated_at
  BEFORE UPDATE ON public.project_credits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.credit_confirmations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id uuid NOT NULL REFERENCES public.project_credits(id) ON DELETE CASCADE,
  confirmation_type public.confirmation_type NOT NULL,
  confirmed_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  organisation_id uuid REFERENCES public.organisations(id) ON DELETE RESTRICT,
  decision public.confirmation_decision NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT credit_confirmations_org_required_for_org_type CHECK (
    (confirmation_type = 'organisation_confirmation' AND organisation_id IS NOT NULL)
    OR (confirmation_type <> 'organisation_confirmation' AND organisation_id IS NULL)
  )
);

CREATE INDEX idx_credit_confirmations_credit_id ON public.credit_confirmations(credit_id);

CREATE TABLE public.credit_disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id uuid NOT NULL REFERENCES public.project_credits(id) ON DELETE CASCADE,
  opened_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 10 AND 2000),
  status public.dispute_status NOT NULL DEFAULT 'open',
  resolution_note text NOT NULL DEFAULT '' CHECK (char_length(resolution_note) <= 2000),
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_disputes_credit_id ON public.credit_disputes(credit_id);
CREATE INDEX idx_credit_disputes_open ON public.credit_disputes(credit_id) WHERE status IN ('open', 'under_review');

CREATE TRIGGER trg_credit_disputes_updated_at
  BEFORE UPDATE ON public.credit_disputes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.credit_compensation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id uuid NOT NULL UNIQUE REFERENCES public.project_credits(id) ON DELETE CASCADE,
  contributor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  is_disclosed boolean NOT NULL DEFAULT false,
  arrangement public.compensation_arrangement NOT NULL DEFAULT 'undisclosed',
  currency_code char(3) CHECK (currency_code IS NULL OR currency_code ~ '^[A-Z]{3}$'),
  amount_min_cents bigint CHECK (amount_min_cents IS NULL OR amount_min_cents >= 0),
  amount_max_cents bigint CHECK (
    amount_max_cents IS NULL
    OR (amount_min_cents IS NOT NULL AND amount_max_cents >= amount_min_cents)
  ),
  rate_unit text NOT NULL DEFAULT '' CHECK (char_length(rate_unit) <= 40),
  visibility public.visibility_level NOT NULL DEFAULT 'private',
  is_independently_verified boolean NOT NULL DEFAULT false,
  verification_note text,
  private_note text NOT NULL DEFAULT '' CHECK (char_length(private_note) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT credit_compensation_verified_requires_note CHECK (
    is_independently_verified = false OR (verification_note IS NOT NULL AND char_length(trim(verification_note)) > 0)
  )
);

CREATE INDEX idx_credit_compensation_contributor_id ON public.credit_compensation(contributor_id);

CREATE TRIGGER trg_credit_compensation_updated_at
  BEFORE UPDATE ON public.credit_compensation
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.credit_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id uuid NOT NULL REFERENCES public.project_credits(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (char_length(trim(event_type)) >= 2),
  previous_status public.credit_status,
  new_status public.credit_status NOT NULL,
  previous_role_title text,
  new_role_title text NOT NULL,
  previous_contribution_note text,
  new_contribution_note text NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_history_credit_id ON public.credit_history(credit_id, created_at DESC);

-- =============================================================================
-- MODULE E: INVITATIONS
-- =============================================================================

CREATE TABLE public.project_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  invited_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  invitee_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  invitee_email extensions.citext NOT NULL CHECK (char_length(trim(invitee_email)) >= 5 AND position('@' IN invitee_email) > 1),
  role_title text NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 2 AND 140),
  department text NOT NULL CHECK (char_length(trim(department)) BETWEEN 2 AND 100),
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  status public.invitation_status NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  rejected_at timestamptz,
  cancelled_at timestamptz,
  credit_id uuid REFERENCES public.project_credits(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_invitations_expiry_after_create CHECK (expires_at > created_at)
);

-- Prevent duplicate pending invitations for the same project, normalized email, and role
CREATE UNIQUE INDEX idx_project_invitations_no_duplicate_pending
  ON public.project_invitations(project_id, lower(invitee_email::text), lower(role_title))
  WHERE status = 'pending';
CREATE INDEX idx_project_invitations_invitee_profile ON public.project_invitations(invitee_profile_id);
CREATE INDEX idx_project_invitations_expires_at ON public.project_invitations(expires_at) WHERE status = 'pending';

CREATE TRIGGER trg_project_invitations_updated_at
  BEFORE UPDATE ON public.project_invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.invitation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.project_invitations(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type public.invitation_event_type NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_invitation_events_invitation_id ON public.invitation_events(invitation_id, created_at DESC);

-- =============================================================================
-- MODULE F: PORTFOLIO
-- =============================================================================

CREATE TABLE public.portfolio_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_portfolio_sections_owner_id ON public.portfolio_sections(owner_id);

CREATE TRIGGER trg_portfolio_sections_updated_at
  BEFORE UPDATE ON public.portfolio_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.portfolio_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.portfolio_sections(id) ON DELETE SET NULL,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
  credit_id uuid NOT NULL REFERENCES public.project_credits(id) ON DELETE RESTRICT,
  custom_heading text NOT NULL CHECK (char_length(trim(custom_heading)) BETWEEN 2 AND 200),
  curator_commentary text NOT NULL DEFAULT '' CHECK (char_length(curator_commentary) <= 2000),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, credit_id)
);

CREATE INDEX idx_portfolio_entries_owner_id ON public.portfolio_entries(owner_id, display_order);
CREATE INDEX idx_portfolio_entries_project_id ON public.portfolio_entries(project_id);

CREATE TRIGGER trg_portfolio_entries_updated_at
  BEFORE UPDATE ON public.portfolio_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- GOVERNANCE TRIGGERS (RULES 2, 3, 4, 8, 9, 10)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.enforce_project_credit_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := auth.role();
  v_internal_sync text := current_setting('cwid.internal_dispute_sync', true);
BEGIN
  -- Allow privileged migrations / service_role or internal dispute trigger
  IF v_role = 'service_role' OR v_internal_sync = 'on' THEN
    IF NEW.status IN ('accepted', 'confirmed') AND NEW.locked_at IS NULL THEN
      NEW.locked_at := now();
    END IF;
    IF NEW.status = 'withdrawn' AND NEW.withdrawn_at IS NULL THEN
      NEW.withdrawn_at := now();
    END IF;
    RETURN NEW;
  END IF;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to modify project credits.';
  END IF;

  -- Immutable identity linkages
  IF NEW.project_id IS DISTINCT FROM OLD.project_id THEN
    RAISE EXCEPTION 'Cannot reassign project_id on an existing credit.';
  END IF;

  IF OLD.contributor_id IS NOT NULL AND NEW.contributor_id IS DISTINCT FROM OLD.contributor_id THEN
    RAISE EXCEPTION 'Cannot reassign contributor_id once a contributor is linked.';
  END IF;

  -- Core CWID Rule 3: Project creators cannot silently modify accepted/confirmed credits belonging to others.
  IF OLD.status IN ('accepted', 'confirmed') AND v_uid IS DISTINCT FROM OLD.contributor_id THEN
    RAISE EXCEPTION 'Accepted or confirmed credits are owned by the contributor and cannot be modified by others.';
  END IF;

  -- Withdrawn credits cannot be re-activated by anyone other than the contributor
  IF OLD.status = 'withdrawn' AND v_uid IS DISTINCT FROM OLD.contributor_id THEN
    RAISE EXCEPTION 'Withdrawn credits cannot be modified by non-contributors.';
  END IF;

  -- Only the contributor may move a credit into accepted/withdrawn
  IF NEW.status IN ('accepted', 'withdrawn') AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF v_uid IS DISTINCT FROM NEW.contributor_id THEN
      RAISE EXCEPTION 'Only the named contributor may accept or withdraw their credit.';
    END IF;
  END IF;

  IF NEW.status IN ('accepted', 'confirmed') AND NEW.locked_at IS NULL THEN
    NEW.locked_at := now();
  END IF;

  IF NEW.status = 'withdrawn' AND NEW.withdrawn_at IS NULL THEN
    NEW.withdrawn_at := now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_project_credits_governance
  BEFORE UPDATE ON public.project_credits
  FOR EACH ROW EXECUTE FUNCTION public.enforce_project_credit_governance();

CREATE OR REPLACE FUNCTION public.prevent_credit_physical_delete()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'Project credits cannot be physically deleted; withdraw the credit to preserve auditable history.';
END;
$$;

CREATE TRIGGER trg_project_credits_no_delete
  BEFORE DELETE ON public.project_credits
  FOR EACH ROW EXECUTE FUNCTION public.prevent_credit_physical_delete();

CREATE OR REPLACE FUNCTION public.record_credit_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.credit_history (
      credit_id, actor_id, event_type, previous_status, new_status,
      previous_role_title, new_role_title, previous_contribution_note, new_contribution_note, reason
    ) VALUES (
      NEW.id, COALESCE(auth.uid(), NEW.proposed_by), 'created', NULL, NEW.status,
      NULL, NEW.role_title, NULL, NEW.contribution_note, 'Initial credit record'
    );
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.role_title IS DISTINCT FROM OLD.role_title
     OR NEW.contribution_note IS DISTINCT FROM OLD.contribution_note
     OR NEW.visibility IS DISTINCT FROM OLD.visibility THEN
    INSERT INTO public.credit_history (
      credit_id, actor_id, event_type, previous_status, new_status,
      previous_role_title, new_role_title, previous_contribution_note, new_contribution_note, reason
    ) VALUES (
      NEW.id,
      auth.uid(),
      CASE
        WHEN NEW.status IS DISTINCT FROM OLD.status THEN 'status_' || NEW.status::text
        ELSE 'amended'
      END,
      OLD.status, NEW.status,
      OLD.role_title, NEW.role_title,
      OLD.contribution_note, NEW.contribution_note,
      ''
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_project_credits_history
  AFTER INSERT OR UPDATE ON public.project_credits
  FOR EACH ROW EXECUTE FUNCTION public.record_credit_history();

-- Rule 4: Organisation representatives can confirm only relationships they are authorised to confirm.
CREATE OR REPLACE FUNCTION public.enforce_confirmation_authority()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credit public.project_credits%ROWTYPE;
  v_project public.projects%ROWTYPE;
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_credit FROM public.project_credits WHERE id = NEW.credit_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced credit does not exist.';
  END IF;

  SELECT * INTO v_project FROM public.projects WHERE id = v_credit.project_id;

  IF NEW.confirmation_type = 'contributor_acceptance' THEN
    IF NEW.confirmed_by_profile_id IS DISTINCT FROM v_credit.contributor_id THEN
      RAISE EXCEPTION 'Only the credit contributor can submit contributor_acceptance.';
    END IF;
  ELSIF NEW.confirmation_type = 'creator_confirmation' THEN
    IF NEW.confirmed_by_profile_id IS DISTINCT FROM v_project.created_by THEN
      RAISE EXCEPTION 'Only the project creator can submit creator_confirmation.';
    END IF;
  ELSIF NEW.confirmation_type = 'organisation_confirmation' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.project_organisations po
      WHERE po.project_id = v_credit.project_id
        AND po.organisation_id = NEW.organisation_id
    ) THEN
      RAISE EXCEPTION 'Organisation is not linked to this project.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.organisation_members om
      WHERE om.organisation_id = NEW.organisation_id
        AND om.profile_id = NEW.confirmed_by_profile_id
        AND om.status = 'active'
        AND om.member_role IN ('owner', 'admin', 'project_manager')
    ) THEN
      RAISE EXCEPTION 'User is not an authorised representative for this organisation.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_credit_confirmations_authority
  BEFORE INSERT ON public.credit_confirmations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_confirmation_authority();

-- Rule 10: Opening a dispute moves the credit into disputed status so it is never displayed as confirmed
CREATE OR REPLACE FUNCTION public.sync_credit_on_dispute()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('open', 'under_review') THEN
    PERFORM set_config('cwid.internal_dispute_sync', 'on', true);
    UPDATE public.project_credits
      SET status = 'disputed'
      WHERE id = NEW.credit_id AND status <> 'withdrawn';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_credit_disputes_sync
  AFTER INSERT OR UPDATE OF status ON public.credit_disputes
  FOR EACH ROW EXECUTE FUNCTION public.sync_credit_on_dispute();

-- Rule 8: A portfolio entry must reference an existing project and the owner's own non-withdrawn credit.
CREATE OR REPLACE FUNCTION public.enforce_portfolio_entry_ownership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credit public.project_credits%ROWTYPE;
BEGIN
  SELECT * INTO v_credit FROM public.project_credits WHERE id = NEW.credit_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Portfolio entry must reference an existing project credit.';
  END IF;

  IF v_credit.contributor_id IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'A portfolio entry cannot reference another person''s credit.';
  END IF;

  IF v_credit.project_id IS DISTINCT FROM NEW.project_id THEN
    RAISE EXCEPTION 'Portfolio entry project_id must match the referenced credit''s project_id.';
  END IF;

  IF v_credit.status = 'withdrawn' THEN
    RAISE EXCEPTION 'Cannot showcase a withdrawn credit in a portfolio entry.';
  END IF;

  IF NEW.section_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.portfolio_sections ps
    WHERE ps.id = NEW.section_id AND ps.owner_id = NEW.owner_id
  ) THEN
    RAISE EXCEPTION 'Portfolio section must belong to the same owner.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_portfolio_entries_ownership
  BEFORE INSERT OR UPDATE ON public.portfolio_entries
  FOR EACH ROW EXECUTE FUNCTION public.enforce_portfolio_entry_ownership();

-- Sync credit_compensation.contributor_id strictly from its parent credit
CREATE OR REPLACE FUNCTION public.enforce_compensation_owner_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contributor uuid;
BEGIN
  SELECT contributor_id INTO v_contributor
  FROM public.project_credits
  WHERE id = NEW.credit_id;

  IF v_contributor IS NULL THEN
    RAISE EXCEPTION 'Compensation can only be attached to a credit with a named contributor.';
  END IF;

  IF NEW.contributor_id IS DISTINCT FROM v_contributor THEN
    RAISE EXCEPTION 'credit_compensation.contributor_id must match the credit contributor.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_credit_compensation_owner_sync
  BEFORE INSERT OR UPDATE ON public.credit_compensation
  FOR EACH ROW EXECUTE FUNCTION public.enforce_compensation_owner_sync();
-- CWID Migration 0004: Marketplace (Module G), Network (Module H), Communication (Module I), Trust & Governance (Module J)

-- =============================================================================
-- MODULE G: MARKETPLACE
-- =============================================================================

CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug extensions.citext NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 180),
  issuer_kind text NOT NULL CHECK (issuer_kind IN ('organisation', 'person')),
  issuer_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  issuer_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  engagement_format public.engagement_format NOT NULL,
  compensation_kind public.compensation_kind NOT NULL,
  compensation_summary text NOT NULL CHECK (char_length(trim(compensation_summary)) BETWEEN 3 AND 280),
  location_model public.location_model NOT NULL,
  location_label text NOT NULL CHECK (char_length(trim(location_label)) BETWEEN 2 AND 140),
  timeline_window text NOT NULL DEFAULT '' CHECK (char_length(timeline_window) <= 120),
  scope_summary text NOT NULL CHECK (char_length(trim(scope_summary)) BETWEEN 10 AND 4000),
  application_deadline date NOT NULL,
  status public.opportunity_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opportunities_single_issuer CHECK (
    (issuer_kind = 'organisation' AND issuer_organisation_id IS NOT NULL AND issuer_profile_id IS NULL)
    OR (issuer_kind = 'person' AND issuer_profile_id IS NOT NULL AND issuer_organisation_id IS NULL)
  ),
  -- Keep paid employment/commissions strictly distinct from unpaid collaboration
  CONSTRAINT opportunities_paid_employment_must_be_paid CHECK (
    engagement_format NOT IN ('full_time_employment', 'retainer')
    OR compensation_kind = 'paid'
  )
);

CREATE INDEX idx_opportunities_status_deadline ON public.opportunities(status, application_deadline);
CREATE INDEX idx_opportunities_org_id ON public.opportunities(issuer_organisation_id);
CREATE INDEX idx_opportunities_profile_id ON public.opportunities(issuer_profile_id);
CREATE INDEX idx_opportunities_comp_kind ON public.opportunities(compensation_kind);

CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.opportunity_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  role_id uuid REFERENCES public.professional_roles(id) ON DELETE SET NULL,
  role_title text NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 2 AND 120),
  UNIQUE (opportunity_id, role_title)
);

CREATE TABLE public.opportunity_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE RESTRICT,
  is_required boolean NOT NULL DEFAULT true,
  UNIQUE (opportunity_id, skill_id)
);

CREATE TABLE public.opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  portfolio_entry_id uuid REFERENCES public.portfolio_entries(id) ON DELETE SET NULL,
  cover_note text NOT NULL CHECK (char_length(trim(cover_note)) BETWEEN 10 AND 3000),
  status public.application_status NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, applicant_id)
);

CREATE INDEX idx_opportunity_applications_applicant ON public.opportunity_applications(applicant_id);
CREATE INDEX idx_opportunity_applications_opp ON public.opportunity_applications(opportunity_id);

CREATE TRIGGER trg_opportunity_applications_updated_at
  BEFORE UPDATE ON public.opportunity_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.opportunity_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, profile_id)
);

-- =============================================================================
-- MODULE H: NETWORK
-- =============================================================================

CREATE TABLE public.connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.connection_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT connections_no_self CHECK (requester_id <> recipient_id)
);

CREATE UNIQUE INDEX idx_connections_unique_pair
  ON public.connections(LEAST(requester_id, recipient_id), GREATEST(requester_id, recipient_id));
CREATE INDEX idx_connections_recipient ON public.connections(recipient_id, status);

CREATE TRIGGER trg_connections_updated_at
  BEFORE UPDATE ON public.connections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_kind text NOT NULL CHECK (target_kind IN ('profile', 'organisation')),
  target_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT follows_single_target CHECK (
    (target_kind = 'profile' AND target_profile_id IS NOT NULL AND target_organisation_id IS NULL AND target_profile_id <> follower_id)
    OR (target_kind = 'organisation' AND target_organisation_id IS NOT NULL AND target_profile_id IS NULL)
  )
);

CREATE UNIQUE INDEX idx_follows_profile_unique
  ON public.follows(follower_id, target_profile_id)
  WHERE target_kind = 'profile';
CREATE UNIQUE INDEX idx_follows_org_unique
  ON public.follows(follower_id, target_organisation_id)
  WHERE target_kind = 'organisation';

CREATE TABLE public.recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 20 AND 2000),
  visibility public.visibility_level NOT NULL DEFAULT 'public',
  is_accepted_by_recipient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recommendations_no_self CHECK (author_id <> recipient_id)
);

CREATE INDEX idx_recommendations_recipient ON public.recommendations(recipient_id, is_accepted_by_recipient);

CREATE TRIGGER trg_recommendations_updated_at
  BEFORE UPDATE ON public.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- MODULE I: COMMUNICATION
-- =============================================================================

CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  context_kind public.conversation_context_kind NOT NULL DEFAULT 'direct',
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE SET NULL,
  subject text NOT NULL CHECK (char_length(trim(subject)) BETWEEN 2 AND 180),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_conversations_project_id ON public.conversations(project_id);
CREATE INDEX idx_conversations_opportunity_id ON public.conversations(opportunity_id);

CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.conversation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role public.conversation_member_role NOT NULL DEFAULT 'participant',
  last_read_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, profile_id)
);

CREATE INDEX idx_conversation_members_profile_id ON public.conversation_members(profile_id);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 5000),
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation_created ON public.messages(conversation_id, created_at ASC);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category public.notification_category NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 180),
  detail text NOT NULL DEFAULT '' CHECK (char_length(detail) <= 1000),
  target_kind text NOT NULL DEFAULT '',
  target_id uuid,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient_unread ON public.notifications(recipient_id, created_at DESC) WHERE read_at IS NULL;

-- =============================================================================
-- MODULE J: TRUST AND GOVERNANCE
-- =============================================================================

CREATE TABLE public.verification_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_kind public.verification_subject_kind NOT NULL,
  subject_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  subject_credit_id uuid REFERENCES public.project_credits(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status public.verification_status NOT NULL DEFAULT 'pending',
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT verification_cases_single_subject CHECK (
    (subject_kind = 'profile' AND subject_profile_id IS NOT NULL AND subject_organisation_id IS NULL AND subject_credit_id IS NULL)
    OR (subject_kind = 'organisation' AND subject_organisation_id IS NOT NULL AND subject_profile_id IS NULL AND subject_credit_id IS NULL)
    OR (subject_kind = 'credit' AND subject_credit_id IS NOT NULL AND subject_profile_id IS NULL AND subject_organisation_id IS NULL)
  )
);

CREATE INDEX idx_verification_cases_requested_by ON public.verification_cases(requested_by);

CREATE TRIGGER trg_verification_cases_updated_at
  BEFORE UPDATE ON public.verification_cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.verification_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.verification_cases(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  evidence_type text NOT NULL CHECK (char_length(trim(evidence_type)) BETWEEN 2 AND 80),
  bucket_id text NOT NULL CHECK (bucket_id = 'verification-evidence'),
  storage_path text NOT NULL CHECK (char_length(trim(storage_path)) >= 3),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket_id, storage_path)
);

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_kind text NOT NULL CHECK (target_kind IN ('profile', 'organisation', 'project', 'credit', 'opportunity', 'message')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 160),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 2000),
  status public.report_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reports_reporter_id ON public.reports(reporter_id);
CREATE INDEX idx_reports_status ON public.reports(status);

CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(trim(action)) >= 2),
  entity_table text NOT NULL CHECK (char_length(trim(entity_table)) >= 2),
  entity_id uuid NOT NULL,
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_table, entity_id, created_at DESC);

CREATE TABLE public.admin_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  report_id uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  case_id uuid REFERENCES public.verification_cases(id) ON DELETE SET NULL,
  action_type text NOT NULL CHECK (char_length(trim(action_type)) >= 2),
  rationale text NOT NULL CHECK (char_length(trim(rationale)) BETWEEN 5 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
-- CWID Migration 0005: Security Helper Functions, RLS Policies (All 44 Tables), Safe Views, and Storage Policies

-- =============================================================================
-- 1. SECURITY DEFINER AUTHORIZATION HELPERS (PREVENT RLS RECURSION)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.are_connected(p_a uuid, p_b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_a IS NULL OR p_b IS NULL THEN false
    WHEN p_a = p_b THEN true
    ELSE EXISTS (
      SELECT 1
      FROM public.connections c
      WHERE c.status = 'accepted'
        AND (
          (c.requester_id = p_a AND c.recipient_id = p_b)
          OR (c.requester_id = p_b AND c.recipient_id = p_a)
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_profile(p_profile_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = p_profile_id
      AND (
        p.visibility = 'public'
        OR p.id = p_uid
        OR (p.visibility = 'network_only' AND public.are_connected(p.id, p_uid))
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(
  p_org_id uuid,
  p_uid uuid,
  p_roles public.organisation_member_role[] DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_org_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.organisation_members om
      WHERE om.organisation_id = p_org_id
        AND om.profile_id = p_uid
        AND om.status = 'active'
        AND (p_roles IS NULL OR om.member_role = ANY(p_roles))
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_project(p_project_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects pr
    WHERE pr.id = p_project_id
      AND pr.deleted_at IS NULL
      AND (
        pr.visibility = 'public'
        OR pr.created_by = p_uid
        OR (
          p_uid IS NOT NULL AND (
            EXISTS (
              SELECT 1
              FROM public.project_credits pc
              WHERE pc.project_id = pr.id
                AND pc.contributor_id = p_uid
                AND pc.status <> 'withdrawn'
            )
            OR EXISTS (
              SELECT 1
              FROM public.project_organisations po
              WHERE po.project_id = pr.id
                AND public.is_org_member(po.organisation_id, p_uid, NULL)
            )
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_manager_or_creator(p_project_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_project_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.projects pr
      WHERE pr.id = p_project_id
        AND pr.deleted_at IS NULL
        AND (
          pr.created_by = p_uid
          OR EXISTS (
            SELECT 1
            FROM public.project_organisations po
            WHERE po.project_id = pr.id
              AND po.confirmation_status = 'confirmed'
              AND public.is_org_member(
                po.organisation_id,
                p_uid,
                ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
              )
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_credit(p_credit_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_credits pc
    WHERE pc.id = p_credit_id
      AND public.can_view_project(pc.project_id, p_uid)
      AND (
        pc.contributor_id = p_uid
        OR pc.proposed_by = p_uid
        OR (
          pc.is_confidential = false
          AND pc.status <> 'withdrawn'
          AND (
            pc.visibility = 'public'
            OR (pc.visibility = 'network_only' AND public.are_connected(pc.contributor_id, p_uid))
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_conversation_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      WHERE cm.conversation_id = p_conversation_id
        AND cm.profile_id = p_uid
    )
  END;
$$;

-- =============================================================================
-- 2. ENABLE ROW LEVEL SECURITY ON ALL 44 TABLES
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_experience ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.organisation_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_verifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_links ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_compensation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_history ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitation_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.portfolio_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_entries ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_saves ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.verification_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 3. SCHEMA & TABLE PRIVILEGE BASELINE
-- =============================================================================

GRANT USAGE ON SCHEMA public, extensions TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Public taxonomy / read-mostly tables
GRANT SELECT ON public.professional_roles, public.skills, public.organisation_categories, public.project_categories TO anon, authenticated;

-- Entity read access for anon & authenticated (gated by RLS)
GRANT SELECT ON
  public.profiles,
  public.profile_roles,
  public.profile_skills,
  public.profile_locations,
  public.profile_links,
  public.profile_experience,
  public.organisations,
  public.organisation_members,
  public.organisation_locations,
  public.organisation_verifications,
  public.projects,
  public.project_organisations,
  public.project_assets,
  public.project_links,
  public.project_credits,
  public.credit_confirmations,
  public.portfolio_sections,
  public.portfolio_entries,
  public.opportunities,
  public.opportunity_roles,
  public.opportunity_skills,
  public.recommendations
TO anon, authenticated;

-- Authenticated-only read/write tables (gated by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.profile_roles,
  public.profile_skills,
  public.profile_locations,
  public.profile_links,
  public.profile_experience,
  public.organisations,
  public.organisation_members,
  public.organisation_locations,
  public.projects,
  public.project_organisations,
  public.project_assets,
  public.project_links,
  public.credit_compensation,
  public.portfolio_sections,
  public.portfolio_entries,
  public.opportunities,
  public.opportunity_roles,
  public.opportunity_skills,
  public.opportunity_applications,
  public.opportunity_saves,
  public.connections,
  public.follows,
  public.recommendations,
  public.conversations,
  public.conversation_members,
  public.messages
TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.project_credits, public.credit_disputes, public.project_invitations, public.notifications, public.verification_cases, public.reports TO authenticated;
GRANT SELECT, INSERT ON public.credit_confirmations, public.verification_evidence TO authenticated;
GRANT SELECT ON public.credit_history, public.invitation_events, public.audit_logs TO authenticated;

-- =============================================================================
-- 4. MODULE A: IDENTITY POLICIES
-- =============================================================================

CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(id, auth.uid()));

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY professional_roles_select ON public.professional_roles
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY skills_select ON public.skills
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY profile_roles_select ON public.profile_roles
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_roles_manage_own ON public.profile_roles
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_skills_select ON public.profile_skills
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_skills_manage_own ON public.profile_skills
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_locations_select ON public.profile_locations
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_locations_manage_own ON public.profile_locations
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_links_select ON public.profile_links
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_links_manage_own ON public.profile_links
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_experience_select ON public.profile_experience
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_experience_manage_own ON public.profile_experience
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- =============================================================================
-- 5. MODULE B: ORGANISATIONS POLICIES
-- =============================================================================

CREATE POLICY organisation_categories_select ON public.organisation_categories
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY organisations_select ON public.organisations
  FOR SELECT TO anon, authenticated
  USING (
    visibility = 'public'
    OR created_by = auth.uid()
    OR public.is_org_member(id, auth.uid(), NULL)
  );

CREATE POLICY organisations_insert ON public.organisations
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY organisations_update_admin ON public.organisations
  FOR UPDATE TO authenticated
  USING (
    public.is_org_member(
      id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  );

CREATE POLICY organisation_members_select ON public.organisation_members
  FOR SELECT TO anon, authenticated
  USING (
    profile_id = auth.uid()
    OR public.is_org_member(organisation_id, auth.uid(), NULL)
    OR (
      status = 'active'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.visibility = 'public'
      )
    )
  );

CREATE POLICY organisation_members_manage ON public.organisation_members
  FOR ALL TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
    OR (
      -- Org creator may add themselves as initial owner
      profile_id = auth.uid()
      AND member_role = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.created_by = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
    OR (
      profile_id = auth.uid()
      AND member_role = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.created_by = auth.uid()
      )
    )
  );

CREATE POLICY organisation_locations_select ON public.organisation_locations
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organisations o
      WHERE o.id = organisation_id
        AND (o.visibility = 'public' OR public.is_org_member(o.id, auth.uid(), NULL))
    )
  );

CREATE POLICY organisation_locations_manage ON public.organisation_locations
  FOR ALL TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  );

CREATE POLICY organisation_verifications_select ON public.organisation_verifications
  FOR SELECT TO anon, authenticated
  USING (
    verification_status = 'verified'
    OR public.is_org_member(organisation_id, auth.uid(), NULL)
  );

-- =============================================================================
-- 6. MODULE C: PROJECTS POLICIES
-- =============================================================================

CREATE POLICY project_categories_select ON public.project_categories
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY projects_select ON public.projects
  FOR SELECT TO anon, authenticated
  USING (public.can_view_project(id, auth.uid()));

CREATE POLICY projects_insert ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY projects_update ON public.projects
  FOR UPDATE TO authenticated
  USING (public.is_project_manager_or_creator(id, auth.uid()))
  WITH CHECK (public.is_project_manager_or_creator(id, auth.uid()));

CREATE POLICY project_organisations_select ON public.project_organisations
  FOR SELECT TO anon, authenticated
  USING (public.can_view_project(project_id, auth.uid()));

CREATE POLICY project_organisations_insert ON public.project_organisations
  FOR INSERT TO authenticated
  WITH CHECK (
    proposed_by = auth.uid()
    AND public.is_project_manager_or_creator(project_id, auth.uid())
  );

CREATE POLICY project_organisations_update ON public.project_organisations
  FOR UPDATE TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
    )
  );

CREATE POLICY project_assets_select ON public.project_assets
  FOR SELECT TO anon, authenticated
  USING (
    public.can_view_project(project_id, auth.uid())
    AND (
      visibility = 'public'
      OR uploaded_by = auth.uid()
      OR public.is_project_manager_or_creator(project_id, auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.project_credits pc
        WHERE pc.project_id = project_assets.project_id
          AND pc.contributor_id = auth.uid()
          AND pc.status IN ('accepted', 'confirmed')
      )
    )
  );

CREATE POLICY project_assets_manage ON public.project_assets
  FOR ALL TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
  )
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.is_project_manager_or_creator(project_id, auth.uid())
  );

CREATE POLICY project_links_select ON public.project_links
  FOR SELECT TO anon, authenticated
  USING (
    public.can_view_project(project_id, auth.uid())
    AND (visibility = 'public' OR public.is_project_manager_or_creator(project_id, auth.uid()))
  );

CREATE POLICY project_links_manage ON public.project_links
  FOR ALL TO authenticated
  USING (public.is_project_manager_or_creator(project_id, auth.uid()))
  WITH CHECK (public.is_project_manager_or_creator(project_id, auth.uid()));

-- =============================================================================
-- 7. MODULE D: CREDITS & COMPENSATION POLICIES
-- =============================================================================

CREATE POLICY project_credits_select ON public.project_credits
  FOR SELECT TO anon, authenticated
  USING (public.can_view_credit(id, auth.uid()));

CREATE POLICY project_credits_insert ON public.project_credits
  FOR INSERT TO authenticated
  WITH CHECK (
    proposed_by = auth.uid()
    AND (
      -- Project creator/manager proposes a credit OR contributor claims a credit on a visible project
      public.is_project_manager_or_creator(project_id, auth.uid())
      OR (contributor_id = auth.uid() AND status = 'claimed' AND public.can_view_project(project_id, auth.uid()))
    )
  );

-- Note: trg_project_credits_governance enforces that once status is accepted/confirmed,
-- ONLY contributor_id can modify the credit (creators cannot silently edit others' accepted credits).
CREATE POLICY project_credits_update ON public.project_credits
  FOR UPDATE TO authenticated
  USING (
    contributor_id = auth.uid()
    OR (status = 'proposed' AND public.is_project_manager_or_creator(project_id, auth.uid()))
  )
  WITH CHECK (
    contributor_id = auth.uid()
    OR (status = 'proposed' AND public.is_project_manager_or_creator(project_id, auth.uid()))
  );

CREATE POLICY credit_confirmations_select ON public.credit_confirmations
  FOR SELECT TO anon, authenticated
  USING (public.can_view_credit(credit_id, auth.uid()));

CREATE POLICY credit_confirmations_insert ON public.credit_confirmations
  FOR INSERT TO authenticated
  WITH CHECK (confirmed_by_profile_id = auth.uid());

CREATE POLICY credit_disputes_select ON public.credit_disputes
  FOR SELECT TO authenticated
  USING (
    opened_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (pc.contributor_id = auth.uid() OR public.is_project_manager_or_creator(pc.project_id, auth.uid()))
    )
  );

CREATE POLICY credit_disputes_insert ON public.credit_disputes
  FOR INSERT TO authenticated
  WITH CHECK (
    opened_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (
          pc.contributor_id = auth.uid()
          OR public.is_project_manager_or_creator(pc.project_id, auth.uid())
        )
    )
  );

-- Compensation is strictly private by default; anon NEVER has access.
CREATE POLICY credit_compensation_select ON public.credit_compensation
  FOR SELECT TO authenticated
  USING (
    contributor_id = auth.uid()
    OR (
      is_disclosed = true
      AND public.can_view_credit(credit_id, auth.uid())
      AND (
        visibility = 'public'
        OR (visibility = 'network_only' AND public.are_connected(contributor_id, auth.uid()))
      )
    )
  );

CREATE POLICY credit_compensation_manage_own ON public.credit_compensation
  FOR ALL TO authenticated
  USING (contributor_id = auth.uid())
  WITH CHECK (contributor_id = auth.uid());

CREATE POLICY credit_history_select ON public.credit_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (pc.contributor_id = auth.uid() OR public.is_project_manager_or_creator(pc.project_id, auth.uid()))
    )
  );

-- =============================================================================
-- 8. MODULE E & F: INVITATIONS & PORTFOLIO POLICIES
-- =============================================================================

CREATE POLICY project_invitations_select ON public.project_invitations
  FOR SELECT TO authenticated
  USING (
    invited_by = auth.uid()
    OR invitee_profile_id = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
    OR lower(invitee_email::text) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY project_invitations_insert ON public.project_invitations
  FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND public.is_project_manager_or_creator(project_id, auth.uid())
  );

CREATE POLICY project_invitations_update ON public.project_invitations
  FOR UPDATE TO authenticated
  USING (
    invited_by = auth.uid()
    OR invitee_profile_id = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
    OR lower(invitee_email::text) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY invitation_events_select ON public.invitation_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.project_invitations pi
      WHERE pi.id = invitation_id
        AND (
          pi.invited_by = auth.uid()
          OR pi.invitee_profile_id = auth.uid()
          OR public.is_project_manager_or_creator(pi.project_id, auth.uid())
        )
    )
  );

CREATE POLICY portfolio_sections_select ON public.portfolio_sections
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (is_visible = true AND public.can_view_profile(owner_id, auth.uid()))
  );

CREATE POLICY portfolio_sections_manage_own ON public.portfolio_sections
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY portfolio_entries_select ON public.portfolio_entries
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (
      is_visible = true
      AND public.can_view_profile(owner_id, auth.uid())
      AND public.can_view_credit(credit_id, auth.uid())
    )
  );

CREATE POLICY portfolio_entries_manage_own ON public.portfolio_entries
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- =============================================================================
-- 9. MODULE G, H, I, J: MARKETPLACE, NETWORK, COMMS, TRUST POLICIES
-- =============================================================================

CREATE POLICY opportunities_select ON public.opportunities
  FOR SELECT TO anon, authenticated
  USING (
    status = 'open'
    OR created_by = auth.uid()
    OR (issuer_kind = 'person' AND issuer_profile_id = auth.uid())
    OR (issuer_kind = 'organisation' AND public.is_org_member(issuer_organisation_id, auth.uid(), NULL))
  );

CREATE POLICY opportunities_insert ON public.opportunities
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      (issuer_kind = 'person' AND issuer_profile_id = auth.uid())
      OR (
        issuer_kind = 'organisation'
        AND public.is_org_member(
          issuer_organisation_id,
          auth.uid(),
          ARRAY['owner', 'admin', 'recruiter', 'project_manager']::public.organisation_member_role[]
        )
      )
    )
  );

CREATE POLICY opportunities_update ON public.opportunities
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR (
      issuer_kind = 'organisation'
      AND public.is_org_member(
        issuer_organisation_id,
        auth.uid(),
        ARRAY['owner', 'admin', 'recruiter', 'project_manager']::public.organisation_member_role[]
      )
    )
  );

CREATE POLICY opportunity_roles_select ON public.opportunity_roles
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND (o.status = 'open' OR o.created_by = auth.uid())));

CREATE POLICY opportunity_roles_manage ON public.opportunity_roles
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()));

CREATE POLICY opportunity_skills_select ON public.opportunity_skills
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND (o.status = 'open' OR o.created_by = auth.uid())));

CREATE POLICY opportunity_skills_manage ON public.opportunity_skills
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()));

CREATE POLICY opportunity_applications_select ON public.opportunity_applications
  FOR SELECT TO authenticated
  USING (
    applicant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id
        AND (
          o.created_by = auth.uid()
          OR (
            o.issuer_kind = 'organisation'
            AND public.is_org_member(
              o.issuer_organisation_id,
              auth.uid(),
              ARRAY['owner', 'admin', 'recruiter']::public.organisation_member_role[]
            )
          )
        )
    )
  );

CREATE POLICY opportunity_applications_insert ON public.opportunity_applications
  FOR INSERT TO authenticated
  WITH CHECK (applicant_id = auth.uid());

CREATE POLICY opportunity_applications_update ON public.opportunity_applications
  FOR UPDATE TO authenticated
  USING (
    applicant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id
        AND (
          o.created_by = auth.uid()
          OR (
            o.issuer_kind = 'organisation'
            AND public.is_org_member(
              o.issuer_organisation_id,
              auth.uid(),
              ARRAY['owner', 'admin', 'recruiter']::public.organisation_member_role[]
            )
          )
        )
    )
  );

CREATE POLICY opportunity_saves_manage_own ON public.opportunity_saves
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- Network
CREATE POLICY connections_select_own ON public.connections
  FOR SELECT TO authenticated
  USING (requester_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY connections_insert_own ON public.connections
  FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid());

CREATE POLICY connections_update_own ON public.connections
  FOR UPDATE TO authenticated
  USING (requester_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY follows_manage_own ON public.follows
  FOR ALL TO authenticated
  USING (follower_id = auth.uid())
  WITH CHECK (follower_id = auth.uid());

CREATE POLICY recommendations_select ON public.recommendations
  FOR SELECT TO anon, authenticated
  USING (
    author_id = auth.uid()
    OR recipient_id = auth.uid()
    OR (is_accepted_by_recipient = true AND visibility = 'public' AND public.can_view_profile(recipient_id, auth.uid()))
  );

CREATE POLICY recommendations_insert ON public.recommendations
  FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY recommendations_update ON public.recommendations
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR recipient_id = auth.uid());

-- Conversations & Messages: Strictly authorised members only
CREATE POLICY conversations_select_member ON public.conversations
  FOR SELECT TO authenticated
  USING (created_by = auth.uid() OR public.is_conversation_member(id, auth.uid()));

CREATE POLICY conversations_insert_auth ON public.conversations
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY conversation_members_select ON public.conversation_members
  FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));

CREATE POLICY conversation_members_insert ON public.conversation_members
  FOR INSERT TO authenticated
  WITH CHECK (
    profile_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.created_by = auth.uid()
    )
  );

CREATE POLICY messages_select_member ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));

CREATE POLICY messages_insert_member ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.is_conversation_member(conversation_id, auth.uid())
  );

CREATE POLICY messages_update_own ON public.messages
  FOR UPDATE TO authenticated
  USING (sender_id = auth.uid() AND public.is_conversation_member(conversation_id, auth.uid()))
  WITH CHECK (sender_id = auth.uid());

-- Notifications
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_id = auth.uid());

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- Trust & Governance
CREATE POLICY verification_cases_select_own ON public.verification_cases
  FOR SELECT TO authenticated
  USING (requested_by = auth.uid());

CREATE POLICY verification_cases_insert_own ON public.verification_cases
  FOR INSERT TO authenticated
  WITH CHECK (requested_by = auth.uid());

CREATE POLICY verification_evidence_select_own ON public.verification_evidence
  FOR SELECT TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.verification_cases vc
      WHERE vc.id = case_id AND vc.requested_by = auth.uid()
    )
  );

CREATE POLICY verification_evidence_insert_own ON public.verification_evidence
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.verification_cases vc
      WHERE vc.id = case_id AND vc.requested_by = auth.uid()
    )
  );

CREATE POLICY reports_select_own ON public.reports
  FOR SELECT TO authenticated
  USING (reporter_id = auth.uid());

CREATE POLICY reports_insert_own ON public.reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid());

CREATE POLICY audit_logs_select_actor ON public.audit_logs
  FOR SELECT TO authenticated
  USING (actor_id = auth.uid());

-- admin_actions has zero policies for anon/authenticated -> service_role only!

-- =============================================================================
-- 10. SAFE PUBLIC VIEWS (DISPUTE GUARD & INVITATION TOKEN PROTECTION)
-- =============================================================================

CREATE OR REPLACE VIEW public.public_project_credits AS
SELECT
  pc.id,
  pc.project_id,
  pc.contributor_id,
  pc.role_id,
  pc.role_title,
  pc.department,
  pc.contribution_note,
  pc.status,
  pc.visibility,
  (
    pc.status = 'confirmed'
    AND NOT EXISTS (
      SELECT 1 FROM public.credit_disputes cd
      WHERE cd.credit_id = pc.id AND cd.status IN ('open', 'under_review')
    )
  ) AS is_displayable_as_confirmed,
  pc.created_at,
  pc.updated_at
FROM public.project_credits pc
WHERE pc.is_confidential = false
  AND pc.status <> 'withdrawn'
  AND public.can_view_credit(pc.id, auth.uid());

GRANT SELECT ON public.public_project_credits TO anon, authenticated;

-- =============================================================================
-- 11. SUPABASE STORAGE BUCKETS & POLICIES (WHEN STORAGE SCHEMA IS PRESENT)
-- =============================================================================

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES
      ('profile-avatars', 'profile-avatars', true),
      ('organisation-logos', 'organisation-logos', true),
      ('project-artwork', 'project-artwork', true),
      ('project-documents', 'project-documents', false),
      ('verification-evidence', 'verification-evidence', false)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF to_regclass('storage.objects') IS NOT NULL THEN
    BEGIN
      EXECUTE $p$
        DROP POLICY IF EXISTS cwid_public_avatars_read ON storage.objects;
        CREATE POLICY cwid_public_avatars_read ON storage.objects
          FOR SELECT TO anon, authenticated
          USING (bucket_id IN ('profile-avatars', 'organisation-logos', 'project-artwork'));

        DROP POLICY IF EXISTS cwid_avatars_manage_own ON storage.objects;
        CREATE POLICY cwid_avatars_manage_own ON storage.objects
          FOR ALL TO authenticated
          USING (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
          WITH CHECK (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

        DROP POLICY IF EXISTS cwid_verification_evidence_private ON storage.objects;
        CREATE POLICY cwid_verification_evidence_private ON storage.objects
          FOR ALL TO authenticated
          USING (
            bucket_id = 'verification-evidence'
            AND (storage.foldername(name))[2] = auth.uid()::text
          )
          WITH CHECK (
            bucket_id = 'verification-evidence'
            AND (storage.foldername(name))[2] = auth.uid()::text
          );
      $p$;
    EXCEPTION
      WHEN insufficient_privilege THEN
        RAISE NOTICE 'Skipping storage.objects policies (manage via Supabase Storage UI if needed).';
    END;
  END IF;
END;
$$;
-- CWID Migration 0006: Transactional Invitation & Duplicate-Detection RPCs + Audit Triggers

-- =============================================================================
-- 1. SERVER-SIDE TOKEN HASHING & INVITATION LIFECYCLE RPCs
-- =============================================================================

CREATE OR REPLACE FUNCTION public.hash_invitation_token(p_raw_token text)
RETURNS text
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT encode(extensions.digest(convert_to(p_raw_token, 'UTF8'), 'sha256'), 'hex');
$$;

CREATE OR REPLACE FUNCTION public.create_project_invitation(
  p_project_id uuid,
  p_invitee_email text,
  p_role_title text,
  p_department text,
  p_raw_token text,
  p_expires_in_hours integer DEFAULT 168
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_invite_id uuid;
  v_matched_profile uuid;
  v_token_hash text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to invite contributors.';
  END IF;

  IF NOT public.is_project_manager_or_creator(p_project_id, v_uid) THEN
    RAISE EXCEPTION 'Not authorised to invite contributors to this project.';
  END IF;

  IF char_length(trim(p_raw_token)) < 24 THEN
    RAISE EXCEPTION 'Invitation token entropy too low.';
  END IF;

  v_token_hash := public.hash_invitation_token(p_raw_token);

  SELECT u.id INTO v_matched_profile
  FROM auth.users u
  JOIN public.profiles p ON p.id = u.id
  WHERE lower(u.email) = lower(trim(p_invitee_email))
  LIMIT 1;

  INSERT INTO public.project_invitations (
    project_id,
    invited_by,
    invitee_profile_id,
    invitee_email,
    role_title,
    department,
    token_hash,
    status,
    expires_at
  ) VALUES (
    p_project_id,
    v_uid,
    v_matched_profile,
    lower(trim(p_invitee_email)),
    trim(p_role_title),
    trim(p_department),
    v_token_hash,
    'pending',
    now() + make_interval(hours => GREATEST(1, LEAST(p_expires_in_hours, 720)))
  )
  RETURNING id INTO v_invite_id;

  INSERT INTO public.invitation_events (invitation_id, actor_id, event_type, note)
  VALUES (v_invite_id, v_uid, 'created', 'Invitation created with hashed token');

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (v_uid, 'invitation_created', 'project_invitations', v_invite_id, 'Created contributor invitation');

  RETURN v_invite_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_project_invitation(
  p_raw_token text,
  p_contribution_note text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user_email text;
  v_token_hash text;
  v_invite public.project_invitations%ROWTYPE;
  v_credit_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to accept a project invitation.';
  END IF;

  SELECT email INTO v_user_email FROM auth.users WHERE id = v_uid;
  v_token_hash := public.hash_invitation_token(p_raw_token);

  SELECT * INTO v_invite
  FROM public.project_invitations
  WHERE token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation token is invalid.';
  END IF;

  IF v_invite.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer pending (status: %).', v_invite.status;
  END IF;

  IF v_invite.expires_at <= now() THEN
    UPDATE public.project_invitations SET status = 'expired' WHERE id = v_invite.id;
    INSERT INTO public.invitation_events (invitation_id, actor_id, event_type, note)
    VALUES (v_invite.id, v_uid, 'expired', 'Attempted acceptance after expiry');
    RAISE EXCEPTION 'Invitation token has expired.';
  END IF;

  IF v_invite.invitee_profile_id IS NOT NULL AND v_invite.invitee_profile_id <> v_uid THEN
    RAISE EXCEPTION 'Invitation belongs to a different user.';
  END IF;

  IF v_invite.invitee_profile_id IS NULL AND lower(COALESCE(v_user_email, '')) <> lower(v_invite.invitee_email::text) THEN
    RAISE EXCEPTION 'Signed-in email does not match invitation recipient.';
  END IF;

  -- Create accepted credit atomically inside the same transaction
  INSERT INTO public.project_credits (
    project_id,
    contributor_id,
    proposed_by,
    role_title,
    department,
    contribution_note,
    status,
    visibility,
    locked_at
  ) VALUES (
    v_invite.project_id,
    v_uid,
    v_invite.invited_by,
    v_invite.role_title,
    v_invite.department,
    COALESCE(p_contribution_note, ''),
    'accepted',
    'public',
    now()
  )
  RETURNING id INTO v_credit_id;

  INSERT INTO public.credit_confirmations (
    credit_id,
    confirmation_type,
    confirmed_by_profile_id,
    decision,
    note
  ) VALUES (
    v_credit_id,
    'contributor_acceptance',
    v_uid,
    'confirmed',
    'Accepted via invitation token'
  );

  UPDATE public.project_invitations
  SET status = 'accepted',
      invitee_profile_id = v_uid,
      accepted_at = now(),
      credit_id = v_credit_id
  WHERE id = v_invite.id;

  INSERT INTO public.invitation_events (invitation_id, actor_id, event_type, note)
  VALUES (v_invite.id, v_uid, 'accepted', 'Invitation accepted and credit created');

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (v_uid, 'invitation_accepted', 'project_invitations', v_invite.id, 'Contributor accepted project credit');

  RETURN v_credit_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_project_invitation(
  p_raw_token text,
  p_reason text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user_email text;
  v_token_hash text;
  v_invite public.project_invitations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to reject a project invitation.';
  END IF;

  SELECT email INTO v_user_email FROM auth.users WHERE id = v_uid;
  v_token_hash := public.hash_invitation_token(p_raw_token);

  SELECT * INTO v_invite
  FROM public.project_invitations
  WHERE token_hash = v_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation token is invalid.';
  END IF;

  IF v_invite.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer pending (status: %).', v_invite.status;
  END IF;

  IF v_invite.invitee_profile_id IS NOT NULL AND v_invite.invitee_profile_id <> v_uid THEN
    RAISE EXCEPTION 'Invitation belongs to a different user.';
  END IF;

  IF v_invite.invitee_profile_id IS NULL AND lower(COALESCE(v_user_email, '')) <> lower(v_invite.invitee_email::text) THEN
    RAISE EXCEPTION 'Signed-in email does not match invitation recipient.';
  END IF;

  UPDATE public.project_invitations
  SET status = 'rejected',
      rejected_at = now()
  WHERE id = v_invite.id;

  INSERT INTO public.invitation_events (invitation_id, actor_id, event_type, note)
  VALUES (v_invite.id, v_uid, 'rejected', COALESCE(NULLIF(trim(p_reason), ''), 'Declined by recipient'));

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (v_uid, 'invitation_rejected', 'project_invitations', v_invite.id, 'Recipient declined project invitation');

  RETURN v_invite.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_project_invitation(
  p_invitation_id uuid,
  p_reason text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_invite public.project_invitations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to cancel a project invitation.';
  END IF;

  SELECT * INTO v_invite
  FROM public.project_invitations
  WHERE id = p_invitation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found.';
  END IF;

  IF NOT (v_invite.invited_by = v_uid OR public.is_project_manager_or_creator(v_invite.project_id, v_uid)) THEN
    RAISE EXCEPTION 'Not authorised to cancel this invitation.';
  END IF;

  IF v_invite.status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending invitations can be cancelled (status: %).', v_invite.status;
  END IF;

  UPDATE public.project_invitations
  SET status = 'cancelled',
      cancelled_at = now()
  WHERE id = v_invite.id;

  INSERT INTO public.invitation_events (invitation_id, actor_id, event_type, note)
  VALUES (v_invite.id, v_uid, 'cancelled', COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by project sender'));

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (v_uid, 'invitation_cancelled', 'project_invitations', v_invite.id, 'Sender cancelled project invitation');

  RETURN v_invite.id;
END;
$$;

-- =============================================================================
-- 2. DUPLICATE PROJECT DETECTION RPC (RULE 11)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.find_potential_duplicate_projects(
  p_title text,
  p_release_year integer
)
RETURNS TABLE (
  id uuid,
  slug extensions.citext,
  title text,
  release_year integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pr.id, pr.slug, pr.title, pr.release_year
  FROM public.projects pr
  WHERE pr.deleted_at IS NULL
    AND pr.visibility = 'public'
    AND pr.normalized_title_key = regexp_replace(lower(p_title), '[^a-z0-9]+', '', 'g')
    AND abs(pr.release_year - p_release_year) <= 1;
$$;

GRANT EXECUTE ON FUNCTION public.hash_invitation_token(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_project_invitation(uuid, text, text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_project_invitation(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_project_invitation(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_project_invitation(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.find_potential_duplicate_projects(text, integer) TO authenticated;
-- =============================================================================
-- WIP Migration 0007: Security Hardening, State-Machine Governance & Atomic RPCs
-- Milestone 3.1B — Closes V-01..V-05 & A-01..A-11 without breaking POS flows.
-- =============================================================================

-- =============================================================================
-- 1. PRIVATE TRANSACTION LOCK SCHEMA (UNEXPLOITABLE INTERNAL OPERATION GUARDS)
-- Prevents authenticated clients from spoofing internal state via set_config().
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS wip_internal;
REVOKE ALL ON SCHEMA wip_internal FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA wip_internal TO service_role;

CREATE TABLE IF NOT EXISTS wip_internal.operation_locks (
  pid integer NOT NULL,
  xid xid8 NOT NULL,
  op_name text NOT NULL CHECK (op_name IN ('org_transfer', 'credit_confirmation', 'dispute_sync')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pid, xid, op_name)
);

REVOKE ALL ON ALL TABLES IN SCHEMA wip_internal FROM PUBLIC, anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA wip_internal TO service_role;

CREATE OR REPLACE FUNCTION wip_internal.has_lock(p_op_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = wip_internal, pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM wip_internal.operation_locks l
    WHERE l.pid = pg_backend_pid()
      AND l.xid = pg_current_xact_id()
      AND l.op_name = p_op_name
  );
$$;

REVOKE ALL ON FUNCTION wip_internal.has_lock(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION wip_internal.has_lock(text) TO service_role;

-- =============================================================================
-- 2. DISPUTE ASSET SUSPENSION SUPPORT (SAFEGUARD 2E)
-- Allows temporary suspension of private project_assets during active disputes
-- without mutating historical project_credits or credit_disputes records.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.project_asset_access_suspensions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  dispute_id uuid NOT NULL REFERENCES public.credit_disputes(id) ON DELETE CASCADE,
  suspended_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 5 AND 500),
  lifted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  lifted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_asset_suspension_active_unique
  ON public.project_asset_access_suspensions(project_id, profile_id)
  WHERE lifted_at IS NULL;

ALTER TABLE public.project_asset_access_suspensions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_asset_access_suspensions FROM anon, authenticated;
GRANT SELECT ON public.project_asset_access_suspensions TO authenticated;

CREATE POLICY asset_suspensions_select ON public.project_asset_access_suspensions
  FOR SELECT TO authenticated
  USING (
    profile_id = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
  );

-- =============================================================================
-- 3. HARDENED SECURITY DEFINER RLS PREDICATES (V-01, A-02, SECTION 2D)
-- Clamp p_uid to auth.uid() for anon/authenticated callers so arbitrary UUIDs
-- cannot be probed via PostgREST /rest/v1/rpc/*.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.are_connected(p_a uuid, p_b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_a IS NULL OR p_b IS NULL THEN false
    WHEN auth.role() IN ('anon', 'authenticated')
      AND auth.uid() IS DISTINCT FROM p_a
      AND auth.uid() IS DISTINCT FROM p_b THEN false
    WHEN p_a = p_b THEN true
    ELSE EXISTS (
      SELECT 1
      FROM public.connections c
      WHERE c.status = 'accepted'
        AND (
          (c.requester_id = p_a AND c.recipient_id = p_b)
          OR (c.requester_id = p_b AND c.recipient_id = p_a)
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_profile(p_profile_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := CASE
    WHEN auth.role() IN ('anon', 'authenticated') THEN auth.uid()
    ELSE p_uid
  END;
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = p_profile_id
      AND (
        p.visibility = 'public'
        OR p.id = v_uid
        OR (p.visibility = 'network_only' AND public.are_connected(p.id, v_uid))
      )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(
  p_org_id uuid,
  p_uid uuid,
  p_roles public.organisation_member_role[] DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := CASE
    WHEN auth.role() IN ('anon', 'authenticated') THEN auth.uid()
    ELSE p_uid
  END;
BEGIN
  IF p_org_id IS NULL OR v_uid IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.organisation_members om
    WHERE om.organisation_id = p_org_id
      AND om.profile_id = v_uid
      AND om.status = 'active'
      AND (p_roles IS NULL OR om.member_role = ANY(p_roles))
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.org_has_any_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organisation_members om
    WHERE om.organisation_id = p_org_id
  );
$$;

-- V-01 & Section 2D Fix:
-- Confidential/unlisted projects require either confirmed org link OR accepted/confirmed
-- (or previously locked disputed) contributor credit. Unaccepted proposed/claimed credits do NOT grant access.
CREATE OR REPLACE FUNCTION public.can_view_project(p_project_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := CASE
    WHEN auth.role() IN ('anon', 'authenticated') THEN auth.uid()
    ELSE p_uid
  END;
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.projects pr
    WHERE pr.id = p_project_id
      AND pr.deleted_at IS NULL
      AND (
        pr.visibility = 'public'
        OR pr.created_by = v_uid
        OR (
          v_uid IS NOT NULL AND (
            EXISTS (
              SELECT 1
              FROM public.project_credits pc
              WHERE pc.project_id = pr.id
                AND pc.contributor_id = v_uid
                AND (
                  pc.status IN ('accepted', 'confirmed')
                  OR (pc.status = 'disputed' AND pc.locked_at IS NOT NULL)
                )
            )
            OR EXISTS (
              SELECT 1
              FROM public.project_organisations po
              WHERE po.project_id = pr.id
                AND po.confirmation_status = 'confirmed'
                AND public.is_org_member(po.organisation_id, v_uid, NULL)
            )
          )
        )
      )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_project_manager_or_creator(p_project_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := CASE
    WHEN auth.role() IN ('anon', 'authenticated') THEN auth.uid()
    ELSE p_uid
  END;
BEGIN
  IF p_project_id IS NULL OR v_uid IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.projects pr
    WHERE pr.id = p_project_id
      AND pr.deleted_at IS NULL
      AND (
        pr.created_by = v_uid
        OR EXISTS (
          SELECT 1
          FROM public.project_organisations po
          WHERE po.project_id = pr.id
            AND po.confirmation_status = 'confirmed'
            AND public.is_org_member(
              po.organisation_id,
              v_uid,
              ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
            )
        )
      )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_credit(p_credit_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := CASE
    WHEN auth.role() IN ('anon', 'authenticated') THEN auth.uid()
    ELSE p_uid
  END;
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.project_credits pc
    WHERE pc.id = p_credit_id
      AND (
        pc.contributor_id = v_uid
        OR pc.proposed_by = v_uid
        OR (
          public.can_view_project(pc.project_id, v_uid)
          AND pc.is_confidential = false
          AND pc.status <> 'withdrawn'
          AND (
            pc.visibility = 'public'
            OR (pc.visibility = 'network_only' AND public.are_connected(pc.contributor_id, v_uid))
          )
        )
      )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := CASE
    WHEN auth.role() IN ('anon', 'authenticated') THEN auth.uid()
    ELSE p_uid
  END;
BEGIN
  IF p_conversation_id IS NULL OR v_uid IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.conversation_members cm
    WHERE cm.conversation_id = p_conversation_id
      AND cm.profile_id = v_uid
  );
END;
$$;

-- Safeguard 2E: Include active asset suspension check in project_assets_select
DROP POLICY IF EXISTS project_assets_select ON public.project_assets;
CREATE POLICY project_assets_select ON public.project_assets
  FOR SELECT TO anon, authenticated
  USING (
    public.can_view_project(project_id, auth.uid())
    AND (
      visibility = 'public'
      OR uploaded_by = auth.uid()
      OR public.is_project_manager_or_creator(project_id, auth.uid())
      OR (
        NOT EXISTS (
          SELECT 1
          FROM public.project_asset_access_suspensions s
          WHERE s.project_id = project_assets.project_id
            AND s.profile_id = auth.uid()
            AND s.lifted_at IS NULL
        )
        AND EXISTS (
          SELECT 1
          FROM public.project_credits pc
          WHERE pc.project_id = project_assets.project_id
            AND pc.contributor_id = auth.uid()
            AND pc.status IN ('accepted', 'confirmed')
        )
      )
    )
  );

-- =============================================================================
-- 4. ORGANISATION OWNERSHIP STATE MACHINE & IMMUTABLE CREATOR (A-03, SAFEGUARD 2A)
-- =============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS idx_organisations_single_active_owner
  ON public.organisation_members(organisation_id)
  WHERE member_role = 'owner' AND status = 'active';

CREATE OR REPLACE FUNCTION public.prevent_created_by_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') AND NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'created_by is immutable.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_organisations_immutable_creator ON public.organisations;
CREATE TRIGGER trg_organisations_immutable_creator
  BEFORE UPDATE ON public.organisations
  FOR EACH ROW EXECUTE FUNCTION public.prevent_created_by_mutation();

DROP TRIGGER IF EXISTS trg_projects_immutable_creator ON public.projects;
CREATE TRIGGER trg_projects_immutable_creator
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.prevent_created_by_mutation();

DROP POLICY IF EXISTS organisation_members_manage ON public.organisation_members;
CREATE POLICY organisation_members_manage ON public.organisation_members
  FOR ALL TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
    OR (
      profile_id = auth.uid()
      AND member_role = 'owner'
      AND status = 'active'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.created_by = auth.uid()
      )
      AND NOT public.org_has_any_member(organisation_id)
    )
  );

CREATE OR REPLACE FUNCTION public.enforce_organisation_member_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, wip_internal
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_transfer_allowed boolean := wip_internal.has_lock('org_transfer');
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') OR v_transfer_allowed THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.member_role = 'owner' THEN
      RAISE EXCEPTION 'Organisation owner cannot be deleted; transfer ownership first.';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.member_role = 'owner' THEN
      IF NOT (
        NEW.profile_id = v_uid
        AND NEW.status = 'active'
        AND EXISTS (SELECT 1 FROM public.organisations o WHERE o.id = NEW.organisation_id AND o.created_by = v_uid)
        AND NOT public.org_has_any_member(NEW.organisation_id)
      ) THEN
        RAISE EXCEPTION 'Organisation owner role can only be set at bootstrap or via transfer_organisation_ownership().';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: strictly forbid non-RPC changes to owner row or promoting anyone to owner
  IF NEW.organisation_id IS DISTINCT FROM OLD.organisation_id
     OR NEW.profile_id IS DISTINCT FROM OLD.profile_id THEN
    RAISE EXCEPTION 'Organisation membership linkage is immutable.';
  END IF;

  IF OLD.member_role = 'owner' OR NEW.member_role = 'owner' THEN
    RAISE EXCEPTION 'Organisation ownership can only change via transfer_organisation_ownership().';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_organisation_members_governance ON public.organisation_members;
CREATE TRIGGER trg_organisation_members_governance
  BEFORE INSERT OR UPDATE OR DELETE ON public.organisation_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_organisation_member_governance();

CREATE OR REPLACE FUNCTION public.transfer_organisation_ownership(
  p_organisation_id uuid,
  p_new_owner_profile_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, wip_internal, pg_catalog
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_old_owner_row_id uuid;
  v_new_owner_row_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to transfer organisation ownership.';
  END IF;

  IF p_new_owner_profile_id IS NULL OR p_new_owner_profile_id = v_uid THEN
    RAISE EXCEPTION 'New owner must be a different active member.';
  END IF;

  SELECT id INTO v_old_owner_row_id
  FROM public.organisation_members
  WHERE organisation_id = p_organisation_id
    AND profile_id = v_uid
    AND member_role = 'owner'
    AND status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the current active organisation owner can transfer ownership.';
  END IF;

  SELECT id INTO v_new_owner_row_id
  FROM public.organisation_members
  WHERE organisation_id = p_organisation_id
    AND profile_id = p_new_owner_profile_id
    AND status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user must be an active member of this organisation.';
  END IF;

  INSERT INTO wip_internal.operation_locks(pid, xid, op_name)
  VALUES (pg_backend_pid(), pg_current_xact_id(), 'org_transfer')
  ON CONFLICT DO NOTHING;

  UPDATE public.organisation_members
  SET member_role = 'admin'
  WHERE id = v_old_owner_row_id;

  UPDATE public.organisation_members
  SET member_role = 'owner'
  WHERE id = v_new_owner_row_id;

  DELETE FROM wip_internal.operation_locks
  WHERE pid = pg_backend_pid() AND xid = pg_current_xact_id() AND op_name = 'org_transfer';

  INSERT INTO public.audit_logs(actor_id, action, entity_table, entity_id, summary)
  VALUES (
    v_uid,
    'organisation_ownership_transferred',
    'organisations',
    p_organisation_id,
    'Transferred ownership to profile ' || p_new_owner_profile_id::text
  );

  RETURN p_new_owner_profile_id;
EXCEPTION
  WHEN OTHERS THEN
    DELETE FROM wip_internal.operation_locks
    WHERE pid = pg_backend_pid() AND xid = pg_current_xact_id() AND op_name = 'org_transfer';
    RAISE;
END;
$$;

-- =============================================================================
-- 5. PROJECT CREDITS COLUMN GOVERNANCE & ANTI-SELF-CONFIRMATION (V-04, A-01, 2B, 2C)
-- =============================================================================

DROP POLICY IF EXISTS project_credits_insert ON public.project_credits;
CREATE POLICY project_credits_insert ON public.project_credits
  FOR INSERT TO authenticated
  WITH CHECK (
    proposed_by = auth.uid()
    AND (
      (
        public.is_project_manager_or_creator(project_id, auth.uid())
        AND (
          (contributor_id IS DISTINCT FROM auth.uid() AND status = 'proposed')
          OR (contributor_id = auth.uid() AND status IN ('proposed', 'claimed', 'accepted'))
        )
      )
      OR (
        contributor_id = auth.uid()
        AND status = 'claimed'
        AND public.can_view_project(project_id, auth.uid())
      )
    )
  );

-- Note: Removed broken WITH CHECK (status <> 'confirmed') so contributors CAN edit
-- personal note/visibility on confirmed credits (POS-02); trigger guards status & role changes.
DROP POLICY IF EXISTS project_credits_update ON public.project_credits;
CREATE POLICY project_credits_update ON public.project_credits
  FOR UPDATE TO authenticated
  USING (
    contributor_id = auth.uid()
    OR (status = 'proposed' AND public.is_project_manager_or_creator(project_id, auth.uid()))
  )
  WITH CHECK (
    contributor_id = auth.uid()
    OR (status = 'proposed' AND public.is_project_manager_or_creator(project_id, auth.uid()))
  );

CREATE OR REPLACE FUNCTION public.enforce_project_credit_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, wip_internal
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_conf_sync boolean := wip_internal.has_lock('credit_confirmation');
  v_dispute_sync boolean := wip_internal.has_lock('dispute_sync');
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') OR v_conf_sync OR v_dispute_sync THEN
    IF NEW.status IN ('accepted', 'confirmed') AND NEW.locked_at IS NULL THEN
      NEW.locked_at := now();
    END IF;
    IF NEW.status = 'withdrawn' AND NEW.withdrawn_at IS NULL THEN
      NEW.withdrawn_at := now();
    END IF;
    RETURN NEW;
  END IF;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to modify project credits.';
  END IF;

  -- V-04: Never allow direct client INSERT or UPDATE setting status = 'confirmed'
  IF NEW.status = 'confirmed' AND (TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status) THEN
    RAISE EXCEPTION 'Credits can only become confirmed via authorised independent confirmation records.';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.contributor_id IS DISTINCT FROM v_uid AND NEW.status <> 'proposed' THEN
      RAISE EXCEPTION 'Credits created for another contributor must start as proposed.';
    END IF;
    IF NEW.status = 'accepted' AND NEW.locked_at IS NULL THEN
      NEW.locked_at := now();
    END IF;
    RETURN NEW;
  END IF;

  -- Immutable identity linkages
  IF NEW.project_id IS DISTINCT FROM OLD.project_id OR NEW.proposed_by IS DISTINCT FROM OLD.proposed_by THEN
    RAISE EXCEPTION 'Cannot reassign project_id or proposed_by on an existing credit.';
  END IF;

  IF OLD.contributor_id IS NOT NULL AND NEW.contributor_id IS DISTINCT FROM OLD.contributor_id THEN
    RAISE EXCEPTION 'Cannot reassign contributor_id once linked.';
  END IF;

  -- Contributors own accepted/confirmed/disputed/withdrawn credits exclusively
  IF OLD.status IN ('accepted', 'confirmed', 'disputed', 'withdrawn') AND v_uid IS DISTINCT FROM OLD.contributor_id THEN
    RAISE EXCEPTION 'Contributors exclusively control their accepted, confirmed, disputed, or withdrawn credits.';
  END IF;

  IF NEW.status IN ('accepted', 'withdrawn') AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF v_uid IS DISTINCT FROM NEW.contributor_id THEN
      RAISE EXCEPTION 'Only the named contributor may accept or withdraw their credit.';
    END IF;
  END IF;

  -- Section 2B: Allow contributor to edit contribution_note / visibility / confidentiality on confirmed
  -- credits, while automatically clearing confirmed badge back to accepted if attested role/dept changes.
  IF OLD.status = 'confirmed' AND v_uid = OLD.contributor_id AND NEW.status <> 'withdrawn' THEN
    IF NEW.role_title IS DISTINCT FROM OLD.role_title
       OR NEW.department IS DISTINCT FROM OLD.department
       OR NEW.role_id IS DISTINCT FROM OLD.role_id THEN
      NEW.status := 'accepted';
    END IF;
  END IF;

  IF NEW.status IN ('accepted', 'confirmed') AND NEW.locked_at IS NULL THEN
    NEW.locked_at := now();
  END IF;

  IF NEW.status = 'withdrawn' AND NEW.withdrawn_at IS NULL THEN
    NEW.withdrawn_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_project_credits_governance ON public.project_credits;
CREATE TRIGGER trg_project_credits_governance
  BEFORE INSERT OR UPDATE ON public.project_credits
  FOR EACH ROW EXECUTE FUNCTION public.enforce_project_credit_governance();

CREATE OR REPLACE FUNCTION public.enforce_confirmation_authority()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_credit public.project_credits%ROWTYPE;
  v_project public.projects%ROWTYPE;
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_credit FROM public.project_credits WHERE id = NEW.credit_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced credit does not exist.';
  END IF;

  SELECT * INTO v_project FROM public.projects WHERE id = v_credit.project_id;

  IF NEW.confirmation_type = 'contributor_acceptance' THEN
    IF NEW.confirmed_by_profile_id IS DISTINCT FROM v_credit.contributor_id THEN
      RAISE EXCEPTION 'Only the credit contributor can submit contributor_acceptance.';
    END IF;
  ELSIF NEW.confirmation_type IN ('creator_confirmation', 'organisation_confirmation') THEN
    -- Section 2C: Independent confirmation cannot be granted to oneself
    IF NEW.confirmed_by_profile_id IS NOT DISTINCT FROM v_credit.contributor_id THEN
      RAISE EXCEPTION 'Contributors cannot independently confirm their own credit; self-attested work remains accepted.';
    END IF;

    IF NEW.confirmation_type = 'creator_confirmation' THEN
      IF NEW.confirmed_by_profile_id IS DISTINCT FROM v_project.created_by THEN
        RAISE EXCEPTION 'Only the project creator can submit creator_confirmation.';
      END IF;
    ELSE
      IF NOT EXISTS (
        SELECT 1 FROM public.project_organisations po
        WHERE po.project_id = v_credit.project_id
          AND po.organisation_id = NEW.organisation_id
          AND po.confirmation_status = 'confirmed'
      ) THEN
        RAISE EXCEPTION 'Organisation is not confirmed on this project.';
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM public.organisation_members om
        WHERE om.organisation_id = NEW.organisation_id
          AND om.profile_id = NEW.confirmed_by_profile_id
          AND om.status = 'active'
          AND om.member_role IN ('owner', 'admin', 'project_manager')
      ) THEN
        RAISE EXCEPTION 'User is not an authorised representative for this organisation.';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_credit_on_confirmation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, wip_internal, pg_catalog
AS $$
BEGIN
  IF NEW.decision = 'confirmed'
     AND NEW.confirmation_type IN ('creator_confirmation', 'organisation_confirmation') THEN
    INSERT INTO wip_internal.operation_locks(pid, xid, op_name)
    VALUES (pg_backend_pid(), pg_current_xact_id(), 'credit_confirmation')
    ON CONFLICT DO NOTHING;

    UPDATE public.project_credits pc
    SET status = 'confirmed'
    WHERE pc.id = NEW.credit_id
      AND pc.status IN ('claimed', 'accepted')
      AND NOT EXISTS (
        SELECT 1 FROM public.credit_disputes cd
        WHERE cd.credit_id = pc.id AND cd.status IN ('open', 'under_review')
      );

    DELETE FROM wip_internal.operation_locks
    WHERE pid = pg_backend_pid() AND xid = pg_current_xact_id() AND op_name = 'credit_confirmation';
  END IF;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    DELETE FROM wip_internal.operation_locks
    WHERE pid = pg_backend_pid() AND xid = pg_current_xact_id() AND op_name = 'credit_confirmation';
    RAISE;
END;
$$;

DROP TRIGGER IF EXISTS trg_credit_confirmations_sync ON public.credit_confirmations;
CREATE TRIGGER trg_credit_confirmations_sync
  AFTER INSERT ON public.credit_confirmations
  FOR EACH ROW EXECUTE FUNCTION public.sync_credit_on_confirmation();

CREATE OR REPLACE FUNCTION public.sync_credit_on_dispute()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, wip_internal, pg_catalog
AS $$
BEGIN
  IF NEW.status IN ('open', 'under_review') THEN
    INSERT INTO wip_internal.operation_locks(pid, xid, op_name)
    VALUES (pg_backend_pid(), pg_current_xact_id(), 'dispute_sync')
    ON CONFLICT DO NOTHING;

    UPDATE public.project_credits
    SET status = 'disputed'
    WHERE id = NEW.credit_id AND status <> 'withdrawn';

    DELETE FROM wip_internal.operation_locks
    WHERE pid = pg_backend_pid() AND xid = pg_current_xact_id() AND op_name = 'dispute_sync';
  END IF;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    DELETE FROM wip_internal.operation_locks
    WHERE pid = pg_backend_pid() AND xid = pg_current_xact_id() AND op_name = 'dispute_sync';
    RAISE;
END;
$$;

-- Safeguard 2E RPC: Temporarily suspend/lift private asset access during active disputes + audit log
CREATE OR REPLACE FUNCTION public.manage_dispute_asset_suspension(
  p_dispute_id uuid,
  p_suspend boolean,
  p_reason text DEFAULT 'Asset access paused during active credit dispute'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_dispute public.credit_disputes%ROWTYPE;
  v_credit public.project_credits%ROWTYPE;
  v_suspension_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_dispute FROM public.credit_disputes WHERE id = p_dispute_id;
  IF NOT FOUND OR v_dispute.status NOT IN ('open', 'under_review') THEN
    RAISE EXCEPTION 'Active dispute required to manage dispute asset suspension.';
  END IF;

  SELECT * INTO v_credit FROM public.project_credits WHERE id = v_dispute.credit_id;
  IF NOT FOUND OR v_credit.contributor_id IS NULL THEN
    RAISE EXCEPTION 'Disputed credit has no linked contributor.';
  END IF;

  IF NOT public.is_project_manager_or_creator(v_credit.project_id, v_uid) THEN
    RAISE EXCEPTION 'Only authorised project managers may suspend private assets during disputes.';
  END IF;

  IF p_suspend THEN
    INSERT INTO public.project_asset_access_suspensions (
      project_id, profile_id, dispute_id, suspended_by, reason
    ) VALUES (
      v_credit.project_id, v_credit.contributor_id, v_dispute.id, v_uid,
      COALESCE(NULLIF(trim(p_reason), ''), 'Suspended during active dispute')
    )
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_suspension_id;

    INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
    VALUES (v_uid, 'dispute_asset_suspended', 'project_credits', v_credit.id, 'Paused private asset access during open dispute');
  ELSE
    UPDATE public.project_asset_access_suspensions
    SET lifted_by = v_uid, lifted_at = now()
    WHERE project_id = v_credit.project_id
      AND profile_id = v_credit.contributor_id
      AND lifted_at IS NULL
    RETURNING id INTO v_suspension_id;

    INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
    VALUES (v_uid, 'dispute_asset_restored', 'project_credits', v_credit.id, 'Restored private asset access');
  END IF;

  RETURN v_suspension_id;
END;
$$;

-- =============================================================================
-- 6. INVITATIONS SECURITY (V-05 & TOKEN COLUMN PROTECTION)
-- =============================================================================

DROP POLICY IF EXISTS project_invitations_update ON public.project_invitations;
REVOKE UPDATE ON public.project_invitations FROM authenticated;

REVOKE SELECT ON public.project_invitations FROM authenticated;
GRANT SELECT (
  id, project_id, invited_by, invitee_profile_id, invitee_email,
  role_title, department, status, expires_at, accepted_at,
  rejected_at, cancelled_at, credit_id, created_at, updated_at
) ON public.project_invitations TO authenticated;

-- =============================================================================
-- 7. CONNECTIONS, CONVERSATIONS, COMPENSATION, APPLICATIONS, RECOMMENDATIONS, GOVERNANCE
-- =============================================================================

-- V-03: Connections directional state machine
DROP POLICY IF EXISTS connections_insert_own ON public.connections;
CREATE POLICY connections_insert_own ON public.connections
  FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS connections_update_own ON public.connections;
CREATE POLICY connections_update_own ON public.connections
  FOR UPDATE TO authenticated
  USING (requester_id = auth.uid() OR recipient_id = auth.uid())
  WITH CHECK (requester_id = auth.uid() OR recipient_id = auth.uid());

CREATE OR REPLACE FUNCTION public.enforce_connection_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF NEW.requester_id IS DISTINCT FROM OLD.requester_id
     OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id THEN
    RAISE EXCEPTION 'Connection parties cannot be reassigned.';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'accepted' THEN
      IF OLD.status <> 'pending' OR v_uid IS DISTINCT FROM OLD.recipient_id THEN
        RAISE EXCEPTION 'Only the recipient can accept a pending connection request.';
      END IF;
    ELSIF NEW.status = 'declined' THEN
      IF OLD.status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending requests can be declined or cancelled.';
      END IF;
    ELSIF NEW.status = 'pending' THEN
      RAISE EXCEPTION 'Connections cannot revert to pending.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_connections_governance ON public.connections;
CREATE TRIGGER trg_connections_governance
  BEFORE UPDATE ON public.connections
  FOR EACH ROW EXECUTE FUNCTION public.enforce_connection_governance();

-- V-02, A-09 & Section 2H: Conversation membership, leave permission, 1:1 locking & blocks
GRANT DELETE ON public.conversation_members TO authenticated;

DROP POLICY IF EXISTS conversation_members_insert ON public.conversation_members;
CREATE POLICY conversation_members_insert ON public.conversation_members
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.created_by = auth.uid()
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.connections cn
      WHERE cn.status = 'blocked'
        AND (
          (cn.requester_id = auth.uid() AND cn.recipient_id = profile_id)
          OR (cn.requester_id = profile_id AND cn.recipient_id = auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS conversation_members_delete_own ON public.conversation_members;
CREATE POLICY conversation_members_delete_own ON public.conversation_members
  FOR DELETE TO authenticated
  USING (profile_id = auth.uid());

CREATE OR REPLACE FUNCTION public.enforce_conversation_member_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv public.conversations%ROWTYPE;
  v_existing_members integer;
  v_has_messages boolean;
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = NEW.conversation_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Referenced conversation does not exist.';
  END IF;

  -- Block check across ALL existing members of this conversation
  IF EXISTS (
    SELECT 1
    FROM public.conversation_members cm
    JOIN public.connections cn ON cn.status = 'blocked'
      AND (
        (cn.requester_id = NEW.profile_id AND cn.recipient_id = cm.profile_id)
        OR (cn.requester_id = cm.profile_id AND cn.recipient_id = NEW.profile_id)
      )
    WHERE cm.conversation_id = NEW.conversation_id
  ) THEN
    RAISE EXCEPTION 'Cannot add participant when a block exists.';
  END IF;

  IF v_conv.context_kind = 'direct' THEN
    SELECT count(*) INTO v_existing_members
    FROM public.conversation_members cm
    WHERE cm.conversation_id = NEW.conversation_id;

    SELECT EXISTS (
      SELECT 1 FROM public.messages m WHERE m.conversation_id = NEW.conversation_id
    ) INTO v_has_messages;

    IF v_existing_members >= 2 OR v_has_messages THEN
      RAISE EXCEPTION 'Direct 1:1 conversations cannot add new participants after creation.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_conversation_members_governance ON public.conversation_members;
CREATE TRIGGER trg_conversation_members_governance
  BEFORE INSERT ON public.conversation_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_conversation_member_governance();

DROP POLICY IF EXISTS messages_update_own ON public.messages;
CREATE POLICY messages_update_own ON public.messages
  FOR UPDATE TO authenticated
  USING (sender_id = auth.uid() AND public.is_conversation_member(conversation_id, auth.uid()))
  WITH CHECK (sender_id = auth.uid() AND public.is_conversation_member(conversation_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.enforce_message_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      JOIN public.connections cn ON cn.status = 'blocked'
        AND (
          (cn.requester_id = NEW.sender_id AND cn.recipient_id = cm.profile_id)
          OR (cn.requester_id = cm.profile_id AND cn.recipient_id = NEW.sender_id)
        )
      WHERE cm.conversation_id = NEW.conversation_id
        AND cm.profile_id <> NEW.sender_id
    ) THEN
      RAISE EXCEPTION 'Cannot send messages when a block exists between participants.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Immutable message attributes cannot be modified.';
  END IF;

  NEW.edited_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_governance ON public.messages;
CREATE TRIGGER trg_messages_governance
  BEFORE INSERT OR UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.enforce_message_governance();

-- A-04 & Section 2F: Strict compensation verification-field protection
CREATE OR REPLACE FUNCTION public.enforce_compensation_verification_lock()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') THEN
    IF NEW.is_independently_verified = true OR NEW.verification_note IS NOT NULL THEN
      RAISE EXCEPTION 'Compensation verification metadata is reserved strictly for platform verification services.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_compensation_verification_lock ON public.credit_compensation;
CREATE TRIGGER trg_compensation_verification_lock
  BEFORE INSERT OR UPDATE ON public.credit_compensation
  FOR EACH ROW EXECUTE FUNCTION public.enforce_compensation_verification_lock();

-- A-05: Application governance
CREATE OR REPLACE FUNCTION public.enforce_application_governance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_applicant boolean := (v_uid IS NOT DISTINCT FROM OLD.applicant_id);
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF NEW.opportunity_id IS DISTINCT FROM OLD.opportunity_id
     OR NEW.applicant_id IS DISTINCT FROM OLD.applicant_id THEN
    RAISE EXCEPTION 'Application identity linkage cannot be modified.';
  END IF;

  IF v_is_applicant THEN
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'withdrawn' THEN
      RAISE EXCEPTION 'Applicants may only withdraw their own application.';
    END IF;
  ELSE
    IF NEW.cover_note IS DISTINCT FROM OLD.cover_note
       OR NEW.portfolio_entry_id IS DISTINCT FROM OLD.portfolio_entry_id THEN
      RAISE EXCEPTION 'Recruiters cannot edit applicant cover notes or portfolio links.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_opportunity_applications_governance ON public.opportunity_applications;
CREATE TRIGGER trg_opportunity_applications_governance
  BEFORE UPDATE ON public.opportunity_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_application_governance();

-- A-06: Recommendation governance
DROP POLICY IF EXISTS recommendations_insert ON public.recommendations;
CREATE POLICY recommendations_insert ON public.recommendations
  FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND is_accepted_by_recipient = false);

CREATE OR REPLACE FUNCTION public.enforce_recommendation_governance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF auth.role() NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF NEW.author_id IS DISTINCT FROM OLD.author_id OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id THEN
    RAISE EXCEPTION 'Recommendation parties cannot be modified.';
  END IF;

  IF NEW.is_accepted_by_recipient IS DISTINCT FROM OLD.is_accepted_by_recipient
     AND v_uid IS DISTINCT FROM OLD.recipient_id THEN
    RAISE EXCEPTION 'Only the recommendation recipient can accept or hide a recommendation.';
  END IF;

  IF NEW.body IS DISTINCT FROM OLD.body THEN
    IF v_uid IS DISTINCT FROM OLD.author_id THEN
      RAISE EXCEPTION 'Only the recommendation author can edit body text.';
    END IF;
    NEW.is_accepted_by_recipient := false;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_recommendations_governance ON public.recommendations;
CREATE TRIGGER trg_recommendations_governance
  BEFORE UPDATE ON public.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_recommendation_governance();

-- A-07 & A-11: Initial status enforcement & immutable notification content
DROP POLICY IF EXISTS verification_cases_insert_own ON public.verification_cases;
CREATE POLICY verification_cases_insert_own ON public.verification_cases
  FOR INSERT TO authenticated
  WITH CHECK (requested_by = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS reports_insert_own ON public.reports;
CREATE POLICY reports_insert_own ON public.reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid() AND status = 'open');

DROP POLICY IF EXISTS credit_disputes_insert ON public.credit_disputes;
CREATE POLICY credit_disputes_insert ON public.credit_disputes
  FOR INSERT TO authenticated
  WITH CHECK (
    opened_by = auth.uid()
    AND status = 'open'
    AND EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (pc.contributor_id = auth.uid() OR public.is_project_manager_or_creator(pc.project_id, auth.uid()))
    )
  );

CREATE OR REPLACE FUNCTION public.enforce_notification_read_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() IN ('anon', 'authenticated') THEN
    IF NEW.recipient_id IS DISTINCT FROM OLD.recipient_id
       OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.detail IS DISTINCT FROM OLD.detail
       OR NEW.target_kind IS DISTINCT FROM OLD.target_kind
       OR NEW.target_id IS DISTINCT FROM OLD.target_id THEN
      RAISE EXCEPTION 'Notification contents are immutable; only read_at may be updated.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_read_only ON public.notifications;
CREATE TRIGGER trg_notifications_read_only
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_notification_read_only();

-- =============================================================================
-- 8. ATOMIC ONBOARDING RPC
-- =============================================================================

CREATE OR REPLACE FUNCTION public.complete_wip_onboarding(
  p_handle text,
  p_display_name text,
  p_headline text,
  p_availability public.availability_status,
  p_role_id uuid,
  p_location_city text DEFAULT '',
  p_location_label text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_handle text := lower(trim(regexp_replace(p_handle, '^@+', '')));
  v_clean_name text := trim(p_display_name);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to complete onboarding.';
  END IF;

  IF char_length(v_clean_name) < 2 THEN
    RAISE EXCEPTION 'Display name must be at least 2 characters.';
  END IF;

  IF v_clean_handle !~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$' THEN
    RAISE EXCEPTION 'Handle must be 3-64 lowercase alphanumeric characters or hyphens.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.professional_roles WHERE id = p_role_id) THEN
    RAISE EXCEPTION 'Selected primary discipline does not exist.';
  END IF;

  INSERT INTO public.profiles (
    id, handle, display_name, headline, availability, visibility
  ) VALUES (
    v_uid, v_clean_handle, v_clean_name, COALESCE(trim(p_headline), ''), COALESCE(p_availability, 'selective'), 'public'
  );

  INSERT INTO public.profile_roles (profile_id, role_id, is_primary, display_order)
  VALUES (v_uid, p_role_id, true, 0);

  IF char_length(trim(COALESCE(p_location_label, ''))) >= 2 THEN
    INSERT INTO public.profile_locations (profile_id, city, label, is_primary)
    VALUES (v_uid, COALESCE(trim(p_location_city), ''), trim(p_location_label), true);
  END IF;

  RETURN v_uid;
END;
$$;

-- =============================================================================
-- 9. FUNCTION PRIVILEGE CLEANUP & DEFAULT PRIVILEGES HARDENING (SAFEGUARD 2C)
-- =============================================================================

-- Revoke public/client execute on internal triggers, utility functions, and token hashers
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_credit_physical_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_credit_history() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_project_credit_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_confirmation_authority() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_credit_on_dispute() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_credit_on_confirmation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_portfolio_entry_ownership() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_compensation_owner_sync() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_organisation_member_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_connection_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_conversation_member_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_message_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_compensation_verification_lock() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_application_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_recommendation_governance() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_notification_read_only() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.prevent_created_by_mutation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.hash_invitation_token(text) FROM PUBLIC, anon, authenticated;

-- Keep org_has_any_member restricted to authenticated/service_role (never anon)
REVOKE ALL ON FUNCTION public.org_has_any_member(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.org_has_any_member(uuid) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.transfer_organisation_ownership(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.manage_dispute_asset_suspension(uuid, boolean, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_wip_onboarding(text, text, text, public.availability_status, uuid, text, text) TO authenticated, service_role;

-- Harden default privileges for future functions created by postgres / migration roles (Safeguard 2C)
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  GRANT EXECUTE ON FUNCTIONS TO postgres, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO postgres, service_role;
-- =============================================================================
-- WIP Migration 0008: Milestone 3.1C Targeted Security Remediation
-- Scope:
--   - R-02: Conditional & dispute-specific dispute asset suspension/restoration
--           (permits restoration after dispute resolution/dismissal/closure)
--   - R-04: Explicit REVOKE EXECUTE FROM PUBLIC, anon + scoped GRANT EXECUTE
--           across all eight M3.0/M3.1B RPCs, plus auth guard on duplicate lookup
--   - R-04B: Explicit default-privilege hardening for current & postgres roles
-- Preserves migrations 0001-0007 without modifying prior history.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. R-02: DISPUTE-SPECIFIC SUSPENSION INDEX & RESTORATION AFTER CLOSURE
-- -----------------------------------------------------------------------------

-- Scope active uniqueness per dispute so multiple independent disputes on the
-- same (project_id, profile_id) maintain independent suspension lifecycles.
-- Restoration of one dispute only lifts that dispute's active suspension row.
DROP INDEX IF EXISTS public.idx_asset_suspension_active_unique;
CREATE UNIQUE INDEX IF NOT EXISTS idx_asset_suspension_active_unique
  ON public.project_asset_access_suspensions(dispute_id, project_id, profile_id)
  WHERE lifted_at IS NULL;

CREATE OR REPLACE FUNCTION public.manage_dispute_asset_suspension(
  p_dispute_id uuid,
  p_suspend boolean,
  p_reason text DEFAULT 'Asset access paused during active credit dispute'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_dispute public.credit_disputes%ROWTYPE;
  v_credit public.project_credits%ROWTYPE;
  v_suspension_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Lock the target dispute row first to serialize concurrent state transitions
  SELECT * INTO v_dispute
  FROM public.credit_disputes
  WHERE id = p_dispute_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dispute record not found.';
  END IF;

  -- Lock the parent credit row to serialize concurrent suspension/restoration calls
  -- for the same disputed credit without taking a table-wide lock.
  SELECT * INTO v_credit
  FROM public.project_credits
  WHERE id = v_dispute.credit_id
  FOR UPDATE;

  IF NOT FOUND OR v_credit.contributor_id IS NULL THEN
    RAISE EXCEPTION 'Disputed credit has no linked contributor.';
  END IF;

  IF NOT public.is_project_manager_or_creator(v_credit.project_id, v_uid) THEN
    RAISE EXCEPTION 'Only authorised project managers may manage private asset suspensions during disputes.';
  END IF;

  IF p_suspend THEN
    -- Suspension is strictly limited to open or under-review disputes.
    IF v_dispute.status NOT IN ('open', 'under_review') THEN
      RAISE EXCEPTION 'Active dispute required to suspend private assets (current status: %).', v_dispute.status;
    END IF;

    SELECT s.id INTO v_suspension_id
    FROM public.project_asset_access_suspensions s
    WHERE s.dispute_id = v_dispute.id
      AND s.project_id = v_credit.project_id
      AND s.profile_id = v_credit.contributor_id
      AND s.lifted_at IS NULL
    FOR UPDATE;

    IF FOUND THEN
      -- Idempotent repeated suspension: keep existing active row without duplicate inserts/audit logs.
      RETURN v_suspension_id;
    END IF;

    INSERT INTO public.project_asset_access_suspensions (
      project_id, profile_id, dispute_id, suspended_by, reason
    ) VALUES (
      v_credit.project_id,
      v_credit.contributor_id,
      v_dispute.id,
      v_uid,
      COALESCE(NULLIF(trim(p_reason), ''), 'Suspended during active dispute')
    )
    RETURNING id INTO v_suspension_id;

    INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
    VALUES (
      v_uid,
      'dispute_asset_suspended',
      'project_credits',
      v_credit.id,
      'Paused private asset access for dispute ' || v_dispute.id::text
    );

    RETURN v_suspension_id;
  ELSE
    -- Restoration remains valid even after a dispute has been resolved or dismissed,
    -- and only lifts the active suspension belonging to the specified dispute.
    UPDATE public.project_asset_access_suspensions s
    SET lifted_by = v_uid,
        lifted_at = now()
    WHERE s.dispute_id = v_dispute.id
      AND s.project_id = v_credit.project_id
      AND s.profile_id = v_credit.contributor_id
      AND s.lifted_at IS NULL
    RETURNING s.id INTO v_suspension_id;

    IF NOT FOUND THEN
      -- Idempotent repeated restoration: do not write a false audit event when nothing changed.
      RETURN NULL;
    END IF;

    INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
    VALUES (
      v_uid,
      'dispute_asset_restored',
      'project_credits',
      v_credit.id,
      'Restored private asset access for dispute ' || v_dispute.id::text
    );

    RETURN v_suspension_id;
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. R-04: HARDEN DUPLICATE PROJECT LOOKUP WITH EXPLICIT AUTHENTICATION GUARD
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.find_potential_duplicate_projects(
  p_title text,
  p_release_year integer
)
RETURNS TABLE (
  id uuid,
  slug extensions.citext,
  title text,
  release_year integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions, pg_catalog
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required to search for potential duplicate projects.';
  END IF;

  RETURN QUERY
  SELECT pr.id, pr.slug, pr.title, pr.release_year
  FROM public.projects pr
  WHERE pr.deleted_at IS NULL
    AND pr.visibility = 'public'
    AND pr.normalized_title_key = regexp_replace(lower(COALESCE(p_title, '')), '[^a-z0-9]+', '', 'g')
    AND abs(pr.release_year - p_release_year) <= 1;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. R-04: EXPLICIT FUNCTION EXECUTION PRIVILEGE HARDENING (ALL 8 SENSITIVE RPCs)
-- Revoke inherited PostgreSQL default PUBLIC execution and block anon explicitly.
-- -----------------------------------------------------------------------------

-- Migration 0006 RPCs
REVOKE ALL ON FUNCTION public.create_project_invitation(uuid, text, text, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_project_invitation(uuid, text, text, text, text, integer) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.accept_project_invitation(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_project_invitation(text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.reject_project_invitation(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_project_invitation(text, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.cancel_project_invitation(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_project_invitation(uuid, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.find_potential_duplicate_projects(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_potential_duplicate_projects(text, integer) TO authenticated, service_role;

-- Migration 0007 / 0008 RPCs
REVOKE ALL ON FUNCTION public.transfer_organisation_ownership(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_organisation_ownership(uuid, uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.manage_dispute_asset_suspension(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manage_dispute_asset_suspension(uuid, boolean, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.complete_wip_onboarding(text, text, text, public.availability_status, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_wip_onboarding(text, text, text, public.availability_status, uuid, text, text) TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 4. R-04B: DEFAULT PRIVILEGES FOR CURRENT & KNOWN LOCAL MIGRATION ROLE
-- Note: Hosted environments using another migration role (e.g. supabase_admin)
-- require explicit pre-deployment role verification and corresponding statements.
-- -----------------------------------------------------------------------------

ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  GRANT EXECUTE ON FUNCTIONS TO postgres, service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO postgres, service_role;

DO $$
BEGIN
  IF current_user::text <> 'postgres' THEN
    EXECUTE 'ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated';
    EXECUTE 'ALTER DEFAULT PRIVILEGES GRANT EXECUTE ON FUNCTIONS TO service_role';
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated';
    EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO service_role';
  END IF;
END;
$$;
-- CWID Migration 0009: WIP Slates (Focused Shareable Curated Work Showcases)
-- Allows contributors to assemble focused project/credit slates (e.g. Feature Films Only,
-- Commercial Editorial) with an optional personal pitch note and unlisted/public sharing.

CREATE TABLE public.profile_slates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug extensions.citext NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  focus_label text NOT NULL DEFAULT '' CHECK (char_length(focus_label) <= 120),
  pitch_note text NOT NULL DEFAULT '' CHECK (char_length(pitch_note) <= 1200),
  share_mode text NOT NULL DEFAULT 'unlisted' CHECK (share_mode IN ('unlisted', 'public')),
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_slates_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  UNIQUE (owner_id, slug)
);

CREATE INDEX idx_profile_slates_owner_mode
  ON public.profile_slates(owner_id, share_mode, is_active, display_order);

CREATE TRIGGER trg_profile_slates_updated_at
  BEFORE UPDATE ON public.profile_slates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.profile_slate_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slate_id uuid NOT NULL REFERENCES public.profile_slates(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  credit_id uuid NOT NULL REFERENCES public.project_credits(id) ON DELETE CASCADE,
  custom_note text NOT NULL DEFAULT '' CHECK (char_length(custom_note) <= 1000),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (slate_id, credit_id)
);

CREATE INDEX idx_profile_slate_items_slate_id
  ON public.profile_slate_items(slate_id, display_order);
CREATE INDEX idx_profile_slate_items_owner_id
  ON public.profile_slate_items(owner_id);

-- Enforce strict contributor & slate ownership integrity on every Slate item
CREATE OR REPLACE FUNCTION public.enforce_slate_item_ownership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slate_owner uuid;
  v_credit_contributor uuid;
  v_credit_project uuid;
  v_credit_status public.credit_status;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.slate_id IS DISTINCT FROM OLD.slate_id
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
       OR NEW.credit_id IS DISTINCT FROM OLD.credit_id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id THEN
      RAISE EXCEPTION 'Slate item ownership and credit linkage cannot be reassigned.';
    END IF;
    RETURN NEW;
  END IF;

  SELECT s.owner_id INTO v_slate_owner
  FROM public.profile_slates s
  WHERE s.id = NEW.slate_id;

  IF v_slate_owner IS NULL OR v_slate_owner IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'Slate items may only be added to slates owned by the same profile.';
  END IF;

  SELECT pc.contributor_id, pc.project_id, pc.status
    INTO v_credit_contributor, v_credit_project, v_credit_status
  FROM public.project_credits pc
  WHERE pc.id = NEW.credit_id;

  IF v_credit_contributor IS NULL OR v_credit_contributor IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'You may only include your own WIP credits in a Slate.';
  END IF;

  IF v_credit_project IS DISTINCT FROM NEW.project_id THEN
    RAISE EXCEPTION 'Slate item project_id must match the referenced credit project.';
  END IF;

  IF v_credit_status = 'withdrawn' THEN
    RAISE EXCEPTION 'Withdrawn credits cannot be featured in a Slate.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_slate_items_ownership ON public.profile_slate_items;
CREATE TRIGGER trg_profile_slate_items_ownership
  BEFORE INSERT OR UPDATE ON public.profile_slate_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_slate_item_ownership();

ALTER TABLE public.profile_slates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_slate_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY profile_slates_select ON public.profile_slates
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (
      is_active = true
      AND public.can_view_profile(owner_id, auth.uid())
    )
  );

CREATE POLICY profile_slates_manage_own ON public.profile_slates
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY profile_slate_items_select ON public.profile_slate_items
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (
      EXISTS (
        SELECT 1 FROM public.profile_slates s
        WHERE s.id = slate_id AND s.is_active = true
      )
      AND public.can_view_profile(owner_id, auth.uid())
      AND public.can_view_credit(credit_id, auth.uid())
    )
  );

CREATE POLICY profile_slate_items_manage_own ON public.profile_slate_items
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

GRANT SELECT ON public.profile_slates, public.profile_slate_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_slates, public.profile_slate_items TO authenticated;
GRANT ALL ON public.profile_slates, public.profile_slate_items TO service_role;
-- =============================================================================
-- WIP PRODUCTION-SAFE TAXONOMY SEED DATA
-- Safe to execute on staging and production databases.
-- Contains ONLY canonical lookup tables (roles, skills, org & project categories).
-- Zero demo accounts, profiles, projects, or user data.
-- =============================================================================

INSERT INTO public.professional_roles (slug, name, category) VALUES
  ('director', 'Director', 'direction'),
  ('creative-director', 'Creative Director', 'direction'),
  ('field-producer', 'Field Producer', 'production'),
  ('executive-producer', 'Executive Producer', 'production'),
  ('producer', 'Producer', 'production'),
  ('archival-researcher', 'Archival Researcher', 'writing'),
  ('writer', 'Writer', 'writing'),
  ('cinematographer', 'Cinematographer', 'cinematography'),
  ('camera-operator', 'Camera Operator', 'cinematography'),
  ('lighting-designer', 'Lighting Designer', 'cinematography'),
  ('video-editor', 'Video Editor', 'editing'),
  ('conform-supervisor', 'Conform Supervisor', 'editing'),
  ('story-editor', 'Story Editor', 'editing'),
  ('colorist', 'Colorist', 'editing'),
  ('sound-designer', 'Sound Designer', 'sound'),
  ('art-director', 'Art Director', 'design'),
  ('motion-designer', 'Motion Designer', 'animation'),
  ('photographer', 'Photographer', 'photography')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.skills (slug, name) VALUES
  ('observational-direction', 'Observational Direction'),
  ('archival-research', 'Archival Research'),
  ('documentary-story-structure', 'Documentary Story Structure'),
  ('16mm-production-planning', '16mm Production Planning'),
  ('field-interviewing', 'Field Interviewing'),
  ('16mm-film-capture', '16mm Film Capture'),
  ('arri-alexa-mini-lf', 'ARRI Alexa Mini LF'),
  ('natural-light-cinematography', 'Natural-Light Cinematography'),
  ('anamorphic-optics', 'Anamorphic Optics'),
  ('color-pipeline-pre-vis', 'Color Pipeline Pre-vis'),
  ('long-form-offline-edit', 'Long-Form Offline Edit'),
  ('davinci-resolve-conform', 'DaVinci Resolve Conform'),
  ('documentary-pacing', 'Documentary Pacing')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.organisation_categories (slug, name) VALUES
  ('production_house', 'Production House'),
  ('creative_agency', 'Creative Agency'),
  ('studio', 'Studio'),
  ('brand', 'Brand'),
  ('publisher', 'Publisher'),
  ('creator_business', 'Creator-Led Business')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.project_categories (slug, name) VALUES
  ('film', 'Film'),
  ('documentary', 'Documentary'),
  ('advertisement', 'Advertisement'),
  ('brand_film', 'Brand Film'),
  ('digital_series', 'Digital Series'),
  ('youtube_production', 'YouTube Production'),
  ('podcast', 'Podcast'),
  ('photography_campaign', 'Photography Campaign'),
  ('publication', 'Publication'),
  ('other', 'Other')
ON CONFLICT (slug) DO NOTHING;
