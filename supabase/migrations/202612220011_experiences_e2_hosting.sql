-- CWID Migration 0011: WIP Experiences Milestone E2 (Hosting, Capacity Guard, Storage, Participant RPCs)
-- Forward-only migration. Preserves all E1 tables, policies, and RPCs.

-- =============================================================================
-- 1. DRAFT-FRIENDLY NULLABILITY & PUBLISH-TIME CHECK CONSTRAINTS
-- =============================================================================
-- Drafts must not require fabricated dates, durations, capacities, or placeholder
-- descriptions. Publish-time CHECK constraints guarantee complete data before publishing.

ALTER TABLE public.experiences
  DROP CONSTRAINT IF EXISTS experiences_description_check;

ALTER TABLE public.experiences
  ALTER COLUMN starts_at DROP NOT NULL,
  ALTER COLUMN duration_minutes DROP NOT NULL,
  ALTER COLUMN capacity DROP NOT NULL;

ALTER TABLE public.experiences
  DROP CONSTRAINT IF EXISTS experiences_duration_minutes_check,
  DROP CONSTRAINT IF EXISTS experiences_capacity_check;

ALTER TABLE public.experiences
  ADD CONSTRAINT experiences_description_publish_check CHECK (
    (status = 'draft' AND char_length(trim(description)) <= 4000)
    OR (status <> 'draft' AND char_length(trim(description)) BETWEEN 20 AND 4000)
  ),
  ADD CONSTRAINT experiences_starts_at_publish_check CHECK (
    status = 'draft' OR starts_at IS NOT NULL
  ),
  ADD CONSTRAINT experiences_duration_minutes_check CHECK (
    (duration_minutes IS NULL AND status = 'draft')
    OR (duration_minutes IS NOT NULL AND duration_minutes BETWEEN 15 AND 720)
  ),
  ADD CONSTRAINT experiences_capacity_check CHECK (
    (capacity IS NULL AND status = 'draft')
    OR (capacity IS NOT NULL AND capacity BETWEEN 1 AND 500)
  );

-- =============================================================================
-- 1B. FIX SELECT POLICY FOR DRAFT INSERT ... RETURNING
-- =============================================================================
-- On INSERT ... RETURNING for a draft, a STABLE function querying public.experiences
-- cannot see the uncommitted row. Evaluating host columns directly on the row avoids
-- re-querying public.experiences while preserving identical host & participant rules.

DROP POLICY IF EXISTS experiences_select_private ON public.experiences;
CREATE POLICY experiences_select_private ON public.experiences
  FOR SELECT TO authenticated
  USING (
    (host_kind = 'person' AND host_profile_id = auth.uid())
    OR (
      host_kind = 'organisation'
      AND public.is_org_member(
        host_organisation_id,
        auth.uid(),
        ARRAY['owner','admin','project_manager']::public.organisation_member_role[]
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.experience_bookings eb
      WHERE eb.experience_id = experiences.id
        AND eb.participant_id = auth.uid()
    )
  );

-- =============================================================================
-- 2. DATABASE-LEVEL CAPACITY INVARIANT TRIGGER
-- =============================================================================
-- Prevents reducing capacity below the current number of confirmed reservations.
-- Row-level UPDATE lock on public.experiences serializes against reserve_experience_spot().

CREATE OR REPLACE FUNCTION public.enforce_experience_capacity_invariant()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_confirmed_count integer;
BEGIN
  IF NEW.capacity IS NOT NULL AND (OLD.capacity IS NULL OR NEW.capacity < OLD.capacity) THEN
    SELECT count(*)::integer INTO v_confirmed_count
    FROM public.experience_bookings eb
    WHERE eb.experience_id = NEW.id
      AND eb.status = 'confirmed';

    IF NEW.capacity < v_confirmed_count THEN
      RAISE EXCEPTION 'Capacity (%) cannot be lower than confirmed participants (%).',
        NEW.capacity, v_confirmed_count;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_experiences_capacity_invariant ON public.experiences;
CREATE TRIGGER trg_experiences_capacity_invariant
  BEFORE UPDATE OF capacity ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.enforce_experience_capacity_invariant();

-- =============================================================================
-- 3. HOST PARTICIPANT LIST RPC (STRICT 6-FIELD BOUNDARY)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_experience_participants(
  p_experience_id uuid
)
RETURNS TABLE (
  booking_id uuid,
  display_name text,
  handle text,
  status text,
  note text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to view experience participants.';
  END IF;

  IF NOT public.is_experience_host(p_experience_id, v_uid) THEN
    RAISE EXCEPTION 'Not authorised to view participants for this experience.';
  END IF;

  RETURN QUERY
  SELECT
    eb.id AS booking_id,
    p.display_name::text AS display_name,
    CASE
      WHEN p.visibility = 'public' THEN p.handle::text
      ELSE NULL
    END AS handle,
    eb.status::text AS status,
    eb.note::text AS note,
    eb.created_at AS created_at
  FROM public.experience_bookings eb
  JOIN public.profiles p ON p.id = eb.participant_id
  WHERE eb.experience_id = p_experience_id
  ORDER BY eb.created_at DESC;
END;
$$;

-- =============================================================================
-- 4. HOST INDIVIDUAL BOOKING CANCELLATION RPC
-- =============================================================================
-- Separate from participant self-cancellation (cancel_experience_booking).
-- Exact status semantics:
--   confirmed                -> cancelled_by_host (+ audit log + notification)
--   cancelled_by_host        -> idempotent return (no duplicate log/notification)
--   cancelled_by_participant -> rejected (never converted to host cancellation)
--   any other state          -> rejected safely

CREATE OR REPLACE FUNCTION public.host_cancel_experience_booking(
  p_booking_id uuid,
  p_reason text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_booking public.experience_bookings%ROWTYPE;
  v_exp public.experiences%ROWTYPE;
  v_reason_clean text := left(coalesce(trim(p_reason), ''), 300);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to cancel a participant booking.';
  END IF;

  SELECT * INTO v_booking
  FROM public.experience_bookings eb
  WHERE eb.id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.';
  END IF;

  IF NOT public.is_experience_host(v_booking.experience_id, v_uid) THEN
    RAISE EXCEPTION 'Not authorised to cancel bookings for this experience.';
  END IF;

  IF v_booking.status = 'cancelled_by_host' THEN
    RETURN v_booking.id;
  END IF;

  IF v_booking.status = 'cancelled_by_participant' THEN
    RAISE EXCEPTION 'Participant has already cancelled this reservation.';
  END IF;

  IF v_booking.status <> 'confirmed' THEN
    RAISE EXCEPTION 'Only confirmed bookings can be cancelled by the host.';
  END IF;

  SELECT * INTO v_exp
  FROM public.experiences exp
  WHERE exp.id = v_booking.experience_id;

  UPDATE public.experience_bookings
  SET status = 'cancelled_by_host'
  WHERE id = v_booking.id;

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (
    v_uid,
    'experience_booking_cancelled_by_host',
    'experience_bookings',
    v_booking.id,
    'Host cancelled participant booking for experience ' || v_exp.title
  );

  INSERT INTO public.notifications (recipient_id, category, title, detail, target_kind, target_id)
  VALUES (
    v_booking.participant_id,
    'system_notice',
    'Spot cancelled by host: ' || left(v_exp.title, 120),
    CASE
      WHEN v_reason_clean <> '' THEN 'The host cancelled your reservation: ' || v_reason_clean
      ELSE 'The host cancelled your reservation for this experience.'
    END,
    'experience',
    v_exp.id
  );

  RETURN v_booking.id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_experience_participants(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_experience_participants(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.host_cancel_experience_booking(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.host_cancel_experience_booking(uuid, text) TO authenticated, service_role;

-- =============================================================================
-- 5. DEDICATED EXPERIENCE COVERS STORAGE BUCKET & RLS
-- =============================================================================
-- Separate from project-artwork. Public read is intentional for cover images only.
-- Write/update/delete strictly scoped to authenticated owner folder (<auth.uid()>/...).

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'experience-covers',
      'experience-covers',
      true,
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    BEGIN
      EXECUTE $p$
        DROP POLICY IF EXISTS wip_experience_covers_public_read ON storage.objects;
        CREATE POLICY wip_experience_covers_public_read ON storage.objects
          FOR SELECT TO anon, authenticated
          USING (bucket_id = 'experience-covers');

        DROP POLICY IF EXISTS wip_experience_covers_owner_insert ON storage.objects;
        CREATE POLICY wip_experience_covers_owner_insert ON storage.objects
          FOR INSERT TO authenticated
          WITH CHECK (
            bucket_id = 'experience-covers'
            AND (storage.foldername(name))[1] = auth.uid()::text
          );

        DROP POLICY IF EXISTS wip_experience_covers_owner_update ON storage.objects;
        CREATE POLICY wip_experience_covers_owner_update ON storage.objects
          FOR UPDATE TO authenticated
          USING (
            bucket_id = 'experience-covers'
            AND (storage.foldername(name))[1] = auth.uid()::text
          )
          WITH CHECK (
            bucket_id = 'experience-covers'
            AND (storage.foldername(name))[1] = auth.uid()::text
          );

        DROP POLICY IF EXISTS wip_experience_covers_owner_delete ON storage.objects;
        CREATE POLICY wip_experience_covers_owner_delete ON storage.objects
          FOR DELETE TO authenticated
          USING (
            bucket_id = 'experience-covers'
            AND (storage.foldername(name))[1] = auth.uid()::text
          );
      $p$;
    EXCEPTION
      WHEN insufficient_privilege THEN
        RAISE NOTICE 'Skipping storage.objects policies for experience-covers (manage via Supabase Storage if needed).';
    END;
  END IF;
END;
$$;

/*
===============================================================================
DEPENDENCY-SAFE MANUAL ROLLBACK REFERENCE (NEVER AUTO-EXECUTED)
===============================================================================
-- 1. Drop storage policies (and optionally bucket if empty)
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS wip_experience_covers_owner_delete ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS wip_experience_covers_owner_update ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS wip_experience_covers_owner_insert ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS wip_experience_covers_public_read ON storage.objects';
  END IF;
END;
$$;

-- 2. Restore E1 experiences_select_private & drop E2 functions & trigger
DROP POLICY IF EXISTS experiences_select_private ON public.experiences;
CREATE POLICY experiences_select_private ON public.experiences
  FOR SELECT TO authenticated
  USING (
    public.is_experience_host(experiences.id, auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.experience_bookings eb
      WHERE eb.experience_id = experiences.id
        AND eb.participant_id = auth.uid()
    )
  );

DROP TRIGGER IF EXISTS trg_experiences_capacity_invariant ON public.experiences;
DROP FUNCTION IF EXISTS public.enforce_experience_capacity_invariant();
DROP FUNCTION IF EXISTS public.host_cancel_experience_booking(uuid, text);
DROP FUNCTION IF EXISTS public.get_experience_participants(uuid);

-- 3. Restore E1 NOT NULL & CHECK constraints (requires no draft rows with NULLs)
ALTER TABLE public.experiences
  DROP CONSTRAINT IF EXISTS experiences_capacity_check,
  DROP CONSTRAINT IF EXISTS experiences_duration_minutes_check,
  DROP CONSTRAINT IF EXISTS experiences_starts_at_publish_check,
  DROP CONSTRAINT IF EXISTS experiences_description_publish_check;

ALTER TABLE public.experiences
  ALTER COLUMN capacity SET NOT NULL,
  ALTER COLUMN duration_minutes SET NOT NULL,
  ALTER COLUMN starts_at SET NOT NULL;

ALTER TABLE public.experiences
  ADD CONSTRAINT experiences_description_check CHECK (char_length(trim(description)) BETWEEN 20 AND 4000),
  ADD CONSTRAINT experiences_duration_minutes_check CHECK (duration_minutes BETWEEN 15 AND 720),
  ADD CONSTRAINT experiences_capacity_check CHECK (capacity BETWEEN 1 AND 500);
===============================================================================
*/
