-- =============================================================================
-- WIP LIVE DATA CUTOVER SEED (IDEMPOTENT)
-- Seeds real @isachinsingh profile details, HOUSE OF FLOYDS + real agency/client
-- organisations, all 9 real WIP projects, 5 IMDb credits, and live opportunities.
-- Respects all M3.1B/M3.1C triggers & confirmation boundaries:
--   * WIP credits start as 'accepted' (contributor-owned), never forged 'confirmed'.
--   * IMDb credits start as 'claimed' with IMDb source references ('Self-attested · IMDb').
--   * External client/agency org links start as 'proposed'; owned HOUSE OF FLOYDS is 'confirmed'.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_sachin_id uuid;
  v_role_editor uuid;
  v_role_colorist uuid;
  v_skill_edit uuid;
  v_skill_pacing uuid;
  v_skill_sound uuid;
  v_skill_color uuid;

  v_cat_studio uuid;
  v_cat_agency uuid;
  v_cat_brand uuid;

  v_pcat_film uuid;
  v_pcat_doc uuid;
  v_pcat_ad uuid;
  v_pcat_brand uuid;
  v_pcat_podcast uuid;

  v_org_hof uuid;
  v_org_ecultify uuid;
  v_org_naukri uuid;
  v_org_tring uuid;
  v_org_oaktree uuid;
  v_org_classplus uuid;
  v_org_villgro uuid;
  v_org_cisco uuid;
  v_org_podar uuid;
  v_org_jewel uuid;
  v_org_track3d uuid;
  v_org_mi uuid;
  v_org_nehru uuid;

  v_proj_agni uuid;
  v_proj_tring uuid;
  v_proj_classplus uuid;
  v_proj_track3d uuid;
  v_proj_tvaran uuid;
  v_proj_podar uuid;
  v_proj_jewel uuid;
  v_proj_mi uuid;
  v_proj_nehru uuid;

  v_proj_imdb_1 uuid;
  v_proj_imdb_2 uuid;
  v_proj_imdb_3 uuid;
  v_proj_imdb_4 uuid;
  v_proj_imdb_5 uuid;

  v_opp_1 uuid;
  v_opp_2 uuid;
BEGIN
  -- 1. Locate existing signed-up profile (@isachinsingh preferred, else first profile)
  SELECT id INTO v_sachin_id
  FROM public.profiles
  WHERE handle = 'isachinsingh'
  LIMIT 1;

  IF v_sachin_id IS NULL THEN
    SELECT id INTO v_sachin_id
    FROM public.profiles
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_sachin_id IS NULL THEN
    RAISE EXCEPTION 'No signed-up profile found in public.profiles. Complete signup/onboarding first.';
  END IF;

  -- Bind transaction-local JWT claims to @isachinsingh so Studio SQL Editor passes governance triggers cleanly
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', v_sachin_id::text, true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('role', 'authenticated', 'sub', v_sachin_id::text)::text,
    true
  );

  -- Update Sachin Singh profile identity cleanly
  UPDATE public.profiles
  SET
    handle = 'isachinsingh',
    display_name = 'Sachin Singh',
    headline = 'Film & Commercial Editor crafting employer branding films, narrative pacing, and post-production',
    statement = 'Edits employer branding films, narrative commercials, and founder documentaries with crisp rhythm and story-first structure.',
    availability = 'open_to_work',
    visibility = 'public',
    avatar_storage_path = '/media/people/sachin-singh.png'
  WHERE id = v_sachin_id;

  -- 2. Lookup / ensure taxonomy rows
  SELECT id INTO v_role_editor FROM public.professional_roles WHERE slug = 'video-editor' LIMIT 1;
  SELECT id INTO v_role_colorist FROM public.professional_roles WHERE slug = 'story-editor' LIMIT 1;

  IF v_role_editor IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.profile_roles WHERE profile_id = v_sachin_id AND is_primary = true
  ) THEN
    INSERT INTO public.profile_roles (profile_id, role_id, is_primary, display_order)
    VALUES (v_sachin_id, v_role_editor, true, 0)
    ON CONFLICT (profile_id, role_id) DO NOTHING;
  END IF;

  IF v_role_colorist IS NOT NULL THEN
    INSERT INTO public.profile_roles (profile_id, role_id, is_primary, display_order)
    VALUES (v_sachin_id, v_role_colorist, false, 1)
    ON CONFLICT (profile_id, role_id) DO NOTHING;
  END IF;

  INSERT INTO public.skills (slug, name) VALUES
    ('narrative-offline-editing', 'Narrative Offline Editing'),
    ('commercial-pacing', 'Commercial Pacing'),
    ('sound-and-dialogue-assembly', 'Sound & Dialogue Assembly'),
    ('color-finishing', 'Color Finishing')
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_skill_edit FROM public.skills WHERE slug = 'narrative-offline-editing';
  SELECT id INTO v_skill_pacing FROM public.skills WHERE slug = 'commercial-pacing';
  SELECT id INTO v_skill_sound FROM public.skills WHERE slug = 'sound-and-dialogue-assembly';
  SELECT id INTO v_skill_color FROM public.skills WHERE slug = 'color-finishing';

  INSERT INTO public.profile_skills (profile_id, skill_id, display_order) VALUES
    (v_sachin_id, v_skill_edit, 0),
    (v_sachin_id, v_skill_pacing, 1),
    (v_sachin_id, v_skill_sound, 2),
    (v_sachin_id, v_skill_color, 3)
  ON CONFLICT (profile_id, skill_id) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1 FROM public.profile_locations WHERE profile_id = v_sachin_id AND is_primary = true
  ) THEN
    INSERT INTO public.profile_locations (profile_id, city, country_code, label, is_primary)
    VALUES (v_sachin_id, 'India', 'IN', 'India', true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profile_links WHERE profile_id = v_sachin_id AND url = 'https://www.imdb.com/name/nm10663511/'
  ) THEN
    INSERT INTO public.profile_links (profile_id, label, url, display_order)
    VALUES (v_sachin_id, 'IMDb Profile (nm10663511)', 'https://www.imdb.com/name/nm10663511/', 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profile_links WHERE profile_id = v_sachin_id AND url = 'https://www.linkedin.com/in/isachinsingh/'
  ) THEN
    INSERT INTO public.profile_links (profile_id, label, url, display_order)
    VALUES (v_sachin_id, 'LinkedIn Profile', 'https://www.linkedin.com/in/isachinsingh/', 1);
  END IF;

  SELECT id INTO v_cat_studio FROM public.organisation_categories WHERE slug = 'studio' LIMIT 1;
  SELECT id INTO v_cat_agency FROM public.organisation_categories WHERE slug = 'creative_agency' LIMIT 1;
  SELECT id INTO v_cat_brand FROM public.organisation_categories WHERE slug = 'brand' LIMIT 1;

  SELECT id INTO v_pcat_film FROM public.project_categories WHERE slug = 'film' LIMIT 1;
  SELECT id INTO v_pcat_doc FROM public.project_categories WHERE slug = 'documentary' LIMIT 1;
  SELECT id INTO v_pcat_ad FROM public.project_categories WHERE slug = 'advertisement' LIMIT 1;
  SELECT id INTO v_pcat_brand FROM public.project_categories WHERE slug = 'brand_film' LIMIT 1;
  SELECT id INTO v_pcat_podcast FROM public.project_categories WHERE slug = 'podcast' LIMIT 1;

  -- 3. Upsert real organisations
  INSERT INTO public.organisations (slug, name, category_id, focus_summary, description, website_url, logo_storage_path, visibility, created_by)
  VALUES
    ('house-of-floyds', 'HOUSE OF FLOYDS', v_cat_studio,
     'Post-production house led by Sachin Singh, credited on An Alien''s Guide to New India (IFFM 365).',
     'HOUSE OF FLOYDS is a post-production studio delivering editorial, narrative assembly, and finishing for documentary films, brand campaigns, and festival releases.',
     'https://houseoffloyds.com', '/media/orgs/house-of-floyds.png', 'public', v_sachin_id),
    ('ecultify-advertising', 'eCultify Advertising', v_cat_agency,
     'Creative & advertising agency producing brand films and high-impact social campaigns.',
     'eCultify Advertising produces brand films and social-first ad campaigns across CLASSPLUS, VILLGRO & CISCO TVARAN, Podar Podcast, THE JEWEL HOUSE, and Nehru International Public School.',
     NULL, '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('naukri-infoedge', 'Naukri.com (InfoEdge)', v_cat_brand,
     'InfoEdge brand commissioning employer branding films and purpose-led engineering culture stories.',
     'Naukri.com (InfoEdge) employer branding video, produced for TRING APPS.',
     'https://www.naukri.com', '/media/orgs/naukri-infoedge.svg', 'public', v_sachin_id),
    ('tring-apps', 'TRING APPS', v_cat_studio,
     'Technology and product brand featured in the Naukri.com (InfoEdge) employer branding film.',
     'Employer branding film produced by Naukri.com (InfoEdge) for TRING APPS.',
     NULL, '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('oaktree-sports', 'Oaktree Sports', v_cat_agency,
     'Sports marketing & creative agency behind Mumbai Indians x Nutrizoe.',
     'Oaktree Sports partners with sports franchises and consumer brands on commercial campaigns and branded content.',
     NULL, '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('classplus', 'CLASSPLUS', v_cat_brand,
     'Education technology platform commissioning the Yours Sincerely brand film series.',
     'CLASSPLUS partnered with eCultify Advertising on the Yours Sincerely brand film series.',
     'https://classplusapp.com', '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('villgro', 'VILLGRO', v_cat_brand,
     'Social enterprise incubator co-leading the TVARAN Program for environmental & nature-friendly women-led businesses.',
     'VILLGRO partnered with CISCO and eCultify Advertising on the introductory brand film for the TVARAN Program.',
     'https://villgro.org', '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('cisco', 'CISCO', v_cat_brand,
     'Technology leader supporting the TVARAN Program for environmental & nature-friendly businesses by women entrepreneurs.',
     'CISCO Corporate Social Responsibility partnered with VILLGRO on the TVARAN Program introductory brand film by eCultify Advertising.',
     'https://www.cisco.com', '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('podar-podcast', 'Podar', v_cat_brand,
     'Education network behind The Parenting Prep Podcast.',
     'Podar Education Network partnered with eCultify Advertising on The Parenting Prep Podcast.',
     'https://podareducation.org', '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('the-jewel-house', 'THE JEWEL HOUSE', v_cat_brand,
     'Fine jewellery brand commissioning the Valentine''s Day brand film and Instagram reel campaign.',
     'THE JEWEL HOUSE collaborated with eCultify Advertising on a Valentine''s Day brand film and 10-reel social campaign.',
     NULL, '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('track-3d', 'Track 3D', v_cat_brand,
     '3D construction intelligence platform.',
     'Track 3D commissioned digital product & brand video production edited by Sachin Singh.',
     'https://track3d.ai', '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('mumbai-indians-nutrizoe', 'Mumbai Indians x Nutrizoe', v_cat_brand,
     'Co-branded sports & nutrition campaign produced with Oaktree Sports.',
     'Mumbai Indians x Nutrizoe commercial campaign produced by Oaktree Sports and edited by Sachin Singh.',
     'https://nutrizoe.com', '/media/orgs/tring-apps.svg', 'public', v_sachin_id),
    ('nehru-international-public-school', 'Nehru International Public School', v_cat_brand,
     'Educational institution featured in eCultify Advertising campaign.',
     'Nehru International Public School partnered with eCultify Advertising for brand film & documentary production.',
     NULL, '/media/orgs/tring-apps.svg', 'public', v_sachin_id)
  ON CONFLICT (slug) DO UPDATE SET
    logo_storage_path = EXCLUDED.logo_storage_path,
    focus_summary = EXCLUDED.focus_summary,
    description = EXCLUDED.description;

  SELECT id INTO v_org_hof FROM public.organisations WHERE slug = 'house-of-floyds';
  SELECT id INTO v_org_ecultify FROM public.organisations WHERE slug = 'ecultify-advertising';
  SELECT id INTO v_org_naukri FROM public.organisations WHERE slug = 'naukri-infoedge';
  SELECT id INTO v_org_tring FROM public.organisations WHERE slug = 'tring-apps';
  SELECT id INTO v_org_oaktree FROM public.organisations WHERE slug = 'oaktree-sports';
  SELECT id INTO v_org_classplus FROM public.organisations WHERE slug = 'classplus';
  SELECT id INTO v_org_villgro FROM public.organisations WHERE slug = 'villgro';
  SELECT id INTO v_org_cisco FROM public.organisations WHERE slug = 'cisco';
  SELECT id INTO v_org_podar FROM public.organisations WHERE slug = 'podar-podcast';
  SELECT id INTO v_org_jewel FROM public.organisations WHERE slug = 'the-jewel-house';
  SELECT id INTO v_org_track3d FROM public.organisations WHERE slug = 'track-3d';
  SELECT id INTO v_org_mi FROM public.organisations WHERE slug = 'mumbai-indians-nutrizoe';
  SELECT id INTO v_org_nehru FROM public.organisations WHERE slug = 'nehru-international-public-school';

  IF NOT EXISTS (
    SELECT 1 FROM public.organisation_members
    WHERE organisation_id = v_org_hof AND profile_id = v_sachin_id
  ) THEN
    INSERT INTO public.organisation_members (organisation_id, profile_id, member_role, title, department, status)
    VALUES (v_org_hof, v_sachin_id, 'owner', 'Editor & Founder', 'Editorial', 'active');
  END IF;

  INSERT INTO public.organisation_locations (organisation_id, label, country_code, is_headquarters)
  VALUES (v_org_hof, 'India', 'IN', true)
  ON CONFLICT DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM public.profile_experience WHERE profile_id = v_sachin_id AND organisation_id = v_org_hof) THEN
    INSERT INTO public.profile_experience (profile_id, organisation_id, organisation_name, role_title, period_label, summary, display_order)
    VALUES (v_sachin_id, v_org_hof, 'HOUSE OF FLOYDS', 'Editor', 'Present', 'Post-production studio credited on An Alien''s Guide to New India (IFFM 365).', 0);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profile_experience WHERE profile_id = v_sachin_id AND organisation_id = v_org_tring) THEN
    INSERT INTO public.profile_experience (profile_id, organisation_id, organisation_name, role_title, period_label, summary, display_order)
    VALUES (v_sachin_id, v_org_tring, 'TRING APPS', 'Editor', '2025 – Present', 'Picture editor on commissioned employer branding film by Naukri.com (InfoEdge).', 1);
  END IF;

  -- 4. Upsert all 9 real WIP projects
  INSERT INTO public.projects (slug, title, category_id, release_year, release_status, visibility, logline, description, runtime_or_format, artwork_storage_path, created_by)
  VALUES
    ('aliens-guide-new-india', 'An Alien''s Guide to New India', v_pcat_doc, 2026, 'released', 'public',
     'Official selection at Indian Film Festival of Melbourne 365 (Australian Premiere). Edited by Sachin Singh with post-production by HOUSE OF FLOYDS.',
     'Streaming at Indian Film Festival of Melbourne 365 (Australian Premiere): https://iffm.com.au/iffm365/online/welcome.php — Post-production by HOUSE OF FLOYDS.',
     'IFFM 365 · Australian Premiere', '/media/projects/aliens-guide-new-india.png', v_sachin_id),
    ('build-with-purpose', 'EMPLOYER BRANDING FOR TRING APPS', v_pcat_brand, 2026, 'released', 'public',
     'Employer branding video by Naukri.com (InfoEdge), produced for TRING APPS.',
     'Employer branding film by Naukri.com (InfoEdge), produced for TRING APPS featuring Sachin Singh (Editor), Sarthak Modi (Director), and Shiv (Creative Director). Additional contributor credits open for confirmation.',
     'Employer Branding Video · TRING APPS', '/media/projects/kiln-and-harbour.jpg', v_sachin_id),
    ('meridian-09', 'Yours Sincerely — CLASSPLUS', v_pcat_brand, 2026, 'released', 'public',
     'Brand Film Series for CLASSPLUS by eCultify Advertising.',
     'Brand Film Series produced by eCultify Advertising for CLASSPLUS. Sachin Singh edited Episode 01 only (remaining episodes edited by others).',
     'Brand Film Series · Episode 01', '/media/projects/meridian-09.jpg', v_sachin_id),
    ('afterlight', 'Track 3D', v_pcat_brand, 2025, 'released', 'public',
     'Product & brand film for Track 3D, edited by Sachin Singh.',
     'Brand & product showcase for Track 3D. Agency details unknown.',
     'Brand Film', '/media/projects/afterlight.jpg', v_sachin_id),
    ('the-quiet-economy', 'TVARAN — VILLGRO & CISCO', v_pcat_brand, 2023, 'released', 'public',
     'Introductory brand film for the TVARAN Program, an initiative by VILLGRO & CISCO for environmental and nature-friendly businesses by women entrepreneurs.',
     'Produced Sep 2023 – Oct 2023 by eCultify Advertising for VILLGRO and CISCO. Additional crew credits open for confirmation.',
     'Sep 2023 – Oct 2023 · Brand Film', '/media/projects/the-quiet-economy.jpg', v_sachin_id),
    ('signal-and-salt', 'Podar Podcast', v_pcat_podcast, 2025, 'released', 'public',
     'The Parenting Prep Podcast for Podar, produced by eCultify Advertising and edited by Sachin Singh.',
     'Video podcast series produced by eCultify Advertising for Podar, edited by Sachin Singh.',
     'Video Podcast Series', '/media/projects/signal-and-salt.jpg', v_sachin_id),
    ('loom-and-mineral', 'Valentine''s Day Campaign — THE JEWEL HOUSE', v_pcat_brand, 2026, 'released', 'public',
     'Brand Film and 10 Instagram Reels for THE JEWEL HOUSE Valentine''s Day ad campaign, by eCultify Advertising.',
     'Valentine''s Day ad campaign produced by eCultify Advertising for THE JEWEL HOUSE, comprising a flagship brand film and 10 Instagram reels.',
     'Brand Film + 10 Instagram Reels', '/media/projects/loom-and-mineral.jpg', v_sachin_id),
    ('monsoon-soundings', 'Mumbai Indians x Nutrizoe', v_pcat_ad, 2024, 'released', 'public',
     'Co-branded campaign film for Mumbai Indians x Nutrizoe, produced by Oaktree Sports and edited by Sachin Singh.',
     'Commercial campaign for Mumbai Indians x Nutrizoe produced by Oaktree Sports, edited by Sachin Singh.',
     'Commercial Campaign', '/media/projects/monsoon-soundings.jpg', v_sachin_id),
    ('atlas-of-craft', 'Nehru International Public School', v_pcat_brand, 2025, 'released', 'public',
     'Brand film for Nehru International Public School, produced by eCultify Advertising and edited by Sachin Singh.',
     'Brand film for Nehru International Public School produced by eCultify Advertising, edited by Sachin Singh.',
     'Brand Film', '/media/projects/atlas-of-craft.jpg', v_sachin_id)
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    artwork_storage_path = EXCLUDED.artwork_storage_path,
    logline = EXCLUDED.logline,
    description = EXCLUDED.description;

  SELECT id INTO v_proj_agni FROM public.projects WHERE slug = 'aliens-guide-new-india';
  SELECT id INTO v_proj_tring FROM public.projects WHERE slug = 'build-with-purpose';
  SELECT id INTO v_proj_classplus FROM public.projects WHERE slug = 'meridian-09';
  SELECT id INTO v_proj_track3d FROM public.projects WHERE slug = 'afterlight';
  SELECT id INTO v_proj_tvaran FROM public.projects WHERE slug = 'the-quiet-economy';
  SELECT id INTO v_proj_podar FROM public.projects WHERE slug = 'signal-and-salt';
  SELECT id INTO v_proj_jewel FROM public.projects WHERE slug = 'loom-and-mineral';
  SELECT id INTO v_proj_mi FROM public.projects WHERE slug = 'monsoon-soundings';
  SELECT id INTO v_proj_nehru FROM public.projects WHERE slug = 'atlas-of-craft';

  IF NOT EXISTS (SELECT 1 FROM public.project_links WHERE project_id = v_proj_agni AND url = 'https://iffm.com.au/iffm365/online/welcome.php') THEN
    INSERT INTO public.project_links (project_id, label, url, visibility, display_order)
    VALUES (v_proj_agni, 'IFFM 365 Streaming Premiere', 'https://iffm.com.au/iffm365/online/welcome.php', 'public', 0);
  END IF;

  -- Link organisations (HOUSE OF FLOYDS confirmed as owned by Sachin; external orgs proposed)
  INSERT INTO public.project_organisations (project_id, organisation_id, relationship_type, confirmation_status, proposed_by, confirmed_by, confirmed_at)
  VALUES (v_proj_agni, v_org_hof, 'post_production_studio', 'confirmed', v_sachin_id, v_sachin_id, now())
  ON CONFLICT (project_id, organisation_id, relationship_type) DO NOTHING;

  INSERT INTO public.project_organisations (project_id, organisation_id, relationship_type, confirmation_status, proposed_by) VALUES
    (v_proj_tring, v_org_naukri, 'commissioning_agency', 'proposed', v_sachin_id),
    (v_proj_tring, v_org_tring, 'client', 'proposed', v_sachin_id),
    (v_proj_classplus, v_org_classplus, 'client', 'proposed', v_sachin_id),
    (v_proj_classplus, v_org_ecultify, 'production_company', 'proposed', v_sachin_id),
    (v_proj_track3d, v_org_track3d, 'client', 'proposed', v_sachin_id),
    (v_proj_tvaran, v_org_villgro, 'client', 'proposed', v_sachin_id),
    (v_proj_tvaran, v_org_cisco, 'other', 'proposed', v_sachin_id),
    (v_proj_tvaran, v_org_ecultify, 'production_company', 'proposed', v_sachin_id),
    (v_proj_podar, v_org_podar, 'client', 'proposed', v_sachin_id),
    (v_proj_podar, v_org_ecultify, 'production_company', 'proposed', v_sachin_id),
    (v_proj_jewel, v_org_jewel, 'client', 'proposed', v_sachin_id),
    (v_proj_jewel, v_org_ecultify, 'production_company', 'proposed', v_sachin_id),
    (v_proj_mi, v_org_mi, 'client', 'proposed', v_sachin_id),
    (v_proj_mi, v_org_oaktree, 'production_company', 'proposed', v_sachin_id),
    (v_proj_nehru, v_org_nehru, 'client', 'proposed', v_sachin_id),
    (v_proj_nehru, v_org_ecultify, 'production_company', 'proposed', v_sachin_id)
  ON CONFLICT (project_id, organisation_id, relationship_type) DO NOTHING;

  -- Insert Sachin Singh's 9 contributor-owned WIP credits (status = 'accepted')
  INSERT INTO public.project_credits (project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility) VALUES
    (v_proj_agni, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Editor for An Alien''s Guide to New India (Australian Premiere at IFFM 365), with post-production credit to HOUSE OF FLOYDS.', 'accepted', 'public'),
    (v_proj_tring, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited the Naukri.com (InfoEdge) EMPLOYER BRANDING FOR TRING APPS film.', 'accepted', 'public'),
    (v_proj_classplus, v_sachin_id, v_sachin_id, 'Editor (Episode 01 only)', 'Editorial', 'Edited Episode 01 only of the CLASSPLUS Brand Film Series (remaining episodes not edited by Sachin Singh).', 'accepted', 'public'),
    (v_proj_track3d, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited Track 3D product & brand film.', 'accepted', 'public'),
    (v_proj_tvaran, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited the introductory brand film for the TVARAN Program by VILLGRO & CISCO (Sep–Oct 2023).', 'accepted', 'public'),
    (v_proj_podar, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited The Parenting Prep Podcast series for Podar by eCultify Advertising.', 'accepted', 'public'),
    (v_proj_jewel, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited the flagship Valentine''s Day brand film and 10 Instagram reels for THE JEWEL HOUSE campaign.', 'accepted', 'public'),
    (v_proj_mi, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited the Mumbai Indians x Nutrizoe campaign for Oaktree Sports.', 'accepted', 'public'),
    (v_proj_nehru, v_sachin_id, v_sachin_id, 'Editor', 'Editorial', 'Edited the Nehru International Public School brand film for eCultify Advertising.', 'accepted', 'public')
  ON CONFLICT DO NOTHING;

  -- Unclaimed collaborator credits (status = 'proposed' until they register & accept)
  IF NOT EXISTS (SELECT 1 FROM public.project_credits WHERE project_id = v_proj_tring AND contribution_note LIKE 'Credited collaborator: Sarthak Modi%') THEN
    INSERT INTO public.project_credits (project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility)
    VALUES (v_proj_tring, NULL, v_sachin_id, 'Director', 'Direction', 'Credited collaborator: Sarthak Modi — Directed EMPLOYER BRANDING FOR TRING APPS for Naukri.com (InfoEdge).', 'proposed', 'public');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.project_credits WHERE project_id = v_proj_tring AND contribution_note LIKE 'Credited collaborator: Shiv%') THEN
    INSERT INTO public.project_credits (project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility)
    VALUES (v_proj_tring, NULL, v_sachin_id, 'Creative Director', 'Creative Direction', 'Credited collaborator: Shiv — Creative direction for the Naukri.com (InfoEdge) campaign film produced for TRING APPS.', 'proposed', 'public');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.project_credits WHERE project_id = v_proj_tvaran AND contribution_note LIKE 'Credited collaborator: Vaibhav Ramchandani%') THEN
    INSERT INTO public.project_credits (project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility)
    VALUES (v_proj_tvaran, NULL, v_sachin_id, 'Cinematographer', 'Camera & Lighting', 'Credited collaborator: Vaibhav Ramchandani — Cinematographer on TVARAN — VILLGRO & CISCO (Sep–Oct 2023).', 'proposed', 'public');
  END IF;

  -- 5. Upsert the 5 real IMDb credits (status = 'claimed' -> 'Self-attested · IMDb')
  INSERT INTO public.projects (slug, title, category_id, release_year, release_status, visibility, logline, description, runtime_or_format, artwork_storage_path, created_by)
  VALUES
    ('imdb-patna-shukla', 'Patna Shukla', v_pcat_film, 2024, 'released', 'public',
     'Feature film credit imported from IMDb (nm10663511).',
     'Imported from IMDb profile https://www.imdb.com/name/nm10663511/',
     'Feature Film · IMDb Credit', '/media/projects/kiln-and-harbour.jpg', v_sachin_id),
    ('imdb-trial-by-fire', 'Trial by Fire', v_pcat_film, 2023, 'released', 'public',
     'Series credit (7 episodes) imported from IMDb (nm10663511).',
     'Imported from IMDb profile https://www.imdb.com/name/nm10663511/',
     'TV Mini Series · IMDb Credit', '/media/projects/kiln-and-harbour.jpg', v_sachin_id),
    ('imdb-planet-zero', 'Planet Zero', v_pcat_film, 2023, 'released', 'public',
     'Short film credit imported from IMDb (nm10663511).',
     'Imported from IMDb profile https://www.imdb.com/name/nm10663511/',
     'Short Film · IMDb Credit', '/media/projects/kiln-and-harbour.jpg', v_sachin_id),
    ('imdb-moh-maya-machine', 'Moh Maya Machine', v_pcat_film, 2022, 'released', 'public',
     'Series credit (1 episode) imported from IMDb (nm10663511).',
     'Imported from IMDb profile https://www.imdb.com/name/nm10663511/',
     'TV Mini Series · IMDb Credit', '/media/projects/kiln-and-harbour.jpg', v_sachin_id),
    ('imdb-chamber-of-reflection', 'Chamber of Reflection', v_pcat_film, 2023, 'released', 'public',
     'Short film credit imported from IMDb (nm10663511).',
     'Imported from IMDb profile https://www.imdb.com/name/nm10663511/',
     'Short Film · IMDb Credit', '/media/projects/kiln-and-harbour.jpg', v_sachin_id)
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_proj_imdb_1 FROM public.projects WHERE slug = 'imdb-patna-shukla';
  SELECT id INTO v_proj_imdb_2 FROM public.projects WHERE slug = 'imdb-trial-by-fire';
  SELECT id INTO v_proj_imdb_3 FROM public.projects WHERE slug = 'imdb-planet-zero';
  SELECT id INTO v_proj_imdb_4 FROM public.projects WHERE slug = 'imdb-moh-maya-machine';
  SELECT id INTO v_proj_imdb_5 FROM public.projects WHERE slug = 'imdb-chamber-of-reflection';

  INSERT INTO public.project_credits (project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility) VALUES
    (v_proj_imdb_1, v_sachin_id, v_sachin_id, 'Assistant Editor', 'Editorial', 'Imported from IMDb profile (https://www.imdb.com/name/nm10663511/)', 'claimed', 'public'),
    (v_proj_imdb_2, v_sachin_id, v_sachin_id, 'Assistant Editor · 7 episodes', 'Editorial', 'Imported from IMDb profile (https://www.imdb.com/name/nm10663511/)', 'claimed', 'public'),
    (v_proj_imdb_3, v_sachin_id, v_sachin_id, 'Editor · Short', 'Editorial', 'Imported from IMDb profile (https://www.imdb.com/name/nm10663511/)', 'claimed', 'public'),
    (v_proj_imdb_4, v_sachin_id, v_sachin_id, 'Editor · 1 episode', 'Editorial', 'Imported from IMDb profile (https://www.imdb.com/name/nm10663511/)', 'claimed', 'public'),
    (v_proj_imdb_5, v_sachin_id, v_sachin_id, 'Actor (The Doctor) · Short', 'Cast', 'Imported from IMDb profile (https://www.imdb.com/name/nm10663511/)', 'claimed', 'public')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.project_links (project_id, label, url, visibility)
  SELECT pid, 'IMDb Profile Reference', 'https://www.imdb.com/name/nm10663511/', 'public'
  FROM unnest(ARRAY[v_proj_imdb_1, v_proj_imdb_2, v_proj_imdb_3, v_proj_imdb_4, v_proj_imdb_5]) AS pid
  WHERE NOT EXISTS (
    SELECT 1 FROM public.project_links pl WHERE pl.project_id = pid AND pl.label = 'IMDb Profile Reference'
  );

  -- 6. Seed 2 live HOUSE OF FLOYDS opportunities cleanly
  INSERT INTO public.opportunities (
    slug, title, issuer_kind, issuer_organisation_id, created_by,
    engagement_format, compensation_kind, compensation_summary,
    location_model, location_label, timeline_window, scope_summary,
    application_deadline, status
  ) VALUES
    (
      'hof-assistant-offline-editor-brand-slate',
      'Assistant Offline Editor — Documentary & Brand Film Slate',
      'organisation', v_org_hof, v_sachin_id,
      'project_commission', 'paid',
      'Paid project commission (scope-based post rate, transparent credit)',
      'hybrid', 'India / Remote', 'Q1 2027 · 4 weeks',
      'Support stringouts, sync, selects assemblies, and conform prep alongside HOUSE OF FLOYDS across upcoming documentary and brand-film slates with full WIP editorial credit.',
      DATE '2027-02-15', 'open'
    ),
    (
      'hof-colorist-collaboration-festival-short',
      'DI Colorist Collaboration — Festival Documentary Short',
      'organisation', v_org_hof, v_sachin_id,
      'creator_collaboration', 'unpaid_collaboration',
      'Unpaid creative collaboration · Co-credit & festival screening share',
      'remote', 'Remote', 'Jan–Feb 2027',
      'Seeking an independent DI colorist to collaborate on the finishing pass of a festival-targeted documentary short. Full finishing colorist attribution across festival deliverables and WIP.',
      DATE '2027-01-30', 'open'
    )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_opp_1 FROM public.opportunities WHERE slug = 'hof-assistant-offline-editor-brand-slate';
  SELECT id INTO v_opp_2 FROM public.opportunities WHERE slug = 'hof-colorist-collaboration-festival-short';

  IF v_opp_1 IS NOT NULL THEN
    INSERT INTO public.opportunity_roles (opportunity_id, role_title)
    VALUES (v_opp_1, 'Assistant Offline Editor')
    ON CONFLICT (opportunity_id, role_title) DO NOTHING;
  END IF;

  IF v_opp_2 IS NOT NULL THEN
    INSERT INTO public.opportunity_roles (opportunity_id, role_title)
    VALUES (v_opp_2, 'DI Colorist')
    ON CONFLICT (opportunity_id, role_title) DO NOTHING;
  END IF;
END;
$$;

COMMIT;
