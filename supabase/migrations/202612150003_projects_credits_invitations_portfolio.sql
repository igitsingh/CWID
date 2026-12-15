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
