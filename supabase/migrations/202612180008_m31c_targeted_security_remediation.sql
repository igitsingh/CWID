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
