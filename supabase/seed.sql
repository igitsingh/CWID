-- =============================================================================
-- CWID LOCAL DEVELOPMENT SEED DATA (DEMONSTRATION RECORDS ONLY)
-- Do NOT execute against production databases with real user accounts.
-- All records below correspond to the fictional demonstration entities from Milestone 2.
-- =============================================================================

BEGIN;
SELECT set_config('request.jwt.claim.role', 'service_role', true);
SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true);

-- 1. TAXONOMY LOOKUPS: Professional Roles, Skills, Organisation & Project Categories
INSERT INTO public.professional_roles (slug, name, category) VALUES
  ('director', 'Director', 'direction'),
  ('field-producer', 'Field Producer', 'production'),
  ('archival-researcher', 'Archival Researcher', 'writing'),
  ('cinematographer', 'Cinematographer', 'cinematography'),
  ('camera-operator', 'Camera Operator', 'cinematography'),
  ('lighting-designer', 'Lighting Designer', 'cinematography'),
  ('video-editor', 'Video Editor', 'editing'),
  ('conform-supervisor', 'Conform Supervisor', 'editing'),
  ('story-editor', 'Story Editor', 'editing'),
  ('executive-producer', 'Executive Producer', 'production'),
  ('sound-designer', 'Sound Designer', 'sound'),
  ('art-director', 'Art Director', 'design'),
  ('motion-designer', 'Motion Designer', 'animation'),
  ('photographer', 'Photographer', 'photography')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.skills (slug, name) VALUES
  ('observational-direction', 'Observational Direction'),
  ('archival-research', 'Archival Research'),
  ('documentary-story-structure', 'Documentary Story Structure'),
  ('16mm-production-planning', '16mm Production Planning'),
  ('field-interviewing', 'Field Interviewing'),
  ('16mm-film-capture', '16mm Film Capture'),
  ('arri-alexa-mini-lf', 'ARRI Alexa Mini LF'),
  ('natural-light-cinematography', 'Natural-Light Cinematography'),
  ('anamorphic-optics', 'Anamorphic Optics'),
  ('color-pipeline-pre-vis', 'Color Pipeline Pre-vis'),
  ('long-form-offline-edit', 'Long-Form Offline Edit'),
  ('davinci-resolve-conform', 'DaVinci Resolve Conform'),
  ('documentary-pacing', 'Documentary Pacing')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.organisation_categories (slug, name) VALUES
  ('production_house', 'Production House'),
  ('creative_agency', 'Creative Agency'),
  ('studio', 'Studio'),
  ('brand', 'Brand'),
  ('publisher', 'Publisher'),
  ('creator_business', 'Creator-Led Business')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.project_categories (slug, name) VALUES
  ('film', 'Film'),
  ('documentary', 'Documentary'),
  ('advertisement', 'Advertisement'),
  ('brand_film', 'Brand Film'),
  ('digital_series', 'Digital Series'),
  ('youtube_production', 'YouTube Production'),
  ('podcast', 'Podcast'),
  ('photography_campaign', 'Photography Campaign'),
  ('publication', 'Publication'),
  ('other', 'Other')
ON CONFLICT (slug) DO NOTHING;

-- 2. DEMONSTRATION AUTH USERS (LOCAL DEV ONLY)
INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'ananya.demo@cwid.example', '{"demo": true}'),
  ('00000000-0000-4000-8000-000000000002', 'tomasz.demo@cwid.example', '{"demo": true}'),
  ('00000000-0000-4000-8000-000000000003', 'meiling.demo@cwid.example', '{"demo": true}')
ON CONFLICT (id) DO NOTHING;

-- 3. DEMONSTRATION PROFILES
INSERT INTO public.profiles (id, handle, display_name, headline, statement, availability, visibility, avatar_storage_path)
VALUES
  (
    '00000000-0000-4000-8000-000000000001',
    'ananya-deshmukh',
    'Ananya Deshmukh',
    'Documentary & Narrative Director focusing on labour, craft, and coastal ecologies',
    'Works across observational documentary and independent short narrative cinema, partnering closely with location sound recordists and natural-light cinematographers.',
    'open_to_work',
    'public',
    '/media/people/ananya-deshmukh.jpg'
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    'tomasz-kowalski',
    'Tomasz Kowalski',
    'Director of Photography · 16mm, large-format digital, and architectural lighting',
    'Specializes in mixed-daylight interior cinematography and restrained camera movement for documentaries, brand films, and serialized drama.',
    'selective',
    'public',
    '/media/people/tomasz-kowalski.jpg'
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    'meiling-tan',
    'Mei-Ling Tan',
    'Lead Picture Editor & Finishing Supervisor across documentary, series, and long-form essays',
    'Cuts character-driven documentary features, limited digital series, and research-heavy YouTube essays with disciplined pacing and clean finishing handoffs.',
    'open_to_work',
    'public',
    '/media/people/meiling-tan.jpg'
  )
ON CONFLICT (id) DO NOTHING;

-- Profile primary/secondary roles
INSERT INTO public.profile_roles (profile_id, role_id, is_primary, display_order)
SELECT '00000000-0000-4000-8000-000000000001', id, (slug = 'director'), CASE slug WHEN 'director' THEN 0 WHEN 'field-producer' THEN 1 ELSE 2 END
FROM public.professional_roles WHERE slug IN ('director', 'field-producer', 'archival-researcher')
ON CONFLICT (profile_id, role_id) DO NOTHING;

INSERT INTO public.profile_roles (profile_id, role_id, is_primary, display_order)
SELECT '00000000-0000-4000-8000-000000000002', id, (slug = 'cinematographer'), CASE slug WHEN 'cinematographer' THEN 0 WHEN 'camera-operator' THEN 1 ELSE 2 END
FROM public.professional_roles WHERE slug IN ('cinematographer', 'camera-operator', 'lighting-designer')
ON CONFLICT (profile_id, role_id) DO NOTHING;

INSERT INTO public.profile_roles (profile_id, role_id, is_primary, display_order)
SELECT '00000000-0000-4000-8000-000000000003', id, (slug = 'video-editor'), CASE slug WHEN 'video-editor' THEN 0 WHEN 'conform-supervisor' THEN 1 ELSE 2 END
FROM public.professional_roles WHERE slug IN ('video-editor', 'conform-supervisor', 'story-editor')
ON CONFLICT (profile_id, role_id) DO NOTHING;

-- Profile skills
INSERT INTO public.profile_skills (profile_id, skill_id, display_order)
SELECT '00000000-0000-4000-8000-000000000001', id, row_number() OVER (ORDER BY slug) - 1
FROM public.skills WHERE slug IN ('observational-direction', 'archival-research', 'documentary-story-structure', '16mm-production-planning', 'field-interviewing')
ON CONFLICT (profile_id, skill_id) DO NOTHING;

INSERT INTO public.profile_skills (profile_id, skill_id, display_order)
SELECT '00000000-0000-4000-8000-000000000002', id, row_number() OVER (ORDER BY slug) - 1
FROM public.skills WHERE slug IN ('16mm-film-capture', 'arri-alexa-mini-lf', 'natural-light-cinematography', 'anamorphic-optics', 'color-pipeline-pre-vis')
ON CONFLICT (profile_id, skill_id) DO NOTHING;

INSERT INTO public.profile_skills (profile_id, skill_id, display_order)
SELECT '00000000-0000-4000-8000-000000000003', id, row_number() OVER (ORDER BY slug) - 1
FROM public.skills WHERE slug IN ('long-form-offline-edit', 'davinci-resolve-conform', 'documentary-pacing')
ON CONFLICT (profile_id, skill_id) DO NOTHING;

-- Profile primary locations
INSERT INTO public.profile_locations (profile_id, city, country_code, label, is_primary)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'Mumbai', 'IN', 'Mumbai / Lisbon', true),
  ('00000000-0000-4000-8000-000000000002', 'Warsaw', 'PL', 'Warsaw / London', true),
  ('00000000-0000-4000-8000-000000000003', 'Singapore', 'SG', 'Singapore', true)
ON CONFLICT DO NOTHING;

-- 4. DEMONSTRATION ORGANISATIONS
INSERT INTO public.organisations (id, slug, name, category_id, focus_summary, description, website_url, visibility, created_by)
SELECT
  '00000000-0000-4000-9000-000000000001',
  'north-pier-unit',
  'North Pier Documentary Unit',
  id,
  'Independent non-fiction production house commissioning field documentaries and visual essays.',
  'Demonstration production house uniting observational directors, field recordists, and natural-light cinematographers.',
  'https://northpier.demo.example',
  'public',
  '00000000-0000-4000-8000-000000000001'
FROM public.organisation_categories WHERE slug = 'production_house'
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.organisation_members (organisation_id, profile_id, member_role, title, status)
VALUES
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', 'owner', 'Associate Director', 'active'),
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000002', 'project_manager', 'Principal Cinematographer', 'active')
ON CONFLICT (organisation_id, profile_id) DO NOTHING;

-- 5. DEMONSTRATION PROJECT & VERIFIED CREDITS
INSERT INTO public.projects (id, slug, title, category_id, release_year, release_status, visibility, logline, description, runtime_or_format, created_by)
SELECT
  '00000000-0000-4000-b000-000000000001',
  'kiln-and-harbour',
  'Kiln & Harbour',
  id,
  2026,
  'released',
  'public',
  'An observational portrait of tidal brick-kilns and maritime timber yards across the Konkan coast.',
  'Shot on 16mm and large-format digital over fourteen weeks of monsoon transition.',
  '38 min · Documentary Short',
  '00000000-0000-4000-8000-000000000001'
FROM public.project_categories WHERE slug = 'documentary'
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.project_organisations (project_id, organisation_id, relationship_type, confirmation_status, proposed_by, confirmed_by, confirmed_at)
VALUES (
  '00000000-0000-4000-b000-000000000001',
  '00000000-0000-4000-9000-000000000001',
  'production_company',
  'confirmed',
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  now()
)
ON CONFLICT (project_id, organisation_id, relationship_type) DO NOTHING;

INSERT INTO public.project_credits (id, project_id, contributor_id, proposed_by, role_title, department, contribution_note, status, visibility, locked_at)
VALUES
  (
    '00000000-0000-4000-c000-000000000001',
    '00000000-0000-4000-b000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'Director',
    'Direction',
    'Directed field production and archival synthesis across coastal kiln sites.',
    'confirmed',
    'public',
    now()
  ),
  (
    '00000000-0000-4000-c000-000000000002',
    '00000000-0000-4000-b000-000000000001',
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000001',
    'Director of Photography',
    'Camera & Lighting',
    'Captured primary 16mm sequences and designed natural-light night exteriors.',
    'confirmed',
    'public',
    now()
  ),
  (
    '00000000-0000-4000-c000-000000000003',
    '00000000-0000-4000-b000-000000000001',
    '00000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000001',
    'Lead Picture Editor',
    'Editorial & Post',
    'Assembled and locked picture edit across three documentary acts.',
    'accepted',
    'public',
    now()
  )
ON CONFLICT (id) DO NOTHING;

-- 6. DEMONSTRATION OPPORTUNITIES (PAID VS UNPAID COLLABORATION)
INSERT INTO public.opportunities (
  id,
  slug,
  title,
  issuer_kind,
  issuer_organisation_id,
  created_by,
  engagement_format,
  compensation_kind,
  compensation_summary,
  location_model,
  location_label,
  timeline_window,
  scope_summary,
  application_deadline,
  status
)
VALUES
  (
    '00000000-0000-4000-d000-000000000001',
    'location-sound-recordist-konkan-doc',
    'Location Sound Recordist — Monsoon Field Unit',
    'organisation',
    '00000000-0000-4000-9000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'production_crew_call',
    'paid',
    'Day rate disclosed on shortlist (paid union-aligned scale)',
    'on_site',
    'Mumbai / Konkan Coast',
    'Four weeks (Q2 2027)',
    'Four-week documentary location recording block requiring multi-channel portable rig and coastal weatherproofing.',
    '2027-03-15',
    'open'
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;
