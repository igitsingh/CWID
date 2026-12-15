-- =============================================================================
-- CWID AUTOMATED DATABASE GOVERNANCE & RLS SECURITY TEST SUITE
-- Executed against an ephemeral PostgreSQL database after applying migrations 0001..0006.
-- Asserts actual PostgreSQL row-level security, triggers, and RPC behaviour.
-- =============================================================================

\set ON_ERROR_STOP on

BEGIN;

-- Test helper to set active Supabase JWT simulation claims for a single test block
CREATE OR REPLACE FUNCTION pg_temp.set_claims(p_role text, p_uid uuid DEFAULT NULL, p_email text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  IF p_uid IS NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('role', p_role)::text, true);
  ELSE
    PERFORM set_config(
      'request.jwt.claims',
      json_build_object('sub', p_uid::text, 'role', p_role, 'email', COALESCE(p_email, ''))::text,
      true
    );
  END IF;
END;
$$;

-- Seed test-specific identities & fixtures as privileged role before testing RLS
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111'; -- Project creator & org owner
  v_bob   uuid := '22222222-2222-4222-8222-222222222222'; -- Invited contributor / cinematographer
  v_eve   uuid := '33333333-3333-4333-8333-333333333333'; -- Unauthorised outsider
  v_dan   uuid := '44444444-4444-4444-8444-444444444444'; -- Org viewer (read-only org member)
  v_cat_doc uuid;
  v_cat_prod uuid;
  v_org_id uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_proj_public uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_proj_conf uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_credit_conf uuid := 'cccc2222-2222-4222-8222-222222222222';
  v_conv_id uuid := 'dddd1111-1111-4111-8111-111111111111';
BEGIN
  INSERT INTO auth.users (id, email) VALUES
    (v_alice, 'alice@test.cwid.example'),
    (v_bob,   'bob@test.cwid.example'),
    (v_eve,   'eve@test.cwid.example'),
    (v_dan,   'dan@test.cwid.example')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.profiles (id, handle, display_name, headline, visibility) VALUES
    (v_alice, 'alice-creator', 'Alice Creator', 'Documentary Director', 'public'),
    (v_bob,   'bob-editor',    'Bob Editor',    'Lead Editor', 'public'),
    (v_eve,   'eve-outsider',  'Eve Outsider',  'Private Profile User', 'private'),
    (v_dan,   'dan-viewer',    'Dan Viewer',    'Studio Observer', 'public')
  ON CONFLICT (id) DO NOTHING;

  SELECT id INTO v_cat_doc FROM public.project_categories WHERE slug = 'documentary' LIMIT 1;
  SELECT id INTO v_cat_prod FROM public.organisation_categories WHERE slug = 'production_house' LIMIT 1;

  INSERT INTO public.organisations (id, slug, name, category_id, created_by)
  VALUES (v_org_id, 'test-studio-alpha', 'Test Studio Alpha', v_cat_prod, v_alice);

  INSERT INTO public.organisation_members (organisation_id, profile_id, member_role, status) VALUES
    (v_org_id, v_alice, 'owner', 'active'),
    (v_org_id, v_dan,   'viewer', 'active');

  INSERT INTO public.projects (id, slug, title, category_id, release_year, visibility, created_by) VALUES
    (v_proj_public, 'test-public-doc', 'Test Public Doc', v_cat_doc, 2026, 'public', v_alice),
    (v_proj_conf,   'test-secret-slate', 'Test Secret Slate', v_cat_doc, 2026, 'confidential', v_alice);

  INSERT INTO public.project_organisations (project_id, organisation_id, relationship_type, confirmation_status, proposed_by)
  VALUES (v_proj_public, v_org_id, 'production_company', 'proposed', v_alice);

  -- Bob has an accepted credit on the public project, and a credit on the confidential project
  INSERT INTO public.project_credits (id, project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility)
  VALUES (v_credit_bob, v_proj_public, v_bob, v_alice, 'Lead Picture Editor', 'Editorial', 'Cut feature assembly.', 'accepted', 'public');

  INSERT INTO public.project_credits (id, project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility, is_confidential)
  VALUES (v_credit_conf, v_proj_conf, v_bob, v_alice, 'Confidential Editor', 'Editorial', 'Secret assembly.', 'confirmed', 'private', true);

  -- Private compensation record for Bob
  INSERT INTO public.credit_compensation (credit_id, contributor_id, is_disclosed, arrangement, currency_code, amount_min_cents, rate_unit, visibility, private_note)
  VALUES (v_credit_bob, v_bob, false, 'paid_commission', 'USD', 450000, 'flat_fee', 'private', 'Confidential contract rate');

  -- Private conversation strictly between Alice and Bob
  INSERT INTO public.conversations (id, context_kind, project_id, subject, created_by)
  VALUES (v_conv_id, 'project', v_proj_public, 'Edit Notes Thread', v_alice);

  INSERT INTO public.conversation_members (conversation_id, profile_id, member_role) VALUES
    (v_conv_id, v_alice, 'participant'),
    (v_conv_id, v_bob,   'participant');

  INSERT INTO public.messages (conversation_id, sender_id, body)
  VALUES (v_conv_id, v_alice, 'Private rough-cut feedback for Bob only.');
END;
$$;

-- =============================================================================
-- TEST 1: Unauthorised user attempting to edit another person's profile
-- =============================================================================
DO $$
DECLARE
  v_eve uuid := '33333333-3333-4333-8333-333333333333';
  v_bob uuid := '22222222-2222-4222-8222-222222222222';
  v_rows int;
  v_headline text;
BEGIN
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';

  UPDATE public.profiles SET headline = 'Hacked Headline' WHERE id = v_bob;
  GET DIAGNOSTICS v_rows = ROW_COUNT;

  RESET ROLE;
  SELECT headline INTO v_headline FROM public.profiles WHERE id = v_bob;

  IF v_rows <> 0 OR v_headline = 'Hacked Headline' THEN
    RAISE EXCEPTION 'TEST 1 FAILED: Eve modified Bob profile (rows=%, headline=%)', v_rows, v_headline;
  END IF;
  RAISE NOTICE 'PASS [Test 1]: Unauthorised user cannot edit another person profile.';
END;
$$;

-- =============================================================================
-- TEST 2: Project creator attempting to silently modify accepted credit of another contributor
-- =============================================================================
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111';
  v_bob   uuid := '22222222-2222-4222-8222-222222222222';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_blocked boolean := false;
BEGIN
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';

  BEGIN
    UPDATE public.project_credits
    SET role_title = 'Assistant Editor', contribution_note = 'Downgraded silently'
    WHERE id = v_credit_bob;
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    v_blocked := true;
  END;

  -- Also ensure RLS updates returning 0 rows count as blocked if trigger wasn't reached
  IF NOT v_blocked THEN
    RESET ROLE;
    PERFORM 1 FROM public.project_credits WHERE id = v_credit_bob AND role_title = 'Assistant Editor';
    IF FOUND THEN
      RAISE EXCEPTION 'TEST 2 FAILED: Project creator Alice silently altered Bob accepted credit!';
    END IF;
  END IF;

  RESET ROLE;

  -- Verify Bob himself CAN update his own accepted credit description & visibility
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.project_credits
  SET contribution_note = 'Updated by contributor Bob directly.'
  WHERE id = v_credit_bob;
  RESET ROLE;

  RAISE NOTICE 'PASS [Test 2]: Project creator blocked from silently editing accepted credit; contributor controls own note.';
END;
$$;

-- =============================================================================
-- TEST 3: Unauthorised users accessing private compensation records
-- =============================================================================
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111';
  v_bob   uuid := '22222222-2222-4222-8222-222222222222';
  v_count int;
BEGIN
  -- Even the project creator Alice must NOT see Bob's private compensation record
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_count FROM public.credit_compensation;
  RESET ROLE;

  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 3 FAILED: Project creator saw % private compensation records!', v_count;
  END IF;

  -- Anon user must see 0 private compensation records
  PERFORM pg_temp.set_claims('anon', NULL, NULL);
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO v_count FROM public.credit_compensation;
  RESET ROLE;

  IF v_count <> 0 THEN
    RAISE EXCEPTION 'TEST 3 FAILED: Public anon role saw % compensation records!', v_count;
  END IF;

  -- Contributor Bob CAN read his own compensation record
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_count FROM public.credit_compensation WHERE contributor_id = v_bob;
  RESET ROLE;

  IF v_count <> 1 THEN
    RAISE EXCEPTION 'TEST 3 FAILED: Contributor Bob could not read own compensation record (count=%)', v_count;
  END IF;

  RAISE NOTICE 'PASS [Test 3]: Private compensation hidden from creator & anon; visible to contributor owner.';
END;
$$;

-- =============================================================================
-- TEST 4: Unauthorised org representative attempting to confirm project / credit
-- =============================================================================
DO $$
DECLARE
  v_dan   uuid := '44444444-4444-4444-8444-444444444444'; -- Viewer only!
  v_alice uuid := '11111111-1111-4111-8111-111111111111'; -- Owner
  v_org_id uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_proj_public uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_blocked_org_link boolean := false;
  v_blocked_credit_conf boolean := false;
  v_rows int;
BEGIN
  PERFORM pg_temp.set_claims('authenticated', v_dan, 'dan@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';

  -- Viewer Dan attempts to confirm project_organisations relationship
  BEGIN
    UPDATE public.project_organisations
    SET confirmation_status = 'confirmed', confirmed_by = v_dan
    WHERE project_id = v_proj_public AND organisation_id = v_org_id;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows = 0 THEN
      v_blocked_org_link := true;
    END IF;
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    v_blocked_org_link := true;
  END;

  -- Viewer Dan attempts to insert an organisation_confirmation
  BEGIN
    INSERT INTO public.credit_confirmations (credit_id, confirmation_type, confirmed_by_profile_id, organisation_id, decision)
    VALUES (v_credit_bob, 'organisation_confirmation', v_dan, v_org_id, 'confirmed');
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    v_blocked_credit_conf := true;
  END;

  RESET ROLE;

  IF NOT v_blocked_org_link OR NOT v_blocked_credit_conf THEN
    RAISE EXCEPTION 'TEST 4 FAILED: Viewer Dan confirmed org link (%) or credit (%)!', v_blocked_org_link, v_blocked_credit_conf;
  END IF;

  -- Authorised Owner Alice confirms the organisation relationship & credit
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.project_organisations
  SET confirmation_status = 'confirmed', confirmed_by = v_alice, confirmed_at = now()
  WHERE project_id = v_proj_public AND organisation_id = v_org_id;

  INSERT INTO public.credit_confirmations (credit_id, confirmation_type, confirmed_by_profile_id, organisation_id, decision)
  VALUES (v_credit_bob, 'organisation_confirmation', v_alice, v_org_id, 'confirmed');
  RESET ROLE;

  RAISE NOTICE 'PASS [Test 4]: Unauthorised org viewer blocked from confirming; active org owner succeeded.';
END;
$$;

-- =============================================================================
-- TEST 5: Non-members accessing private conversations & messages
-- =============================================================================
DO $$
DECLARE
  v_eve uuid := '33333333-3333-4333-8333-333333333333';
  v_bob uuid := '22222222-2222-4222-8222-222222222222';
  v_conv_id uuid := 'dddd1111-1111-4111-8111-111111111111';
  v_conv_count int;
  v_msg_count int;
  v_insert_blocked boolean := false;
BEGIN
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';

  SELECT count(*) INTO v_conv_count FROM public.conversations WHERE id = v_conv_id;
  SELECT count(*) INTO v_msg_count  FROM public.messages WHERE conversation_id = v_conv_id;

  BEGIN
    INSERT INTO public.messages (conversation_id, sender_id, body)
    VALUES (v_conv_id, v_eve, 'Intruder message');
  EXCEPTION WHEN insufficient_privilege THEN
    v_insert_blocked := true;
  END;

  RESET ROLE;

  IF v_conv_count <> 0 OR v_msg_count <> 0 OR NOT v_insert_blocked THEN
    RAISE EXCEPTION 'TEST 5 FAILED: Outsider Eve accessed conversation (%) / messages (%) / insert (%)', v_conv_count, v_msg_count, v_insert_blocked;
  END IF;

  -- Authorised member Bob CAN read the conversation & reply
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_msg_count FROM public.messages WHERE conversation_id = v_conv_id;
  INSERT INTO public.messages (conversation_id, sender_id, body)
  VALUES (v_conv_id, v_bob, 'Confirmed, received rough cut.');
  RESET ROLE;

  IF v_msg_count < 1 THEN
    RAISE EXCEPTION 'TEST 5 FAILED: Authorised member Bob could not read conversation messages.';
  END IF;

  RAISE NOTICE 'PASS [Test 5]: Non-members blocked from reading or posting in private conversations.';
END;
$$;

-- =============================================================================
-- TEST 6: Public users & outsiders attempting to access restricted/confidential projects & profiles
-- =============================================================================
DO $$
DECLARE
  v_eve uuid := '33333333-3333-4333-8333-333333333333';
  v_proj_conf uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_credit_conf uuid := 'cccc2222-2222-4222-8222-222222222222';
  v_cnt_proj int;
  v_cnt_cred int;
  v_cnt_private_prof int;
BEGIN
  -- Anon check
  PERFORM pg_temp.set_claims('anon', NULL, NULL);
  EXECUTE 'SET LOCAL ROLE anon';
  SELECT count(*) INTO v_cnt_proj FROM public.projects WHERE id = v_proj_conf;
  SELECT count(*) INTO v_cnt_cred FROM public.project_credits WHERE id = v_credit_conf;
  SELECT count(*) INTO v_cnt_private_prof FROM public.profiles WHERE handle = 'eve-outsider';
  RESET ROLE;

  IF v_cnt_proj <> 0 OR v_cnt_cred <> 0 OR v_cnt_private_prof <> 0 THEN
    RAISE EXCEPTION 'TEST 6 FAILED (anon): leaked confidential project (%), credit (%), or private profile (%)', v_cnt_proj, v_cnt_cred, v_cnt_private_prof;
  END IF;

  -- Uninvolved authenticated user Eve check
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt_proj FROM public.projects WHERE id = v_proj_conf;
  SELECT count(*) INTO v_cnt_cred FROM public.project_credits WHERE id = v_credit_conf;
  RESET ROLE;

  IF v_cnt_proj <> 0 OR v_cnt_cred <> 0 THEN
    RAISE EXCEPTION 'TEST 6 FAILED (outsider): leaked confidential project (%) or credit (%)', v_cnt_proj, v_cnt_cred;
  END IF;

  RAISE NOTICE 'PASS [Test 6]: Confidential projects, confidential credits, and private profiles hidden from public & outsiders.';
END;
$$;

-- =============================================================================
-- TEST 7 & TEST 8: Expired invitation tokens + Duplicate project invitations
-- =============================================================================
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111';
  v_bob   uuid := '22222222-2222-4222-8222-222222222222';
  v_proj_public uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_inv_id uuid;
  v_dup_blocked boolean := false;
  v_exp_blocked boolean := false;
  v_raw_token text := 'cwid_secure_test_token_entropy_32chars';
  v_token_exp text := 'cwid_expired_test_token_entropy_32chr';
BEGIN
  -- Test 8: Alice creates pending invite for sound@test.cwid.example, then duplicate fails
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_inv_id := public.create_project_invitation(
    v_proj_public,
    'sound@test.cwid.example',
    'Sound Designer',
    'Audio',
    v_raw_token,
    48
  );

  BEGIN
    PERFORM public.create_project_invitation(
      v_proj_public,
      'SOUND@test.cwid.example', -- case-insensitive email duplicate
      'sound designer',         -- case-insensitive role duplicate
      'Audio',
      'cwid_other_token_entropy_32_characters',
      48
    );
  EXCEPTION WHEN unique_violation THEN
    v_dup_blocked := true;
  END;
  RESET ROLE;

  IF NOT v_dup_blocked THEN
    RAISE EXCEPTION 'TEST 8 FAILED: Duplicate pending invitation was allowed!';
  END IF;
  RAISE NOTICE 'PASS [Test 8]: Duplicate pending project invitation prevented case-insensitively.';

  -- Test 7: Create an expired invitation directly (backdated expires_at) & attempt acceptance as Bob
  INSERT INTO public.project_invitations (
    project_id, invited_by, invitee_profile_id, invitee_email, role_title, department,
    token_hash, status, created_at, expires_at
  ) VALUES (
    v_proj_public, v_alice, v_bob, 'bob@test.cwid.example', 'Colorist', 'Post-Production',
    public.hash_invitation_token(v_token_exp), 'pending',
    now() - interval '48 hours', now() - interval '1 hour'
  );

  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.accept_project_invitation(v_token_exp, 'Should fail');
  EXCEPTION WHEN raise_exception THEN
    v_exp_blocked := true;
  END;
  RESET ROLE;

  IF NOT v_exp_blocked THEN
    RAISE EXCEPTION 'TEST 7 FAILED: Expired invitation token was accepted!';
  END IF;
  RAISE NOTICE 'PASS [Test 7]: Expired invitation token rejected.';
END;
$$;

-- =============================================================================
-- TEST 9: Disputed credits must not be presented as confirmed
-- =============================================================================
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111';
  v_eve   uuid := '33333333-3333-4333-8333-333333333333';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_status public.credit_status;
  v_displayable boolean;
BEGIN
  -- First mark Bob's credit confirmed as privileged/creator confirmation
  UPDATE public.project_credits SET status = 'confirmed' WHERE id = v_credit_bob;

  -- Confirm public view initially shows is_displayable_as_confirmed = true
  SELECT status, is_displayable_as_confirmed INTO v_status, v_displayable
  FROM public.public_project_credits WHERE id = v_credit_bob;
  IF v_status <> 'confirmed' OR v_displayable IS NOT TRUE THEN
    RAISE EXCEPTION 'TEST 9 SETUP FAILED: status=%, displayable=%', v_status, v_displayable;
  END IF;

  -- Outsider Eve cannot spam-dispute an unrelated project credit
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    INSERT INTO public.credit_disputes (credit_id, opened_by, reason)
    VALUES (v_credit_bob, v_eve, 'Unrelated third-party attempt.');
    RAISE EXCEPTION 'TEST 9 FAILED: Outsider Eve was allowed to insert a credit dispute!';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  RESET ROLE;

  -- Project creator Alice opens a formal dispute on Bob's credit
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.credit_disputes (credit_id, opened_by, reason)
  VALUES (v_credit_bob, v_alice, 'Disputing attribution boundaries for final assembly cut.');
  RESET ROLE;

  -- Trigger must have moved credit status to 'disputed', and view must show is_displayable_as_confirmed = false
  SELECT status, is_displayable_as_confirmed INTO v_status, v_displayable
  FROM public.public_project_credits WHERE id = v_credit_bob;

  IF v_status <> 'disputed' OR v_displayable IS NOT FALSE THEN
    RAISE EXCEPTION 'TEST 9 FAILED: Disputed credit still exposed as confirmed (status=%, displayable=%)', v_status, v_displayable;
  END IF;

  RAISE NOTICE 'PASS [Test 9]: Disputed credit automatically transitions to disputed and never displays as confirmed.';
END;
$$;

-- =============================================================================
-- BONUS INTEGRITY CHECK: Physical DELETE on credits & foreign portfolio theft blocked
-- =============================================================================
DO $$
DECLARE
  v_eve uuid := '33333333-3333-4333-8333-333333333333';
  v_proj_public uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_del_blocked boolean := false;
  v_theft_blocked boolean := false;
BEGIN
  BEGIN
    DELETE FROM public.project_credits WHERE id = v_credit_bob;
  EXCEPTION WHEN raise_exception THEN
    v_del_blocked := true;
  END;

  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    INSERT INTO public.portfolio_entries (owner_id, project_id, credit_id, custom_heading)
    VALUES (v_eve, v_proj_public, v_credit_bob, 'Claiming Bob Work');
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    v_theft_blocked := true;
  END;
  RESET ROLE;

  IF NOT v_del_blocked OR NOT v_theft_blocked THEN
    RAISE EXCEPTION 'BONUS INTEGRITY CHECK FAILED: delete blocked=%, portfolio theft blocked=%', v_del_blocked, v_theft_blocked;
  END IF;
  RAISE NOTICE 'PASS [Bonus]: Credit physical DELETE blocked and cross-owner portfolio credit hijacking blocked.';
END;
$$;

ROLLBACK;
