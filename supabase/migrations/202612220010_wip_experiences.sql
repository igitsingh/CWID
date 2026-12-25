-- CWID Migration 0010: WIP Experiences (Milestone E1 Foundation)
-- Forward-only schema for community-led experiences, gated access details,
-- concurrency-safe reservations, and host/participant cancellation workflows.

-- =============================================================================
-- 1. TABLES & CONSTRAINTS
-- =============================================================================

CREATE TABLE public.experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug extensions.citext NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 20 AND 4000),
  category text NOT NULL CHECK (
    category IN (
      'art_craft',
      'food_beverage',
      'culture_learning',
      'personal_growth',
      'community_networking',
      'lifestyle'
    )
  ),
  cover_storage_path text NOT NULL DEFAULT '' CHECK (char_length(cover_storage_path) <= 500),
  host_kind text NOT NULL CHECK (host_kind IN ('person', 'organisation')),
  host_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  host_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 15 AND 720),
  timezone text NOT NULL DEFAULT 'Asia/Kolkata' CHECK (char_length(trim(timezone)) BETWEEN 2 AND 64),
  format text NOT NULL CHECK (format IN ('offline', 'online', 'hybrid')),
  city_label text NOT NULL DEFAULT '' CHECK (char_length(city_label) <= 120),
  public_location_summary text NOT NULL DEFAULT '' CHECK (char_length(public_location_summary) <= 180),
  capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 500),
  pricing_kind text NOT NULL DEFAULT 'free' CHECK (pricing_kind IN ('free', 'host_managed')),
  price_display text NOT NULL DEFAULT '' CHECK (char_length(price_display) <= 120),
  requirements text NOT NULL DEFAULT '' CHECK (char_length(requirements) <= 1500),
  cancellation_policy text NOT NULL DEFAULT '' CHECK (char_length(cancellation_policy) <= 1500),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT experiences_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$'),
  CONSTRAINT experiences_single_host CHECK (
    (host_kind = 'person' AND host_profile_id IS NOT NULL AND host_organisation_id IS NULL)
    OR (host_kind = 'organisation' AND host_organisation_id IS NOT NULL AND host_profile_id IS NULL)
  )
);

CREATE INDEX idx_experiences_public_upcoming
  ON public.experiences (starts_at ASC)
  WHERE status = 'published' AND visibility = 'public';
CREATE INDEX idx_experiences_category
  ON public.experiences (category, starts_at ASC);
CREATE INDEX idx_experiences_host_profile
  ON public.experiences (host_profile_id)
  WHERE host_profile_id IS NOT NULL;
CREATE INDEX idx_experiences_host_org
  ON public.experiences (host_organisation_id)
  WHERE host_organisation_id IS NOT NULL;
CREATE INDEX idx_experiences_created_by
  ON public.experiences (created_by);

CREATE TRIGGER trg_experiences_updated_at
  BEFORE UPDATE ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Isolated table for private venue addresses and online joining links.
-- Never readable by anon or unbooked users.
CREATE TABLE public.experience_access_details (
  experience_id uuid PRIMARY KEY REFERENCES public.experiences(id) ON DELETE CASCADE,
  venue_address text NOT NULL DEFAULT '' CHECK (char_length(venue_address) <= 500),
  online_joining_url text NOT NULL DEFAULT '' CHECK (char_length(online_joining_url) <= 500),
  access_notes text NOT NULL DEFAULT '' CHECK (char_length(access_notes) <= 1000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_experience_access_details_updated_at
  BEFORE UPDATE ON public.experience_access_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Reservations / participant records
CREATE TABLE public.experience_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id uuid NOT NULL REFERENCES public.experiences(id) ON DELETE CASCADE,
  participant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'confirmed' CHECK (
    status IN ('confirmed', 'cancelled_by_participant', 'cancelled_by_host')
  ),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_experience_bookings_unique_active
  ON public.experience_bookings (experience_id, participant_id)
  WHERE status = 'confirmed';
CREATE INDEX idx_experience_bookings_participant
  ON public.experience_bookings (participant_id, created_at DESC);
CREATE INDEX idx_experience_bookings_experience
  ON public.experience_bookings (experience_id, status);

CREATE TRIGGER trg_experience_bookings_updated_at
  BEFORE UPDATE ON public.experience_bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Extend existing moderation reports target_kind to include 'experience'
ALTER TABLE public.reports
  DROP CONSTRAINT IF EXISTS reports_target_kind_check;
ALTER TABLE public.reports
  ADD CONSTRAINT reports_target_kind_check CHECK (
    target_kind IN ('profile', 'organisation', 'project', 'credit', 'opportunity', 'message', 'experience')
  );

-- =============================================================================
-- 2. SECURITY DEFINER AUTHORIZATION HELPERS & INVARIANT TRIGGERS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_experience_host(
  p_experience_id uuid,
  p_uid uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_experience_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.experiences exp
      WHERE exp.id = p_experience_id
        AND (
          (exp.host_kind = 'person' AND exp.host_profile_id = p_uid)
          OR (
            exp.host_kind = 'organisation'
            AND public.is_org_member(
              exp.host_organisation_id,
              p_uid,
              ARRAY['owner','admin','project_manager']::public.organisation_member_role[]
            )
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_experience_invariants()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.created_by IS DISTINCT FROM OLD.created_by
       OR NEW.host_kind IS DISTINCT FROM OLD.host_kind
       OR NEW.host_profile_id IS DISTINCT FROM OLD.host_profile_id
       OR NEW.host_organisation_id IS DISTINCT FROM OLD.host_organisation_id THEN
      RAISE EXCEPTION 'Experience host identity cannot be reassigned.';
    END IF;

    IF OLD.status = 'cancelled' AND NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Cancelled experiences cannot change status.';
    END IF;

    IF OLD.status = 'completed' AND NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Completed experiences cannot change status.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_experiences_guard_invariants
  BEFORE INSERT OR UPDATE ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.enforce_experience_invariants();

-- =============================================================================
-- 3. ATOMIC BOOKING & CANCELLATION RPCs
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
  v_host_notify_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to reserve an experience spot.';
  END IF;

  SELECT p.display_name INTO v_participant_name
  FROM public.profiles p
  WHERE p.id = v_uid;

  IF v_participant_name IS NULL THEN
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

  IF v_exp.visibility <> 'public' THEN
    RAISE EXCEPTION 'Experience is not publicly available for reservation.';
  END IF;

  IF v_exp.status <> 'published' THEN
    RAISE EXCEPTION 'Experience is not open for reservations.';
  END IF;

  IF v_exp.starts_at <= now() THEN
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

  IF v_confirmed_count >= v_exp.capacity THEN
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
  v_is_host boolean;
  v_next_status text;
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

  v_is_host := public.is_experience_host(v_booking.experience_id, v_uid);
  IF v_booking.participant_id IS DISTINCT FROM v_uid AND NOT v_is_host THEN
    RAISE EXCEPTION 'Not authorised to cancel this reservation.';
  END IF;

  -- Idempotent return if already cancelled
  IF v_booking.status <> 'confirmed' THEN
    RETURN v_booking.id;
  END IF;

  SELECT * INTO v_exp
  FROM public.experiences exp
  WHERE exp.id = v_booking.experience_id;

  v_next_status := CASE
    WHEN v_booking.participant_id = v_uid THEN 'cancelled_by_participant'
    ELSE 'cancelled_by_host'
  END;

  UPDATE public.experience_bookings
  SET status = v_next_status
  WHERE id = v_booking.id;

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (
    v_uid,
    'experience_booking_cancelled',
    'experience_bookings',
    v_booking.id,
    'Reservation transitioned to ' || v_next_status
  );

  IF v_next_status = 'cancelled_by_participant' THEN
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
  ELSE
    INSERT INTO public.notifications (recipient_id, category, title, detail, target_kind, target_id)
    VALUES (
      v_booking.participant_id,
      'system_notice',
      'Spot cancelled by host: ' || left(v_exp.title, 120),
      'The host cancelled your reservation for this experience.',
      'experience',
      v_exp.id
    );
  END IF;

  RETURN v_booking.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_experience(
  p_experience_id uuid,
  p_reason text DEFAULT ''
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exp public.experiences%ROWTYPE;
  v_affected_count integer := 0;
  v_reason_clean text := left(coalesce(trim(p_reason), ''), 300);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to cancel an experience.';
  END IF;

  IF NOT public.is_experience_host(p_experience_id, v_uid) THEN
    RAISE EXCEPTION 'Not authorised to cancel this experience.';
  END IF;

  SELECT * INTO v_exp
  FROM public.experiences exp
  WHERE exp.id = p_experience_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Experience not found.';
  END IF;

  -- Idempotent: already cancelled experiences do not re-notify or re-log
  IF v_exp.status = 'cancelled' THEN
    RETURN 0;
  END IF;

  IF v_exp.status NOT IN ('draft', 'published') THEN
    RAISE EXCEPTION 'Only draft or published experiences can be cancelled.';
  END IF;

  UPDATE public.experiences
  SET status = 'cancelled'
  WHERE id = p_experience_id;

  WITH cancelled_rows AS (
    UPDATE public.experience_bookings eb
    SET status = 'cancelled_by_host'
    WHERE eb.experience_id = p_experience_id
      AND eb.status = 'confirmed'
    RETURNING eb.participant_id
  ),
  notified AS (
    INSERT INTO public.notifications (recipient_id, category, title, detail, target_kind, target_id)
    SELECT
      cr.participant_id,
      'system_notice',
      'Experience cancelled: ' || left(v_exp.title, 120),
      CASE
        WHEN v_reason_clean <> '' THEN 'The host cancelled this experience: ' || v_reason_clean
        ELSE 'The host cancelled this experience.'
      END,
      'experience',
      p_experience_id
    FROM cancelled_rows cr
    RETURNING 1
  )
  SELECT count(*)::integer INTO v_affected_count FROM cancelled_rows;

  INSERT INTO public.audit_logs (actor_id, action, entity_table, entity_id, summary)
  VALUES (
    v_uid,
    'experience_cancelled',
    'experiences',
    p_experience_id,
    'Host cancelled experience (' || v_affected_count || ' confirmed bookings transitioned)'
  );

  RETURN v_affected_count;
END;
$$;

-- =============================================================================
-- 4. ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- =============================================================================

ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_access_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience_bookings ENABLE ROW LEVEL SECURITY;

-- Experiences visibility & host management
DROP POLICY IF EXISTS experiences_select ON public.experiences;

CREATE POLICY experiences_select_public ON public.experiences
  FOR SELECT TO anon, authenticated
  USING (visibility = 'public' AND status = 'published');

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

CREATE POLICY experiences_insert ON public.experiences
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND visibility = 'public'
    AND (
      (host_kind = 'person' AND host_profile_id = auth.uid() AND host_organisation_id IS NULL)
      OR (
        host_kind = 'organisation'
        AND host_profile_id IS NULL
        AND host_organisation_id IS NOT NULL
        AND public.is_org_member(
          host_organisation_id,
          auth.uid(),
          ARRAY['owner','admin','project_manager']::public.organisation_member_role[]
        )
      )
    )
  );

CREATE POLICY experiences_update ON public.experiences
  FOR UPDATE TO authenticated
  USING (public.is_experience_host(experiences.id, auth.uid()))
  WITH CHECK (public.is_experience_host(experiences.id, auth.uid()));

-- Private access details: strictly host or confirmed participant
CREATE POLICY experience_access_details_select ON public.experience_access_details
  FOR SELECT TO authenticated
  USING (
    public.is_experience_host(experience_access_details.experience_id, auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.experience_bookings eb
      WHERE eb.experience_id = experience_access_details.experience_id
        AND eb.participant_id = auth.uid()
        AND eb.status = 'confirmed'
    )
  );

CREATE POLICY experience_access_details_manage_host ON public.experience_access_details
  FOR ALL TO authenticated
  USING (public.is_experience_host(experience_access_details.experience_id, auth.uid()))
  WITH CHECK (public.is_experience_host(experience_access_details.experience_id, auth.uid()));

-- Bookings: participants see own rows, hosts see bookings for their experiences;
-- all writes go exclusively through SECURITY DEFINER RPCs.
CREATE POLICY experience_bookings_select ON public.experience_bookings
  FOR SELECT TO authenticated
  USING (
    participant_id = auth.uid()
    OR public.is_experience_host(experience_bookings.experience_id, auth.uid())
  );

REVOKE ALL ON public.experiences, public.experience_access_details, public.experience_bookings FROM PUBLIC, anon;
GRANT SELECT ON public.experiences TO anon;
GRANT SELECT, INSERT, UPDATE ON public.experiences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.experience_access_details TO authenticated;
GRANT SELECT ON public.experience_bookings TO authenticated;
GRANT ALL ON public.experiences, public.experience_access_details, public.experience_bookings TO service_role;

REVOKE ALL ON FUNCTION public.is_experience_host(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_experience_host(uuid, uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.reserve_experience_spot(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reserve_experience_spot(uuid, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.cancel_experience_booking(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_experience_booking(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.cancel_experience(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_experience(uuid, text) TO authenticated, service_role;

/*
===============================================================================
DEPENDENCY-SAFE MANUAL ROLLBACK REFERENCE (NEVER AUTO-EXECUTED)
===============================================================================
-- 1. Drop triggers
DROP TRIGGER IF EXISTS trg_experience_bookings_updated_at ON public.experience_bookings;
DROP TRIGGER IF EXISTS trg_experience_access_details_updated_at ON public.experience_access_details;
DROP TRIGGER IF EXISTS trg_experiences_guard_invariants ON public.experiences;
DROP TRIGGER IF EXISTS trg_experiences_updated_at ON public.experiences;

-- 2. Drop RLS policies
DROP POLICY IF EXISTS experience_bookings_select ON public.experience_bookings;
DROP POLICY IF EXISTS experience_access_details_manage_host ON public.experience_access_details;
DROP POLICY IF EXISTS experience_access_details_select ON public.experience_access_details;
DROP POLICY IF EXISTS experiences_update ON public.experiences;
DROP POLICY IF EXISTS experiences_insert ON public.experiences;
DROP POLICY IF EXISTS experiences_select_private ON public.experiences;
DROP POLICY IF EXISTS experiences_select_public ON public.experiences;
DROP POLICY IF EXISTS experiences_select ON public.experiences;

-- 3. Drop indexes
DROP INDEX IF EXISTS public.idx_experience_bookings_experience;
DROP INDEX IF EXISTS public.idx_experience_bookings_participant;
DROP INDEX IF EXISTS public.idx_experience_bookings_unique_active;
DROP INDEX IF EXISTS public.idx_experiences_created_by;
DROP INDEX IF EXISTS public.idx_experiences_host_org;
DROP INDEX IF EXISTS public.idx_experiences_host_profile;
DROP INDEX IF EXISTS public.idx_experiences_category;
DROP INDEX IF EXISTS public.idx_experiences_public_upcoming;

-- 4. Restore reports constraint (remove 'experience')
ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_target_kind_check;
ALTER TABLE public.reports ADD CONSTRAINT reports_target_kind_check CHECK (
  target_kind IN ('profile', 'organisation', 'project', 'credit', 'opportunity', 'message')
);

-- 5. Drop tables in FK dependency order (children before parent)
DROP TABLE IF EXISTS public.experience_bookings;
DROP TABLE IF EXISTS public.experience_access_details;
DROP TABLE IF EXISTS public.experiences;

-- 6. Drop RPC & trigger functions
DROP FUNCTION IF EXISTS public.cancel_experience(uuid, text);
DROP FUNCTION IF EXISTS public.cancel_experience_booking(uuid);
DROP FUNCTION IF EXISTS public.reserve_experience_spot(uuid, text);
DROP FUNCTION IF EXISTS public.enforce_experience_invariants();
DROP FUNCTION IF EXISTS public.is_experience_host(uuid, uuid);
===============================================================================
*/
