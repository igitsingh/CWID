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
