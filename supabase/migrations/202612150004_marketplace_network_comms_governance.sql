-- CWID Migration 0004: Marketplace (Module G), Network (Module H), Communication (Module I), Trust & Governance (Module J)

-- =============================================================================
-- MODULE G: MARKETPLACE
-- =============================================================================

CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug extensions.citext NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 180),
  issuer_kind text NOT NULL CHECK (issuer_kind IN ('organisation', 'person')),
  issuer_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  issuer_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  engagement_format public.engagement_format NOT NULL,
  compensation_kind public.compensation_kind NOT NULL,
  compensation_summary text NOT NULL CHECK (char_length(trim(compensation_summary)) BETWEEN 3 AND 280),
  location_model public.location_model NOT NULL,
  location_label text NOT NULL CHECK (char_length(trim(location_label)) BETWEEN 2 AND 140),
  timeline_window text NOT NULL DEFAULT '' CHECK (char_length(timeline_window) <= 120),
  scope_summary text NOT NULL CHECK (char_length(trim(scope_summary)) BETWEEN 10 AND 4000),
  application_deadline date NOT NULL,
  status public.opportunity_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT opportunities_single_issuer CHECK (
    (issuer_kind = 'organisation' AND issuer_organisation_id IS NOT NULL AND issuer_profile_id IS NULL)
    OR (issuer_kind = 'person' AND issuer_profile_id IS NOT NULL AND issuer_organisation_id IS NULL)
  ),
  -- Keep paid employment/commissions strictly distinct from unpaid collaboration
  CONSTRAINT opportunities_paid_employment_must_be_paid CHECK (
    engagement_format NOT IN ('full_time_employment', 'retainer')
    OR compensation_kind = 'paid'
  )
);

CREATE INDEX idx_opportunities_status_deadline ON public.opportunities(status, application_deadline);
CREATE INDEX idx_opportunities_org_id ON public.opportunities(issuer_organisation_id);
CREATE INDEX idx_opportunities_profile_id ON public.opportunities(issuer_profile_id);
CREATE INDEX idx_opportunities_comp_kind ON public.opportunities(compensation_kind);

CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.opportunity_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  role_id uuid REFERENCES public.professional_roles(id) ON DELETE SET NULL,
  role_title text NOT NULL CHECK (char_length(trim(role_title)) BETWEEN 2 AND 120),
  UNIQUE (opportunity_id, role_title)
);

CREATE TABLE public.opportunity_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE RESTRICT,
  is_required boolean NOT NULL DEFAULT true,
  UNIQUE (opportunity_id, skill_id)
);

CREATE TABLE public.opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  portfolio_entry_id uuid REFERENCES public.portfolio_entries(id) ON DELETE SET NULL,
  cover_note text NOT NULL CHECK (char_length(trim(cover_note)) BETWEEN 10 AND 3000),
  status public.application_status NOT NULL DEFAULT 'submitted',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, applicant_id)
);

CREATE INDEX idx_opportunity_applications_applicant ON public.opportunity_applications(applicant_id);
CREATE INDEX idx_opportunity_applications_opp ON public.opportunity_applications(opportunity_id);

CREATE TRIGGER trg_opportunity_applications_updated_at
  BEFORE UPDATE ON public.opportunity_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.opportunity_saves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (opportunity_id, profile_id)
);

-- =============================================================================
-- MODULE H: NETWORK
-- =============================================================================

CREATE TABLE public.connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status public.connection_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT connections_no_self CHECK (requester_id <> recipient_id)
);

CREATE UNIQUE INDEX idx_connections_unique_pair
  ON public.connections(LEAST(requester_id, recipient_id), GREATEST(requester_id, recipient_id));
CREATE INDEX idx_connections_recipient ON public.connections(recipient_id, status);

CREATE TRIGGER trg_connections_updated_at
  BEFORE UPDATE ON public.connections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_kind text NOT NULL CHECK (target_kind IN ('profile', 'organisation')),
  target_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT follows_single_target CHECK (
    (target_kind = 'profile' AND target_profile_id IS NOT NULL AND target_organisation_id IS NULL AND target_profile_id <> follower_id)
    OR (target_kind = 'organisation' AND target_organisation_id IS NOT NULL AND target_profile_id IS NULL)
  )
);

CREATE UNIQUE INDEX idx_follows_profile_unique
  ON public.follows(follower_id, target_profile_id)
  WHERE target_kind = 'profile';
CREATE UNIQUE INDEX idx_follows_org_unique
  ON public.follows(follower_id, target_organisation_id)
  WHERE target_kind = 'organisation';

CREATE TABLE public.recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 20 AND 2000),
  visibility public.visibility_level NOT NULL DEFAULT 'public',
  is_accepted_by_recipient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recommendations_no_self CHECK (author_id <> recipient_id)
);

CREATE INDEX idx_recommendations_recipient ON public.recommendations(recipient_id, is_accepted_by_recipient);

CREATE TRIGGER trg_recommendations_updated_at
  BEFORE UPDATE ON public.recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- MODULE I: COMMUNICATION
-- =============================================================================

CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  context_kind public.conversation_context_kind NOT NULL DEFAULT 'direct',
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE SET NULL,
  subject text NOT NULL CHECK (char_length(trim(subject)) BETWEEN 2 AND 180),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_conversations_project_id ON public.conversations(project_id);
CREATE INDEX idx_conversations_opportunity_id ON public.conversations(opportunity_id);

CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.conversation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role public.conversation_member_role NOT NULL DEFAULT 'participant',
  last_read_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (conversation_id, profile_id)
);

CREATE INDEX idx_conversation_members_profile_id ON public.conversation_members(profile_id);

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 5000),
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation_created ON public.messages(conversation_id, created_at ASC);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category public.notification_category NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 180),
  detail text NOT NULL DEFAULT '' CHECK (char_length(detail) <= 1000),
  target_kind text NOT NULL DEFAULT '',
  target_id uuid,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient_unread ON public.notifications(recipient_id, created_at DESC) WHERE read_at IS NULL;

-- =============================================================================
-- MODULE J: TRUST AND GOVERNANCE
-- =============================================================================

CREATE TABLE public.verification_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_kind public.verification_subject_kind NOT NULL,
  subject_profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_organisation_id uuid REFERENCES public.organisations(id) ON DELETE CASCADE,
  subject_credit_id uuid REFERENCES public.project_credits(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status public.verification_status NOT NULL DEFAULT 'pending',
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT verification_cases_single_subject CHECK (
    (subject_kind = 'profile' AND subject_profile_id IS NOT NULL AND subject_organisation_id IS NULL AND subject_credit_id IS NULL)
    OR (subject_kind = 'organisation' AND subject_organisation_id IS NOT NULL AND subject_profile_id IS NULL AND subject_credit_id IS NULL)
    OR (subject_kind = 'credit' AND subject_credit_id IS NOT NULL AND subject_profile_id IS NULL AND subject_organisation_id IS NULL)
  )
);

CREATE INDEX idx_verification_cases_requested_by ON public.verification_cases(requested_by);

CREATE TRIGGER trg_verification_cases_updated_at
  BEFORE UPDATE ON public.verification_cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.verification_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.verification_cases(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  evidence_type text NOT NULL CHECK (char_length(trim(evidence_type)) BETWEEN 2 AND 80),
  bucket_id text NOT NULL CHECK (bucket_id = 'verification-evidence'),
  storage_path text NOT NULL CHECK (char_length(trim(storage_path)) >= 3),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket_id, storage_path)
);

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  target_kind text NOT NULL CHECK (target_kind IN ('profile', 'organisation', 'project', 'credit', 'opportunity', 'message')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 160),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 2000),
  status public.report_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reports_reporter_id ON public.reports(reporter_id);
CREATE INDEX idx_reports_status ON public.reports(status);

CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(trim(action)) >= 2),
  entity_table text NOT NULL CHECK (char_length(trim(entity_table)) >= 2),
  entity_id uuid NOT NULL,
  summary text NOT NULL DEFAULT '' CHECK (char_length(summary) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_table, entity_id, created_at DESC);

CREATE TABLE public.admin_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  report_id uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  case_id uuid REFERENCES public.verification_cases(id) ON DELETE SET NULL,
  action_type text NOT NULL CHECK (char_length(trim(action_type)) >= 2),
  rationale text NOT NULL CHECK (char_length(trim(rationale)) BETWEEN 5 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
