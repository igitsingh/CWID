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
