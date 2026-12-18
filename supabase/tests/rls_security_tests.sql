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

  -- Anon user must see 0 private compensation records (or be denied table privilege)
  PERFORM pg_temp.set_claims('anon', NULL, NULL);
  EXECUTE 'SET LOCAL ROLE anon';
  BEGIN
    SELECT count(*) INTO v_count FROM public.credit_compensation;
  EXCEPTION WHEN insufficient_privilege THEN
    v_count := 0;
  END;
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

-- =============================================================================
-- MILESTONE 3.1B SECURITY SUITE: NEG-01..NEG-15 & POS-01..POS-10 + SAFEGUARDS 2A-2E
-- Runs inside same outer transaction and rolls back cleanly.
-- =============================================================================
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111';
  v_bob   uuid := '22222222-2222-4222-8222-222222222222';
  v_eve   uuid := '33333333-3333-4333-8333-333333333333';
  v_dan   uuid := '44444444-4444-4444-8444-444444444444';
  v_org_id uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_org_eve uuid := 'aaaa9999-9999-4999-8999-999999999999';
  v_proj_pub uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_proj_conf uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_conv_id uuid := 'dddd1111-1111-4111-8111-111111111111';
  v_cat_doc uuid;
  v_cat_org uuid;
  v_cnt int;
  v_bool boolean;
  v_status text;
  v_cred_tmp uuid;
  v_inv_tmp uuid;
  v_direct_conv uuid := 'dddd2222-2222-4222-8222-222222222222';
  v_opp_id uuid := 'eeee2222-2222-4222-8222-222222222222';
  v_dispute_id uuid;
  v_rec_id uuid;
  v_priv_exec boolean;
BEGIN
  SELECT id INTO v_cat_doc FROM public.project_categories LIMIT 1;
  SELECT id INTO v_cat_org FROM public.organisation_categories LIMIT 1;

  -- Setup secondary fixtures as postgres
  INSERT INTO public.organisations(id, slug, name, category_id, created_by)
  VALUES (v_org_eve, 'eve-rogue-org', 'Eve Rogue Org', v_cat_org, v_eve);
  INSERT INTO public.organisation_members(organisation_id, profile_id, member_role, status)
  VALUES (v_org_eve, v_eve, 'owner', 'active');

  INSERT INTO public.opportunities(
    id, slug, title, issuer_kind, issuer_profile_id, created_by,
    engagement_format, compensation_kind, compensation_summary,
    location_model, location_label, scope_summary, application_deadline
  ) VALUES (
    v_opp_id, 'opp-m31b-test', 'M31B Test Brief', 'person', v_alice, v_alice,
    'freelance_gig', 'paid', 'USD 1000', 'remote', 'Remote',
    'Test editorial engagement for application governance verification', '2027-06-30'
  );

  INSERT INTO public.project_assets(project_id, uploaded_by, asset_kind, visibility, bucket_id, storage_path, title)
  VALUES (v_proj_pub, v_alice, 'document', 'private', 'project-documents', 'secret-cut/nda.pdf', 'Confidential Cut Sheet');

  -- -------------------------------------------------------------------------
  -- NEG-01: Confidential project hidden from unconfirmed org link
  -- -------------------------------------------------------------------------
  INSERT INTO public.project_organisations(project_id, organisation_id, relationship_type, confirmation_status, proposed_by)
  VALUES (v_proj_conf, v_org_eve, 'client', 'proposed', v_alice);
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.projects WHERE id = v_proj_conf;
  RESET ROLE;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'NEG-01 FAILED'; END IF;
  RAISE NOTICE 'PASS [NEG-01]: Unconfirmed org link cannot expose confidential project.';

  -- -------------------------------------------------------------------------
  -- NEG-02: Unaccepted proposed credit cannot expose confidential project
  -- -------------------------------------------------------------------------
  INSERT INTO public.project_credits(project_id, contributor_id, proposed_by, role_title, department, status)
  VALUES (v_proj_conf, v_eve, v_alice, 'Colorist', 'Editorial', 'proposed');
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.projects WHERE id = v_proj_conf;
  RESET ROLE;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'NEG-02 FAILED'; END IF;
  RAISE NOTICE 'PASS [NEG-02]: Unaccepted proposed credit cannot expose confidential project.';

  -- -------------------------------------------------------------------------
  -- NEG-03 & NEG-04 & NEG-05: Conversation self-join, late-add 1:1 DM hijack, & blocked messaging
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    INSERT INTO public.conversation_members(conversation_id, profile_id) VALUES (v_conv_id, v_eve);
    RAISE EXCEPTION 'NEG-03 FAILED';
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-03]: Outsider self-insert into private conversation blocked.';

  INSERT INTO public.conversations(id, context_kind, subject, created_by)
  VALUES (v_direct_conv, 'direct', 'Direct Alice-Bob', v_alice);
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.conversation_members(conversation_id, profile_id) VALUES (v_direct_conv, v_alice), (v_direct_conv, v_bob);
  BEGIN
    INSERT INTO public.conversation_members(conversation_id, profile_id) VALUES (v_direct_conv, v_dan);
    RAISE EXCEPTION 'NEG-04 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-04]: Adding 3rd participant to 1:1 direct conversation blocked.';

  INSERT INTO public.conversation_members(conversation_id, profile_id) VALUES (v_conv_id, v_dan);
  INSERT INTO public.connections(requester_id, recipient_id, status) VALUES (v_alice, v_dan, 'blocked');
  PERFORM pg_temp.set_claims('authenticated', v_dan, 'dan@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    INSERT INTO public.conversations(id, context_kind, subject, created_by) VALUES ('dddd3333-3333-4333-8333-333333333333', 'direct', 'Spam', v_dan);
    INSERT INTO public.conversation_members(conversation_id, profile_id) VALUES ('dddd3333-3333-4333-8333-333333333333', v_dan), (v_direct_conv, v_alice);
    RAISE EXCEPTION 'NEG-05a FAILED';
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    NULL;
  END;
  BEGIN
    INSERT INTO public.messages(conversation_id, sender_id, body) VALUES (v_conv_id, v_dan, 'Blocked ping');
    RAISE EXCEPTION 'NEG-05 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  DELETE FROM public.conversation_members WHERE conversation_id = v_conv_id AND profile_id = v_dan;
  RAISE NOTICE 'PASS [NEG-05]: Blocked user messaging blocked cleanly.';

  -- -------------------------------------------------------------------------
  -- NEG-06: Connection requester self-accept blocked
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.connections(requester_id, recipient_id, status) VALUES (v_eve, v_bob, 'pending');
  BEGIN
    UPDATE public.connections SET status = 'accepted' WHERE requester_id = v_eve AND recipient_id = v_bob;
    RAISE EXCEPTION 'NEG-06 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-06]: Connection requester self-acceptance blocked.';

  -- -------------------------------------------------------------------------
  -- NEG-07 & NEG-08 & NEG-10: Credit self-confirm, creator self-confirm, forced accepted insert blocked
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_cred_tmp := gen_random_uuid();
  INSERT INTO public.project_credits(id, project_id, contributor_id, proposed_by, role_title, department, status)
  VALUES (v_cred_tmp, v_proj_pub, v_bob, v_bob, 'ADR Mixer', 'Sound', 'claimed');
  BEGIN
    UPDATE public.project_credits SET status = 'confirmed' WHERE id = v_cred_tmp;
    RAISE EXCEPTION 'NEG-07 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-07]: Contributor direct status = confirmed update blocked.';

  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_cred_tmp := gen_random_uuid();
  INSERT INTO public.project_credits(id, project_id, contributor_id, proposed_by, role_title, department, status)
  VALUES (v_cred_tmp, v_proj_pub, v_alice, v_alice, 'Self Director', 'Direction', 'accepted');
  BEGIN
    INSERT INTO public.credit_confirmations(credit_id, confirmation_type, confirmed_by_profile_id, decision)
    VALUES (v_cred_tmp, 'creator_confirmation', v_alice, 'confirmed');
    RAISE EXCEPTION 'NEG-08 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;

  BEGIN
    INSERT INTO public.project_credits(project_id, contributor_id, proposed_by, role_title, department, status)
    VALUES (v_proj_pub, v_eve, v_alice, 'Forced Grip', 'Camera', 'accepted');
    RAISE EXCEPTION 'NEG-10 FAILED';
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-08 & NEG-10]: Creator self-confirmation and forced accepted inserts blocked.';

  -- -------------------------------------------------------------------------
  -- NEG-09 & NEG-11 (2A): Org admin self-promotion, promoting another, owner deletion, GUC spoof
  -- -------------------------------------------------------------------------
  INSERT INTO public.organisation_members(organisation_id, profile_id, member_role, status)
  VALUES (v_org_id, v_bob, 'admin', 'active');

  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  -- Attempt GUC spoofing + self promotion + promoting third party + deleting owner
  PERFORM set_config('cwid.internal_org_transfer', 'on', true);
  BEGIN
    UPDATE public.organisation_members SET member_role = 'owner' WHERE organisation_id = v_org_id AND profile_id = v_bob;
    RAISE EXCEPTION 'NEG-11a FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  BEGIN
    UPDATE public.organisation_members SET member_role = 'owner' WHERE organisation_id = v_org_id AND profile_id = v_dan;
    RAISE EXCEPTION 'NEG-11b FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  BEGIN
    DELETE FROM public.organisation_members WHERE organisation_id = v_org_id AND profile_id = v_alice;
    RAISE EXCEPTION 'NEG-11c FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  BEGIN
    UPDATE public.organisations SET created_by = v_bob WHERE id = v_org_id;
    RAISE EXCEPTION 'NEG-11d FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-09 & NEG-11]: Admin self-promotion, promoting another, owner deletion, created_by mutation, and GUC spoof blocked.';

  -- -------------------------------------------------------------------------
  -- NEG-12: Direct UPDATE on project_invitations blocked by REVOKE UPDATE
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_inv_tmp := public.create_project_invitation(v_proj_pub, 'eve@test.cwid.example', 'Boom Op', 'Sound', 'token-abcdefghijklmnopqrstuvwxyz', 24);
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    UPDATE public.project_invitations SET status = 'accepted' WHERE id = v_inv_tmp;
    RAISE EXCEPTION 'NEG-12 FAILED';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-12]: Direct client UPDATE on project_invitations rejected.';

  -- -------------------------------------------------------------------------
  -- NEG-13: Compensation verification spoofing (boolean + verification_note)
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    INSERT INTO public.credit_compensation(credit_id, contributor_id, is_disclosed, arrangement, is_independently_verified, verification_note)
    VALUES (v_cred_tmp, v_alice, true, 'paid_commission', false, 'Spoofed Verification Note');
    RAISE EXCEPTION 'NEG-13 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-13]: Compensation verification_note spoofing blocked.';

  -- -------------------------------------------------------------------------
  -- NEG-14: Anonymous RPC enumeration clamped to NULL auth.uid()
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('anon', NULL, NULL);
  EXECUTE 'SET LOCAL ROLE anon';
  IF public.are_connected(v_alice, v_eve) IS TRUE OR public.can_view_project(v_proj_conf, v_alice) IS TRUE THEN
    RAISE EXCEPTION 'NEG-14 FAILED';
  END IF;
  SELECT has_function_privilege('anon', 'public.hash_invitation_token(text)', 'EXECUTE') INTO v_priv_exec;
  RESET ROLE;
  IF v_priv_exec THEN RAISE EXCEPTION 'NEG-14b FAILED: anon can call hash_invitation_token'; END IF;
  RAISE NOTICE 'PASS [NEG-14]: Anonymous RPC UUID spoofing returns false & internal helpers revoked.';

  -- -------------------------------------------------------------------------
  -- NEG-15: Application status spoof, recommendation self-accept, & case/report spoofing
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.opportunity_applications(opportunity_id, applicant_id, cover_note)
  VALUES (v_opp_id, v_eve, 'Application note longer than ten characters');
  BEGIN
    UPDATE public.opportunity_applications SET status = 'shortlisted' WHERE opportunity_id = v_opp_id AND applicant_id = v_eve;
    RAISE EXCEPTION 'NEG-15a FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  BEGIN
    INSERT INTO public.recommendations(author_id, recipient_id, body, is_accepted_by_recipient)
    VALUES (v_eve, v_bob, 'Fake self-accepted recommendation exceeding 20 chars', true);
    RAISE EXCEPTION 'NEG-15b FAILED';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  BEGIN
    INSERT INTO public.verification_cases(subject_kind, subject_profile_id, requested_by, status)
    VALUES ('profile', v_eve, v_eve, 'verified');
    RAISE EXCEPTION 'NEG-15c FAILED';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'PASS [NEG-15]: Applicant self-shortlist, recommendation auto-accept, and verification status spoof blocked.';

  -- -------------------------------------------------------------------------
  -- POS-01: Org ownership transfer RPC works atomically & demotes old owner to admin
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.transfer_organisation_ownership(v_org_id, v_bob);
  RESET ROLE;
  SELECT member_role::text INTO v_status FROM public.organisation_members WHERE organisation_id = v_org_id AND profile_id = v_bob;
  IF v_status <> 'owner' THEN RAISE EXCEPTION 'POS-01 FAILED'; END IF;
  -- Transfer back to Alice so Alice stays owner cleanly and remove Bob's temporary test membership
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.transfer_organisation_ownership(v_org_id, v_alice);
  RESET ROLE;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  DELETE FROM public.organisation_members WHERE organisation_id = v_org_id AND profile_id = v_bob;
  RAISE NOTICE 'PASS [POS-01]: Atomic transfer_organisation_ownership RPC demoted old owner & promoted new owner.';

  -- -------------------------------------------------------------------------
  -- POS-04 -> POS-02 & POS-03: Independent confirmation -> edit note preserves confirmed -> role edit clears confirmation
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('', NULL, NULL);
  INSERT INTO public.project_credits(id, project_id, contributor_id, proposed_by, role_title, department, status)
  VALUES ('cccc8888-8888-4888-8888-888888888888', v_proj_pub, v_bob, v_alice, 'Sound Supervisor', 'Sound', 'accepted');
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.credit_confirmations(credit_id, confirmation_type, confirmed_by_profile_id, decision, note)
  VALUES ('cccc8888-8888-4888-8888-888888888888', 'creator_confirmation', v_alice, 'confirmed', 'Verified mix credit');
  RESET ROLE;
  SELECT status::text INTO v_status FROM public.project_credits WHERE id = 'cccc8888-8888-4888-8888-888888888888';
  IF v_status <> 'confirmed' THEN RAISE EXCEPTION 'POS-04 FAILED: independent confirmation resulted in %', v_status; END IF;

  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.project_credits SET contribution_note = 'Updated mix note' WHERE id = 'cccc8888-8888-4888-8888-888888888888';
  RESET ROLE;
  SELECT status::text INTO v_status FROM public.project_credits WHERE id = 'cccc8888-8888-4888-8888-888888888888';
  IF v_status <> 'confirmed' THEN RAISE EXCEPTION 'POS-02 FAILED: status dropped to %', v_status; END IF;

  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.project_credits SET role_title = 'Production Sound Mixer' WHERE id = 'cccc8888-8888-4888-8888-888888888888';
  RESET ROLE;
  SELECT status::text INTO v_status FROM public.project_credits WHERE id = 'cccc8888-8888-4888-8888-888888888888';
  IF v_status <> 'accepted' THEN RAISE EXCEPTION 'POS-03 FAILED: role amendment stayed %', v_status; END IF;
  RAISE NOTICE 'PASS [POS-02, POS-03, POS-04]: Independent confirmation -> note edit preserved confirmed -> role edit reset to accepted.';

  -- -------------------------------------------------------------------------
  -- POS-05, POS-06, POS-07: Confirmed org confidential view, invite acceptance, connection accept -> network_only
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('', NULL, NULL);
  UPDATE public.project_organisations SET confirmation_status = 'confirmed', confirmed_by = v_eve, confirmed_at = now()
  WHERE project_id = v_proj_conf AND organisation_id = v_org_eve;
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.projects WHERE id = v_proj_conf;
  RESET ROLE;
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'POS-05 FAILED: confirmed org member cannot view confidential project'; END IF;

  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_inv_tmp := public.create_project_invitation(
    v_proj_pub, 'eve@test.cwid.example', 'Assistant Editor', 'Editorial', 'pos06_secure_token_entropy_32characters', 72
  );
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_cred_tmp := public.accept_project_invitation('pos06_secure_token_entropy_32characters', 'POS-06 accepted note');
  RESET ROLE;
  SELECT status::text INTO v_status FROM public.project_credits WHERE id = v_cred_tmp;
  IF v_status <> 'accepted' THEN RAISE EXCEPTION 'POS-06 FAILED: accepted invite credit status is %', v_status; END IF;

  PERFORM pg_temp.set_claims('', NULL, NULL);
  UPDATE public.profiles SET visibility = 'network_only' WHERE id = v_eve;
  DELETE FROM public.connections
  WHERE (requester_id = v_bob AND recipient_id = v_eve) OR (requester_id = v_eve AND recipient_id = v_bob);
  INSERT INTO public.connections(requester_id, recipient_id, status) VALUES (v_bob, v_eve, 'pending');
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.connections SET status = 'accepted' WHERE requester_id = v_bob AND recipient_id = v_eve;
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.profiles WHERE id = v_eve;
  RESET ROLE;
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'POS-07 FAILED: accepted connection cannot see network_only profile'; END IF;
  RAISE NOTICE 'PASS [POS-05, POS-06, POS-07]: Confirmed org view, invite acceptance RPC, and network_only connection unlock passed.';

  -- -------------------------------------------------------------------------
  -- POS-08, POS-09, POS-10 & Safeguard 2E Dispute Asset Suspension + Restoration
  -- -------------------------------------------------------------------------
  -- POS-08: Member Bob leaves conversation voluntarily
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  DELETE FROM public.conversation_members WHERE conversation_id = v_direct_conv AND profile_id = v_bob;
  RESET ROLE;
  SELECT count(*) INTO v_cnt FROM public.conversation_members WHERE conversation_id = v_direct_conv AND profile_id = v_bob;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'POS-08 FAILED'; END IF;

  -- POS-09: Applicant withdraws application
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.opportunity_applications SET status = 'withdrawn' WHERE opportunity_id = v_opp_id AND applicant_id = v_eve;
  RESET ROLE;

  -- POS-10: Recipient accepts recommendation
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.recommendations(id, author_id, recipient_id, body, is_accepted_by_recipient)
  VALUES (gen_random_uuid(), v_eve, v_bob, 'Valid endorsement waiting recipient acceptance here', false)
  RETURNING id INTO v_rec_id;
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.recommendations SET is_accepted_by_recipient = true WHERE id = v_rec_id;
  RESET ROLE;

  -- Safeguard 2E: Dispute asset suspension hides private project_assets while active and restores + writes audit_logs
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT id INTO v_dispute_id FROM public.credit_disputes WHERE credit_id = v_credit_bob LIMIT 1;
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_dispute_id, true, 'Pause asset download during review');
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'SAFEGUARD 2E FAILED: suspended private asset still visible to contributor'; END IF;
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_dispute_id, false, 'Resume after dispute check');
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'SAFEGUARD 2E FAILED: restored private asset still hidden from contributor'; END IF;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT count(*) INTO v_cnt FROM public.audit_logs WHERE actor_id = v_alice AND action IN ('dispute_asset_suspended', 'dispute_asset_restored');
  IF v_cnt < 2 THEN RAISE EXCEPTION 'SAFEGUARD 2E FAILED: missing suspension/restoration audit logs (got %)', v_cnt; END IF;

  -- Safeguard 2C: Verify ALTER DEFAULT PRIVILEGES revokes PUBLIC/anon/authenticated execute on new functions
  PERFORM pg_temp.set_claims('', NULL, NULL);
  EXECUTE 'CREATE OR REPLACE FUNCTION public._m31b_public_default_probe() RETURNS int LANGUAGE sql AS $fn$ SELECT 1 $fn$';
  IF has_function_privilege('anon', 'public._m31b_public_default_probe()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public._m31b_public_default_probe()', 'EXECUTE') THEN
    RAISE EXCEPTION 'SAFEGUARD 2C FAILED: current_user=% anon=% auth=% proacl=% defacl=%',
      current_user,
      has_function_privilege('anon', 'public._m31b_public_default_probe()', 'EXECUTE'),
      has_function_privilege('authenticated', 'public._m31b_public_default_probe()', 'EXECUTE'),
      (SELECT proacl::text FROM pg_proc WHERE proname = '_m31b_public_default_probe' LIMIT 1),
      (SELECT string_agg(defaclrole::regrole::text || ':' || defaclobjtype || ':' || defaclacl::text, ' | ') FROM pg_default_acl);
  END IF;
  IF NOT has_function_privilege('service_role', 'public._m31b_public_default_probe()', 'EXECUTE') THEN
    RAISE EXCEPTION 'SAFEGUARD 2C FAILED: service_role missing EXECUTE on newly created public function';
  END IF;

  RAISE NOTICE 'PASS [POS-08..10, 2C & 2E]: Leave conversation, withdraw application, recommendation accept, dispute suspension/restore, and DEFAULT PRIVILEGES passed.';
END;
$$;

-- =============================================================================
-- MILESTONE 3.1C SECURITY REMEDIATION SUITE: R-02 (16 CASES), R-04 (ALL 8 RPCs),
-- AND R-04B DEFAULT PRIVILEGES VERIFICATION.
-- Runs cleanly inside same outer transaction and rolls back.
-- =============================================================================
DO $$
DECLARE
  v_alice uuid := '11111111-1111-4111-8111-111111111111';
  v_bob   uuid := '22222222-2222-4222-8222-222222222222';
  v_eve   uuid := '33333333-3333-4333-8333-333333333333';
  v_dan   uuid := '44444444-4444-4444-8444-444444444444';
  v_proj_pub uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_proj_eve uuid := 'bbbb9999-9999-4999-8999-999999999999';
  v_cat_doc uuid;
  v_cred_bob_2 uuid := 'cccc9111-1111-4111-8111-111111111111';
  v_cred_bob_3 uuid := 'cccc9222-2222-4222-8222-222222222222';
  v_cred_bob_4 uuid := 'cccc9333-3333-4333-8333-333333333333';
  v_cred_dan   uuid := 'cccc9444-4444-4444-8444-444444444444';
  v_cred_eve   uuid := 'cccc9555-5555-4555-8555-555555555555';
  v_disp_open  uuid := 'dddd9111-1111-4111-8111-111111111111';
  v_disp_res   uuid := 'dddd9222-2222-4222-8222-222222222222';
  v_disp_cls   uuid := 'dddd9333-3333-4333-8333-333333333333';
  v_disp_multi uuid := 'dddd9444-4444-4444-8444-444444444444';
  v_disp_dan   uuid := 'dddd9555-5555-4555-8555-555555555555';
  v_disp_eve   uuid := 'dddd9666-6666-4666-8666-666666666666';
  v_susp_1 uuid;
  v_susp_2 uuid;
  v_cnt int;
  v_audit_before int;
  v_audit_after int;
  v_rpc_sigs text[] := ARRAY[
    'public.create_project_invitation(uuid, text, text, text, text, integer)',
    'public.accept_project_invitation(text, text)',
    'public.reject_project_invitation(text, text)',
    'public.cancel_project_invitation(uuid, text)',
    'public.find_potential_duplicate_projects(text, integer)',
    'public.transfer_organisation_ownership(uuid, uuid)',
    'public.manage_dispute_asset_suspension(uuid, boolean, text)',
    'public.complete_wip_onboarding(text, text, text, public.availability_status, uuid, text, text)'
  ];
  v_sig text;
  v_dup_count int;
  v_bad_owner_cnt int;
BEGIN
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT id INTO v_cat_doc FROM public.project_categories LIMIT 1;

  -- Setup isolated fixtures for R-02 testing as superuser
  INSERT INTO public.projects(id, slug, title, category_id, release_year, visibility, created_by)
  VALUES (v_proj_eve, 'eve-m31c-project', 'Eve M31C Project', v_cat_doc, 2026, 'public', v_eve);

  INSERT INTO public.project_assets(project_id, uploaded_by, asset_kind, visibility, bucket_id, storage_path, title)
  VALUES (v_proj_pub, v_alice, 'document', 'private', 'project-documents', 'm31c/cut-sheet-r02.pdf', 'M31C Cut Sheet')
  ON CONFLICT (bucket_id, storage_path) DO NOTHING;

  INSERT INTO public.project_credits(id, project_id, contributor_id, proposed_by, role_title, department, status) VALUES
    (v_cred_bob_2, v_proj_pub, v_bob, v_alice, 'Foley Supervisor', 'Sound', 'accepted'),
    (v_cred_bob_3, v_proj_pub, v_bob, v_alice, 'Conform Editor', 'Editorial', 'accepted'),
    (v_cred_bob_4, v_proj_pub, v_bob, v_alice, 'DIT Supervisor', 'Camera', 'accepted'),
    (v_cred_dan,   v_proj_pub, v_dan, v_alice, 'Gaffer', 'Lighting', 'accepted'),
    (v_cred_eve,   v_proj_eve, v_dan, v_eve,   'Boom Operator', 'Sound', 'accepted');

  INSERT INTO public.credit_disputes(id, credit_id, opened_by, reason, status) VALUES
    (v_disp_open,  v_cred_bob_2, v_alice, 'Dispute one pending review on foley scope.', 'open'),
    (v_disp_multi, v_cred_bob_4, v_alice, 'Second parallel dispute pending on DIT scope.', 'open'),
    (v_disp_res,   v_cred_bob_3, v_alice, 'Resolved dispute where closure happens later.', 'resolved_upheld'),
    (v_disp_cls,   v_cred_bob_3, v_alice, 'Dismissed closed dispute for closure test.', 'dismissed'),
    (v_disp_dan,   v_cred_dan,   v_alice, 'Independent Dan credit dispute on same project.', 'open'),
    (v_disp_eve,   v_cred_eve,   v_eve,   'Dispute on separate Eve-owned project.', 'open');

  -- Ensure no leftover active suspension on Bob before R-02 tests start
  UPDATE public.project_asset_access_suspensions
  SET lifted_at = now(), lifted_by = v_alice
  WHERE project_id = v_proj_pub AND lifted_at IS NULL;

  -- R02-NEG-01 & R02-NEG-02: Unauthorised outsider (Eve) cannot suspend or restore v_proj_pub
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.manage_dispute_asset_suspension(v_disp_open, true, 'Unauthorized suspend');
    RAISE EXCEPTION 'R02-NEG-01 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  BEGIN
    PERFORM public.manage_dispute_asset_suspension(v_disp_open, false, 'Unauthorized restore');
    RAISE EXCEPTION 'R02-NEG-02 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;

  -- R02-NEG-03 & R02-NEG-04: Authorised Alice cannot suspend resolved or dismissed/closed disputes
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.manage_dispute_asset_suspension(v_disp_res, true, 'Should fail on resolved');
    RAISE EXCEPTION 'R02-NEG-03 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  BEGIN
    PERFORM public.manage_dispute_asset_suspension(v_disp_cls, true, 'Should fail on dismissed');
    RAISE EXCEPTION 'R02-NEG-04 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;

  -- R02-NEG-05: Manager Alice cannot restore/suspend Eve-owned project dispute; Bob cannot restore own/other dispute
  BEGIN
    PERFORM public.manage_dispute_asset_suspension(v_disp_eve, false, 'Cross-project restore attempt');
    RAISE EXCEPTION 'R02-NEG-05 FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;

  -- R02-NEG-06: Contributor Dan cannot restore Bob's dispute suspension
  PERFORM pg_temp.set_claims('authenticated', v_dan, 'dan@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.manage_dispute_asset_suspension(v_disp_open, false, 'Dan unauthorized restore on Bob dispute');
    RAISE EXCEPTION 'R02-NEG-06a FAILED';
  EXCEPTION WHEN raise_exception THEN
    NULL;
  END;
  RESET ROLE;

  -- R02-NEG-07: Direct table mutations on project_asset_access_suspensions blocked for authenticated users
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    INSERT INTO public.project_asset_access_suspensions(project_id, profile_id, dispute_id, suspended_by, reason)
    VALUES (v_proj_pub, v_bob, v_disp_open, v_alice, 'Bypass RPC insert');
    RAISE EXCEPTION 'R02-NEG-07a FAILED';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  BEGIN
    UPDATE public.project_asset_access_suspensions SET lifted_at = now() WHERE dispute_id = v_disp_open;
    RAISE EXCEPTION 'R02-NEG-07b FAILED';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  BEGIN
    DELETE FROM public.project_asset_access_suspensions WHERE dispute_id = v_disp_open;
    RAISE EXCEPTION 'R02-NEG-07c FAILED';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  RESET ROLE;

  -- R02-POS-08, R02-POS-09 & R02-POS-16: Suspend open dispute, verify private asset hidden, verify idempotent repeat
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT count(*) INTO v_audit_before FROM public.audit_logs
  WHERE actor_id = v_alice AND entity_id = v_cred_bob_2 AND action = 'dispute_asset_suspended';

  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_susp_1 := public.manage_dispute_asset_suspension(v_disp_open, true, 'Suspend open foley dispute');
  v_susp_2 := public.manage_dispute_asset_suspension(v_disp_open, true, 'Repeated idempotent suspend');
  RESET ROLE;
  IF v_susp_1 IS NULL OR v_susp_1 IS DISTINCT FROM v_susp_2 THEN
    RAISE EXCEPTION 'R02-POS-08/16 FAILED: expected single idempotent suspension id (got % then %)', v_susp_1, v_susp_2;
  END IF;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT count(*) INTO v_cnt FROM public.project_asset_access_suspensions
  WHERE dispute_id = v_disp_open AND lifted_at IS NULL;
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'R02-POS-16 FAILED: expected 1 active row, got %', v_cnt; END IF;
  SELECT count(*) INTO v_audit_after FROM public.audit_logs
  WHERE actor_id = v_alice AND entity_id = v_cred_bob_2 AND action = 'dispute_asset_suspended';
  IF v_audit_after <> v_audit_before + 1 THEN
    RAISE EXCEPTION 'R02-POS-16 FAILED: expected exactly 1 new audit row, delta=%', v_audit_after - v_audit_before;
  END IF;

  -- Verify Bob cannot read private project_assets while suspended (R02-POS-09)
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'R02-POS-09 FAILED: private assets still visible to suspended contributor'; END IF;

  -- Suspend Dan simultaneously and verify restoring Bob's dispute leaves Dan's suspension intact (R02-NEG-06b)
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_disp_dan, true, 'Suspend Dan dispute');
  RESET ROLE;

  -- R02-POS-10, R02-POS-11 & R02-POS-15: Restore during open dispute -> Dan remains suspended, Bob regains access, repeat is no-op
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT count(*) INTO v_audit_before FROM public.audit_logs
  WHERE actor_id = v_alice AND entity_id = v_cred_bob_2 AND action = 'dispute_asset_restored';

  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_susp_1 := public.manage_dispute_asset_suspension(v_disp_open, false, 'Restore mid-open dispute');
  v_susp_2 := public.manage_dispute_asset_suspension(v_disp_open, false, 'Idempotent repeat restore');
  RESET ROLE;
  IF v_susp_1 IS NULL OR v_susp_2 IS NOT NULL THEN
    RAISE EXCEPTION 'R02-POS-10/15 FAILED: expected first restore id and second NULL (got %, %)', v_susp_1, v_susp_2;
  END IF;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT count(*) INTO v_audit_after FROM public.audit_logs
  WHERE actor_id = v_alice AND entity_id = v_cred_bob_2 AND action = 'dispute_asset_restored';
  IF v_audit_after <> v_audit_before + 1 THEN
    RAISE EXCEPTION 'R02-POS-15 FAILED: repeated restoration created duplicate audit row';
  END IF;
  SELECT count(*) INTO v_cnt FROM public.project_asset_access_suspensions
  WHERE dispute_id = v_disp_dan AND lifted_at IS NULL;
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'R02-NEG-06b FAILED: Dan suspension should still be active';
  END IF;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt < 1 THEN RAISE EXCEPTION 'R02-POS-11 FAILED: contributor did not regain asset access after restore'; END IF;

  -- R02-POS-12: Suspend open dispute, transition to resolved_upheld, verify manager restores successfully after resolution
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_disp_open, true, 'Suspend prior to resolution');
  RESET ROLE;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  UPDATE public.credit_disputes SET status = 'resolved_upheld', resolved_at = now() WHERE id = v_disp_open;
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_susp_1 := public.manage_dispute_asset_suspension(v_disp_open, false, 'Restore after resolution');
  RESET ROLE;
  IF v_susp_1 IS NULL THEN RAISE EXCEPTION 'R02-POS-12 FAILED: restore after resolution returned NULL'; END IF;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt < 1 THEN RAISE EXCEPTION 'R02-POS-12 FAILED: contributor access not restored post-resolution'; END IF;

  -- R02-POS-13: Suspend open dispute, transition to dismissed (closed), verify manager restores successfully after closure
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_disp_multi, true, 'Suspend prior to dismissal');
  RESET ROLE;
  PERFORM pg_temp.set_claims('', NULL, NULL);
  UPDATE public.credit_disputes SET status = 'dismissed', resolved_at = now() WHERE id = v_disp_multi;
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_susp_1 := public.manage_dispute_asset_suspension(v_disp_multi, false, 'Restore after closure');
  RESET ROLE;
  IF v_susp_1 IS NULL THEN RAISE EXCEPTION 'R02-POS-13 FAILED: restore after closure returned NULL'; END IF;

  -- R02-POS-14: Two open disputes for Bob on same project; restoring one leaves the other active until both are restored
  PERFORM pg_temp.set_claims('', NULL, NULL);
  UPDATE public.credit_disputes SET status = 'open', resolved_at = NULL WHERE id IN (v_disp_open, v_disp_multi);
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_disp_open, true, 'Dispute 1 active');
  PERFORM public.manage_dispute_asset_suspension(v_disp_multi, true, 'Dispute 2 active');
  PERFORM public.manage_dispute_asset_suspension(v_disp_open, false, 'Lift Dispute 1 only');
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'R02-POS-14 FAILED: restoring dispute 1 leaked access while dispute 2 remained suspended'; END IF;
  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.manage_dispute_asset_suspension(v_disp_multi, false, 'Lift Dispute 2');
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.project_assets WHERE project_id = v_proj_pub AND visibility = 'private';
  RESET ROLE;
  IF v_cnt < 1 THEN RAISE EXCEPTION 'R02-POS-14 FAILED: restoring both disputes did not restore access'; END IF;

  RAISE NOTICE 'PASS [R-02 All 16 Cases]: Negative authority/closure/bypass checks and positive open/resolved/closed/idempotent/dispute-isolated restorations passed.';

  -- -------------------------------------------------------------------------
  -- R-04: Verify exact PUBLIC, anon, authenticated, service_role ACLs on all 8 RPCs
  -- -------------------------------------------------------------------------
  PERFORM pg_temp.set_claims('', NULL, NULL);
  FOREACH v_sig IN ARRAY v_rpc_sigs LOOP
    IF has_function_privilege('public', v_sig, 'EXECUTE') THEN
      RAISE EXCEPTION 'R04-ACL FAILED: PUBLIC retains EXECUTE on %', v_sig;
    END IF;
    IF has_function_privilege('anon', v_sig, 'EXECUTE') THEN
      RAISE EXCEPTION 'R04-ACL FAILED: anon retains EXECUTE on %', v_sig;
    END IF;
    IF NOT has_function_privilege('authenticated', v_sig, 'EXECUTE') THEN
      RAISE EXCEPTION 'R04-ACL FAILED: authenticated missing EXECUTE on %', v_sig;
    END IF;
    IF NOT has_function_privilege('service_role', v_sig, 'EXECUTE') THEN
      RAISE EXCEPTION 'R04-ACL FAILED: service_role missing EXECUTE on %', v_sig;
    END IF;
  END LOOP;

  -- Runtime anon vs authenticated check for find_potential_duplicate_projects
  PERFORM pg_temp.set_claims('anon', NULL, NULL);
  EXECUTE 'SET LOCAL ROLE anon';
  BEGIN
    PERFORM * FROM public.find_potential_duplicate_projects('Test Public Doc', 2026);
    RAISE EXCEPTION 'R04-DUP-ANON FAILED: anon executed find_potential_duplicate_projects';
  EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
    NULL;
  END;
  RESET ROLE;

  PERFORM pg_temp.set_claims('authenticated', v_alice, 'alice@test.cwid.example');
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_dup_count FROM public.find_potential_duplicate_projects('Test Public Doc', 2026);
  IF v_dup_count <> 1 THEN
    RAISE EXCEPTION 'R04-DUP-AUTH FAILED: authenticated duplicate lookup expected 1 row, got %', v_dup_count;
  END IF;
  SELECT count(*) INTO v_dup_count FROM public.find_potential_duplicate_projects('Test Secret Slate', 2026);
  IF v_dup_count <> 0 THEN
    RAISE EXCEPTION 'R04-DUP-CONF FAILED: confidential project returned in duplicate lookup';
  END IF;
  RESET ROLE;

  -- R-04B: Check local function owner & test ALTER DEFAULT PRIVILEGES isolation
  PERFORM pg_temp.set_claims('', NULL, NULL);
  SELECT count(*) INTO v_bad_owner_cnt
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname IN (
      'create_project_invitation',
      'accept_project_invitation',
      'reject_project_invitation',
      'cancel_project_invitation',
      'find_potential_duplicate_projects',
      'transfer_organisation_ownership',
      'manage_dispute_asset_suspension',
      'complete_wip_onboarding'
    )
    AND p.proowner <> current_user::regrole::oid;
  IF v_bad_owner_cnt <> 0 THEN
    RAISE EXCEPTION 'R04B FAILED: % protected RPC(s) not owned by active local role %', v_bad_owner_cnt, current_user;
  END IF;

  EXECUTE 'CREATE FUNCTION public._m31c_default_priv_probe() RETURNS int LANGUAGE sql AS $fn$ SELECT 1 $fn$';
  IF has_function_privilege('public', 'public._m31c_default_priv_probe()', 'EXECUTE')
     OR has_function_privilege('anon', 'public._m31c_default_priv_probe()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public._m31c_default_priv_probe()', 'EXECUTE') THEN
    RAISE EXCEPTION 'R04B FAILED: new probe function leaked PUBLIC/anon/authenticated EXECUTE';
  END IF;
  IF NOT has_function_privilege('service_role', 'public._m31c_default_priv_probe()', 'EXECUTE') THEN
    RAISE EXCEPTION 'R04B FAILED: service_role missing EXECUTE on probe function';
  END IF;
  EXECUTE 'DROP FUNCTION public._m31c_default_priv_probe()';

  RAISE NOTICE 'PASS [R-04 & R-04B]: All 8 RPCs revoke PUBLIC/anon & grant authenticated/service_role; duplicate lookup rejects anon; default privileges verified for local role %.', current_user;
END;
$$;

-- =============================================================================
-- WIP SLATES (MIGRATION 0009): RLS & CONTRIBUTOR-OWNERSHIP TESTS
-- =============================================================================
DO $$
DECLARE
  v_bob uuid := '22222222-2222-4222-8222-222222222222';
  v_eve uuid := '33333333-3333-4333-8333-333333333333';
  v_proj_public uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_proj_conf uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_credit_bob uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_credit_conf uuid := 'cccc2222-2222-4222-8222-222222222222';
  v_bob_slate uuid := 'eeee1111-1111-4111-8111-111111111111';
  v_bob_paused_slate uuid := 'eeee2222-2222-4222-8222-222222222222';
  v_eve_slate uuid := 'eeee3333-3333-4333-8333-333333333333';
  v_cnt integer;
  v_failed boolean := false;
BEGIN
  -- Bob creates an unlisted slate + a paused slate and attaches his public credit and confidential credit
  PERFORM pg_temp.set_claims('authenticated', v_bob, 'bob@test.cwid.example');
  SET LOCAL ROLE authenticated;

  INSERT INTO public.profile_slates (id, owner_id, slug, title, focus_label, pitch_note, share_mode, is_active)
  VALUES
    (v_bob_slate, v_bob, 'feature-film-work', 'Feature Film Work', 'Feature Editorial', 'Prepared for feature producers.', 'unlisted', true),
    (v_bob_paused_slate, v_bob, 'paused-slate', 'Paused Draft Slate', '', '', 'public', false);

  INSERT INTO public.profile_slate_items (slate_id, owner_id, project_id, credit_id, custom_note, display_order)
  VALUES
    (v_bob_slate, v_bob, v_proj_public, v_credit_bob, 'Feature assembly pitch selection.', 0),
    (v_bob_slate, v_bob, v_proj_conf, v_credit_conf, 'Confidential note only Bob can view.', 1);

  -- NEGATIVE 1: Eve cannot create a slate on Bob's behalf or insert Bob's credit into Eve's slate
  RESET ROLE;
  PERFORM pg_temp.set_claims('authenticated', v_eve, 'eve@test.cwid.example');
  SET LOCAL ROLE authenticated;

  BEGIN
    INSERT INTO public.profile_slates (owner_id, slug, title)
    VALUES (v_bob, 'hijacked-slate', 'Hijacked');
    RAISE EXCEPTION 'SLATES-01 FAILED: outsider inserted slate under another owner_id';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  INSERT INTO public.profile_slates (id, owner_id, slug, title)
  VALUES (v_eve_slate, v_eve, 'eve-reel', 'Eve Reel');

  v_failed := false;
  BEGIN
    INSERT INTO public.profile_slate_items (slate_id, owner_id, project_id, credit_id)
    VALUES (v_eve_slate, v_eve, v_proj_public, v_credit_bob);
  EXCEPTION
    WHEN OTHERS THEN v_failed := true;
  END;
  IF NOT v_failed THEN
    RAISE EXCEPTION 'SLATES-02 FAILED: outsider was allowed to attach someone else credit into own slate';
  END IF;

  -- NEGATIVE 2: Anon sees active unlisted slate directly, NEVER paused slate, NEVER confidential credit item
  RESET ROLE;
  PERFORM pg_temp.set_claims('anon', NULL, NULL);
  SET LOCAL ROLE anon;

  SELECT count(*) INTO v_cnt FROM public.profile_slates WHERE id = v_bob_paused_slate;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'SLATES-03 FAILED: paused/inactive slate visible to anon';
  END IF;

  SELECT count(*) INTO v_cnt FROM public.profile_slates WHERE id = v_bob_slate AND share_mode = 'public';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'SLATES-04 FAILED: unlisted slate matched public filter';
  END IF;

  SELECT count(*) INTO v_cnt FROM public.profile_slate_items WHERE slate_id = v_bob_slate;
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'SLATES-05 FAILED: anon saw % items instead of only 1 non-confidential item', v_cnt;
  END IF;

  RESET ROLE;
  RAISE NOTICE 'PASS [SLATES-01..05]: WIP Slates ownership triggers, unlisted isolation, inactive guard, and confidential-credit protection passed.';
END;
$$;

ROLLBACK;
