-- CWID Migration 0012: WIP Experiences Milestone E3 (Reservations, Self-Cancel Guard, Aggregate Counts)
-- Forward-only migration. Preserves all E1/E2 tables, policies, and host cancellation RPCs.

-- =============================================================================
-- 1. RESERVE EXPERIENCE SPOT (HOST SELF-RESERVE GUARD + COMPLETED PROFILE CHECK)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.reserve_experience_spot(
  p_experience_id uuid,
  p_note text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exp public.experiences%ROWTYPE;
  v_confirmed_count integer;
  v_booking_id uuid;
  v_participant_name text;
  v_participant_handle text;
  v_host_notify_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to reserve an experience spot.';
  END IF;

  SELECT p.display_name, p.handle::text
  INTO v_participant_name, v_participant_handle
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF trim(coalesce(v_participant_name, '')) = '' OR trim(coalesce(v_participant_handle, '')) = '' THEN
    RAISE EXCEPTION 'Complete your WIP profile before reserving a spot.';
  END IF;

  -- Serialize concurrent bookings against this experience row
  SELECT * INTO v_exp
  FROM public.experiences exp
  WHERE exp.id = p_experience_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Experience not found.';
  END IF;

  IF public.is_experience_host(p_experience_id, v_uid) THEN
    RAISE EXCEPTION 'Hosts cannot reserve a spot in their own experience.';
  END IF;

  IF v_exp.visibility <> 'public' THEN
    RAISE EXCEPTION 'Experience is not publicly available for reservation.';
  END IF;

  IF v_exp.status <> 'published' THEN
    RAISE EXCEPTION 'Experience is not open for reservations.';
  END IF;

  IF v_exp.starts_at IS NULL OR v_exp.starts_at <= now() THEN
    RAISE EXCEPTION 'Reservations are closed for past or ongoing experiences.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.experience_bookings eb
    WHERE eb.experience_id = p_experience_id
      AND eb.participant_id = v_uid
      AND eb.status = 'confirmed'
  ) THEN
    RAISE EXCEPTION 'You already have a confirmed reservation for this experience.';
  END IF;

  SELECT count(*)::integer INTO v_confirmed_count
  FROM public.experience_bookings eb
  WHERE eb.experience_id = p_experience_id
    AND eb.status = 'confirmed';

  IF v_exp.capacity IS NULL OR v_confirmed_count >= v_exp.capacity THEN
    RAISE EXCEPTION 'This experience is at full capacity.';
  END IF;

  INSERT INTO public.experience_bookings (
    experience_id,
    participant_id,
    status,
    note
  ) VALUES (
    p_experience_id,
    v_uid,
    'confirmed',
    left(coalesce(trim(p_note), ''), 500)
  )
  RETURNING id INTO v_booking_id;

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (
    v_uid,
    'experience_booking_confirmed',
    'experience_bookings',
    v_booking_id,
    'Confirmed reservation for experience ' || v_exp.title
  );

  -- Notify participant
  INSERT INTO public.notifications (recipient_id, category, title, detail, target_kind, target_id)
  VALUES (
    v_uid,
    'system_notice',
    'Spot reserved: ' || left(v_exp.title, 120),
    'Your place is confirmed. Private joining details are available on the experience page.',
    'experience',
    p_experience_id
  );

  -- Notify host (creator/profile host when distinct from participant)
  v_host_notify_id := coalesce(v_exp.host_profile_id, v_exp.created_by);
  IF v_host_notify_id IS NOT NULL AND v_host_notify_id IS DISTINCT FROM v_uid THEN
    INSERT INTO public.notifications (recipient_id, category, title, detail, target_kind, target_id)
    VALUES (
      v_host_notify_id,
      'system_notice',
      'New participant for ' || left(v_exp.title, 120),
      v_participant_name || ' reserved a spot.',
      'experience',
      p_experience_id
    );
  END IF;

  RETURN v_booking_id;
END;
$$;

-- =============================================================================
-- 2. PARTICIPANT-ONLY SELF-CANCELLATION (SEPARATE FROM host_cancel_experience_booking)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.cancel_experience_booking(
  p_booking_id uuid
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
  v_notify_target uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to cancel a reservation.';
  END IF;

  SELECT * INTO v_booking
  FROM public.experience_bookings eb
  WHERE eb.id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservation not found.';
  END IF;

  IF v_booking.participant_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Not authorised to cancel this reservation.';
  END IF;

  IF v_booking.status = 'cancelled_by_participant' THEN
    RETURN v_booking.id;
  END IF;

  IF v_booking.status = 'cancelled_by_host' THEN
    RAISE EXCEPTION 'This reservation was already cancelled by the host.';
  END IF;

  IF v_booking.status <> 'confirmed' THEN
    RAISE EXCEPTION 'Only confirmed reservations can be cancelled.';
  END IF;

  SELECT * INTO v_exp
  FROM public.experiences exp
  WHERE exp.id = v_booking.experience_id;

  UPDATE public.experience_bookings
  SET status = 'cancelled_by_participant'
  WHERE id = v_booking.id;

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (
    v_uid,
    'experience_booking_cancelled',
    'experience_bookings',
    v_booking.id,
    'Reservation transitioned to cancelled_by_participant'
  );

  v_notify_target := coalesce(v_exp.host_profile_id, v_exp.created_by);
  IF v_notify_target IS NOT NULL AND v_notify_target IS DISTINCT FROM v_uid THEN
    INSERT INTO public.notifications (recipient_id, category, title, detail, target_kind, target_id)
    VALUES (
      v_notify_target,
      'system_notice',
      'Reservation cancelled: ' || left(v_exp.title, 120),
      'A participant cancelled their reservation, freeing up a spot.',
      'experience',
      v_exp.id
    );
  END IF;

  RETURN v_booking.id;
END;
$$;

-- =============================================================================
-- 3. PUBLIC AGGREGATE CONFIRMED COUNTS RPC (ZERO PII, ZERO-BOOKING INCLUSION)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_experience_confirmed_counts(
  p_experience_ids uuid[]
)
RETURNS TABLE (
  experience_id uuid,
  confirmed_count integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_experience_ids IS NULL OR cardinality(p_experience_ids) = 0 THEN
    RETURN;
  END IF;

  IF cardinality(p_experience_ids) > 100 THEN
    RAISE EXCEPTION 'Too many experience IDs requested (maximum 100).';
  END IF;

  RETURN QUERY
  WITH requested AS (
    SELECT DISTINCT u.id
    FROM unnest(p_experience_ids) AS u(id)
    WHERE u.id IS NOT NULL
  )
  SELECT
    e.id AS experience_id,
    count(eb.id)::integer AS confirmed_count
  FROM requested r
  JOIN public.experiences e
    ON e.id = r.id
   AND e.visibility = 'public'
   AND e.status = 'published'
  LEFT JOIN public.experience_bookings eb
    ON eb.experience_id = e.id
   AND eb.status = 'confirmed'
  GROUP BY e.id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_experience_confirmed_counts(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_experience_confirmed_counts(uuid[]) TO anon, authenticated, service_role;

/*
===============================================================================
DEPENDENCY-SAFE MANUAL ROLLBACK REFERENCE (NEVER AUTO-EXECUTED)
===============================================================================
DROP FUNCTION IF EXISTS public.get_experience_confirmed_counts(uuid[]);
-- Restore E1 definitions of reserve_experience_spot(uuid, text) and
-- cancel_experience_booking(uuid) from 202612220010_wip_experiences.sql if rolling back E3.
===============================================================================
*/
