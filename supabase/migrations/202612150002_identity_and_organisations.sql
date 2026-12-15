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
