-- =============================================================================
-- WIP PRODUCTION-SAFE TAXONOMY SEED DATA
-- Safe to execute on staging and production databases.
-- Contains ONLY canonical lookup tables (roles, skills, org & project categories).
-- Zero demo accounts, profiles, projects, or user data.
-- =============================================================================

INSERT INTO public.professional_roles (slug, name, category) VALUES
  ('director', 'Director', 'direction'),
  ('creative-director', 'Creative Director', 'direction'),
  ('field-producer', 'Field Producer', 'production'),
  ('executive-producer', 'Executive Producer', 'production'),
  ('producer', 'Producer', 'production'),
  ('archival-researcher', 'Archival Researcher', 'writing'),
  ('writer', 'Writer', 'writing'),
  ('cinematographer', 'Cinematographer', 'cinematography'),
  ('camera-operator', 'Camera Operator', 'cinematography'),
  ('lighting-designer', 'Lighting Designer', 'cinematography'),
  ('video-editor', 'Video Editor', 'editing'),
  ('conform-supervisor', 'Conform Supervisor', 'editing'),
  ('story-editor', 'Story Editor', 'editing'),
  ('colorist', 'Colorist', 'editing'),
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
