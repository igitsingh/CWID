-- CWID Migration 0005: Security Helper Functions, RLS Policies (All 44 Tables), Safe Views, and Storage Policies

-- =============================================================================
-- 1. SECURITY DEFINER AUTHORIZATION HELPERS (PREVENT RLS RECURSION)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.are_connected(p_a uuid, p_b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_a IS NULL OR p_b IS NULL THEN false
    WHEN p_a = p_b THEN true
    ELSE EXISTS (
      SELECT 1
      FROM public.connections c
      WHERE c.status = 'accepted'
        AND (
          (c.requester_id = p_a AND c.recipient_id = p_b)
          OR (c.requester_id = p_b AND c.recipient_id = p_a)
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_profile(p_profile_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = p_profile_id
      AND (
        p.visibility = 'public'
        OR p.id = p_uid
        OR (p.visibility = 'network_only' AND public.are_connected(p.id, p_uid))
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(
  p_org_id uuid,
  p_uid uuid,
  p_roles public.organisation_member_role[] DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_org_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.organisation_members om
      WHERE om.organisation_id = p_org_id
        AND om.profile_id = p_uid
        AND om.status = 'active'
        AND (p_roles IS NULL OR om.member_role = ANY(p_roles))
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_project(p_project_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects pr
    WHERE pr.id = p_project_id
      AND pr.deleted_at IS NULL
      AND (
        pr.visibility = 'public'
        OR pr.created_by = p_uid
        OR (
          p_uid IS NOT NULL AND (
            EXISTS (
              SELECT 1
              FROM public.project_credits pc
              WHERE pc.project_id = pr.id
                AND pc.contributor_id = p_uid
                AND pc.status <> 'withdrawn'
            )
            OR EXISTS (
              SELECT 1
              FROM public.project_organisations po
              WHERE po.project_id = pr.id
                AND public.is_org_member(po.organisation_id, p_uid, NULL)
            )
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_manager_or_creator(p_project_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_project_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.projects pr
      WHERE pr.id = p_project_id
        AND pr.deleted_at IS NULL
        AND (
          pr.created_by = p_uid
          OR EXISTS (
            SELECT 1
            FROM public.project_organisations po
            WHERE po.project_id = pr.id
              AND po.confirmation_status = 'confirmed'
              AND public.is_org_member(
                po.organisation_id,
                p_uid,
                ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
              )
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_view_credit(p_credit_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_credits pc
    WHERE pc.id = p_credit_id
      AND public.can_view_project(pc.project_id, p_uid)
      AND (
        pc.contributor_id = p_uid
        OR pc.proposed_by = p_uid
        OR (
          pc.is_confidential = false
          AND pc.status <> 'withdrawn'
          AND (
            pc.visibility = 'public'
            OR (pc.visibility = 'network_only' AND public.are_connected(pc.contributor_id, p_uid))
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_member(p_conversation_id uuid, p_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN p_conversation_id IS NULL OR p_uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      WHERE cm.conversation_id = p_conversation_id
        AND cm.profile_id = p_uid
    )
  END;
$$;

-- =============================================================================
-- 2. ENABLE ROW LEVEL SECURITY ON ALL 44 TABLES
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_experience ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.organisation_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_verifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_links ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_compensation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_history ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.project_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitation_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.portfolio_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_entries ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_saves ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.verification_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 3. SCHEMA & TABLE PRIVILEGE BASELINE
-- =============================================================================

GRANT USAGE ON SCHEMA public, extensions TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Public taxonomy / read-mostly tables
GRANT SELECT ON public.professional_roles, public.skills, public.organisation_categories, public.project_categories TO anon, authenticated;

-- Entity read access for anon & authenticated (gated by RLS)
GRANT SELECT ON
  public.profiles,
  public.profile_roles,
  public.profile_skills,
  public.profile_locations,
  public.profile_links,
  public.profile_experience,
  public.organisations,
  public.organisation_members,
  public.organisation_locations,
  public.organisation_verifications,
  public.projects,
  public.project_organisations,
  public.project_assets,
  public.project_links,
  public.project_credits,
  public.credit_confirmations,
  public.portfolio_sections,
  public.portfolio_entries,
  public.opportunities,
  public.opportunity_roles,
  public.opportunity_skills,
  public.recommendations
TO anon, authenticated;

-- Authenticated-only read/write tables (gated by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.profile_roles,
  public.profile_skills,
  public.profile_locations,
  public.profile_links,
  public.profile_experience,
  public.organisations,
  public.organisation_members,
  public.organisation_locations,
  public.projects,
  public.project_organisations,
  public.project_assets,
  public.project_links,
  public.credit_compensation,
  public.portfolio_sections,
  public.portfolio_entries,
  public.opportunities,
  public.opportunity_roles,
  public.opportunity_skills,
  public.opportunity_applications,
  public.opportunity_saves,
  public.connections,
  public.follows,
  public.recommendations,
  public.conversations,
  public.conversation_members,
  public.messages
TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.project_credits, public.credit_disputes, public.project_invitations, public.notifications, public.verification_cases, public.reports TO authenticated;
GRANT SELECT, INSERT ON public.credit_confirmations, public.verification_evidence TO authenticated;
GRANT SELECT ON public.credit_history, public.invitation_events, public.audit_logs TO authenticated;

-- =============================================================================
-- 4. MODULE A: IDENTITY POLICIES
-- =============================================================================

CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(id, auth.uid()));

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY professional_roles_select ON public.professional_roles
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY skills_select ON public.skills
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY profile_roles_select ON public.profile_roles
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_roles_manage_own ON public.profile_roles
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_skills_select ON public.profile_skills
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_skills_manage_own ON public.profile_skills
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_locations_select ON public.profile_locations
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_locations_manage_own ON public.profile_locations
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_links_select ON public.profile_links
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_links_manage_own ON public.profile_links
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY profile_experience_select ON public.profile_experience
  FOR SELECT TO anon, authenticated
  USING (public.can_view_profile(profile_id, auth.uid()));

CREATE POLICY profile_experience_manage_own ON public.profile_experience
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- =============================================================================
-- 5. MODULE B: ORGANISATIONS POLICIES
-- =============================================================================

CREATE POLICY organisation_categories_select ON public.organisation_categories
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY organisations_select ON public.organisations
  FOR SELECT TO anon, authenticated
  USING (
    visibility = 'public'
    OR created_by = auth.uid()
    OR public.is_org_member(id, auth.uid(), NULL)
  );

CREATE POLICY organisations_insert ON public.organisations
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY organisations_update_admin ON public.organisations
  FOR UPDATE TO authenticated
  USING (
    public.is_org_member(
      id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  );

CREATE POLICY organisation_members_select ON public.organisation_members
  FOR SELECT TO anon, authenticated
  USING (
    profile_id = auth.uid()
    OR public.is_org_member(organisation_id, auth.uid(), NULL)
    OR (
      status = 'active'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.visibility = 'public'
      )
    )
  );

CREATE POLICY organisation_members_manage ON public.organisation_members
  FOR ALL TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
    OR (
      -- Org creator may add themselves as initial owner
      profile_id = auth.uid()
      AND member_role = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.created_by = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
    OR (
      profile_id = auth.uid()
      AND member_role = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.organisations o
        WHERE o.id = organisation_id AND o.created_by = auth.uid()
      )
    )
  );

CREATE POLICY organisation_locations_select ON public.organisation_locations
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organisations o
      WHERE o.id = organisation_id
        AND (o.visibility = 'public' OR public.is_org_member(o.id, auth.uid(), NULL))
    )
  );

CREATE POLICY organisation_locations_manage ON public.organisation_locations
  FOR ALL TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin']::public.organisation_member_role[]
    )
  );

CREATE POLICY organisation_verifications_select ON public.organisation_verifications
  FOR SELECT TO anon, authenticated
  USING (
    verification_status = 'verified'
    OR public.is_org_member(organisation_id, auth.uid(), NULL)
  );

-- =============================================================================
-- 6. MODULE C: PROJECTS POLICIES
-- =============================================================================

CREATE POLICY project_categories_select ON public.project_categories
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY projects_select ON public.projects
  FOR SELECT TO anon, authenticated
  USING (public.can_view_project(id, auth.uid()));

CREATE POLICY projects_insert ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY projects_update ON public.projects
  FOR UPDATE TO authenticated
  USING (public.is_project_manager_or_creator(id, auth.uid()))
  WITH CHECK (public.is_project_manager_or_creator(id, auth.uid()));

CREATE POLICY project_organisations_select ON public.project_organisations
  FOR SELECT TO anon, authenticated
  USING (public.can_view_project(project_id, auth.uid()));

CREATE POLICY project_organisations_insert ON public.project_organisations
  FOR INSERT TO authenticated
  WITH CHECK (
    proposed_by = auth.uid()
    AND public.is_project_manager_or_creator(project_id, auth.uid())
  );

CREATE POLICY project_organisations_update ON public.project_organisations
  FOR UPDATE TO authenticated
  USING (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
    )
  )
  WITH CHECK (
    public.is_org_member(
      organisation_id,
      auth.uid(),
      ARRAY['owner', 'admin', 'project_manager']::public.organisation_member_role[]
    )
  );

CREATE POLICY project_assets_select ON public.project_assets
  FOR SELECT TO anon, authenticated
  USING (
    public.can_view_project(project_id, auth.uid())
    AND (
      visibility = 'public'
      OR uploaded_by = auth.uid()
      OR public.is_project_manager_or_creator(project_id, auth.uid())
      OR EXISTS (
        SELECT 1 FROM public.project_credits pc
        WHERE pc.project_id = project_assets.project_id
          AND pc.contributor_id = auth.uid()
          AND pc.status IN ('accepted', 'confirmed')
      )
    )
  );

CREATE POLICY project_assets_manage ON public.project_assets
  FOR ALL TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
  )
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.is_project_manager_or_creator(project_id, auth.uid())
  );

CREATE POLICY project_links_select ON public.project_links
  FOR SELECT TO anon, authenticated
  USING (
    public.can_view_project(project_id, auth.uid())
    AND (visibility = 'public' OR public.is_project_manager_or_creator(project_id, auth.uid()))
  );

CREATE POLICY project_links_manage ON public.project_links
  FOR ALL TO authenticated
  USING (public.is_project_manager_or_creator(project_id, auth.uid()))
  WITH CHECK (public.is_project_manager_or_creator(project_id, auth.uid()));

-- =============================================================================
-- 7. MODULE D: CREDITS & COMPENSATION POLICIES
-- =============================================================================

CREATE POLICY project_credits_select ON public.project_credits
  FOR SELECT TO anon, authenticated
  USING (public.can_view_credit(id, auth.uid()));

CREATE POLICY project_credits_insert ON public.project_credits
  FOR INSERT TO authenticated
  WITH CHECK (
    proposed_by = auth.uid()
    AND (
      -- Project creator/manager proposes a credit OR contributor claims a credit on a visible project
      public.is_project_manager_or_creator(project_id, auth.uid())
      OR (contributor_id = auth.uid() AND status = 'claimed' AND public.can_view_project(project_id, auth.uid()))
    )
  );

-- Note: trg_project_credits_governance enforces that once status is accepted/confirmed,
-- ONLY contributor_id can modify the credit (creators cannot silently edit others' accepted credits).
CREATE POLICY project_credits_update ON public.project_credits
  FOR UPDATE TO authenticated
  USING (
    contributor_id = auth.uid()
    OR (status = 'proposed' AND public.is_project_manager_or_creator(project_id, auth.uid()))
  )
  WITH CHECK (
    contributor_id = auth.uid()
    OR (status = 'proposed' AND public.is_project_manager_or_creator(project_id, auth.uid()))
  );

CREATE POLICY credit_confirmations_select ON public.credit_confirmations
  FOR SELECT TO anon, authenticated
  USING (public.can_view_credit(credit_id, auth.uid()));

CREATE POLICY credit_confirmations_insert ON public.credit_confirmations
  FOR INSERT TO authenticated
  WITH CHECK (confirmed_by_profile_id = auth.uid());

CREATE POLICY credit_disputes_select ON public.credit_disputes
  FOR SELECT TO authenticated
  USING (
    opened_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (pc.contributor_id = auth.uid() OR public.is_project_manager_or_creator(pc.project_id, auth.uid()))
    )
  );

CREATE POLICY credit_disputes_insert ON public.credit_disputes
  FOR INSERT TO authenticated
  WITH CHECK (
    opened_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (
          pc.contributor_id = auth.uid()
          OR public.is_project_manager_or_creator(pc.project_id, auth.uid())
        )
    )
  );

-- Compensation is strictly private by default; anon NEVER has access.
CREATE POLICY credit_compensation_select ON public.credit_compensation
  FOR SELECT TO authenticated
  USING (
    contributor_id = auth.uid()
    OR (
      is_disclosed = true
      AND public.can_view_credit(credit_id, auth.uid())
      AND (
        visibility = 'public'
        OR (visibility = 'network_only' AND public.are_connected(contributor_id, auth.uid()))
      )
    )
  );

CREATE POLICY credit_compensation_manage_own ON public.credit_compensation
  FOR ALL TO authenticated
  USING (contributor_id = auth.uid())
  WITH CHECK (contributor_id = auth.uid());

CREATE POLICY credit_history_select ON public.credit_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.project_credits pc
      WHERE pc.id = credit_id
        AND (pc.contributor_id = auth.uid() OR public.is_project_manager_or_creator(pc.project_id, auth.uid()))
    )
  );

-- =============================================================================
-- 8. MODULE E & F: INVITATIONS & PORTFOLIO POLICIES
-- =============================================================================

CREATE POLICY project_invitations_select ON public.project_invitations
  FOR SELECT TO authenticated
  USING (
    invited_by = auth.uid()
    OR invitee_profile_id = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
    OR lower(invitee_email::text) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY project_invitations_insert ON public.project_invitations
  FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND public.is_project_manager_or_creator(project_id, auth.uid())
  );

CREATE POLICY project_invitations_update ON public.project_invitations
  FOR UPDATE TO authenticated
  USING (
    invited_by = auth.uid()
    OR invitee_profile_id = auth.uid()
    OR public.is_project_manager_or_creator(project_id, auth.uid())
    OR lower(invitee_email::text) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );

CREATE POLICY invitation_events_select ON public.invitation_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.project_invitations pi
      WHERE pi.id = invitation_id
        AND (
          pi.invited_by = auth.uid()
          OR pi.invitee_profile_id = auth.uid()
          OR public.is_project_manager_or_creator(pi.project_id, auth.uid())
        )
    )
  );

CREATE POLICY portfolio_sections_select ON public.portfolio_sections
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (is_visible = true AND public.can_view_profile(owner_id, auth.uid()))
  );

CREATE POLICY portfolio_sections_manage_own ON public.portfolio_sections
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY portfolio_entries_select ON public.portfolio_entries
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (
      is_visible = true
      AND public.can_view_profile(owner_id, auth.uid())
      AND public.can_view_credit(credit_id, auth.uid())
    )
  );

CREATE POLICY portfolio_entries_manage_own ON public.portfolio_entries
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

-- =============================================================================
-- 9. MODULE G, H, I, J: MARKETPLACE, NETWORK, COMMS, TRUST POLICIES
-- =============================================================================

CREATE POLICY opportunities_select ON public.opportunities
  FOR SELECT TO anon, authenticated
  USING (
    status = 'open'
    OR created_by = auth.uid()
    OR (issuer_kind = 'person' AND issuer_profile_id = auth.uid())
    OR (issuer_kind = 'organisation' AND public.is_org_member(issuer_organisation_id, auth.uid(), NULL))
  );

CREATE POLICY opportunities_insert ON public.opportunities
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      (issuer_kind = 'person' AND issuer_profile_id = auth.uid())
      OR (
        issuer_kind = 'organisation'
        AND public.is_org_member(
          issuer_organisation_id,
          auth.uid(),
          ARRAY['owner', 'admin', 'recruiter', 'project_manager']::public.organisation_member_role[]
        )
      )
    )
  );

CREATE POLICY opportunities_update ON public.opportunities
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid()
    OR (
      issuer_kind = 'organisation'
      AND public.is_org_member(
        issuer_organisation_id,
        auth.uid(),
        ARRAY['owner', 'admin', 'recruiter', 'project_manager']::public.organisation_member_role[]
      )
    )
  );

CREATE POLICY opportunity_roles_select ON public.opportunity_roles
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND (o.status = 'open' OR o.created_by = auth.uid())));

CREATE POLICY opportunity_roles_manage ON public.opportunity_roles
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()));

CREATE POLICY opportunity_skills_select ON public.opportunity_skills
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND (o.status = 'open' OR o.created_by = auth.uid())));

CREATE POLICY opportunity_skills_manage ON public.opportunity_skills
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.created_by = auth.uid()));

CREATE POLICY opportunity_applications_select ON public.opportunity_applications
  FOR SELECT TO authenticated
  USING (
    applicant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id
        AND (
          o.created_by = auth.uid()
          OR (
            o.issuer_kind = 'organisation'
            AND public.is_org_member(
              o.issuer_organisation_id,
              auth.uid(),
              ARRAY['owner', 'admin', 'recruiter']::public.organisation_member_role[]
            )
          )
        )
    )
  );

CREATE POLICY opportunity_applications_insert ON public.opportunity_applications
  FOR INSERT TO authenticated
  WITH CHECK (applicant_id = auth.uid());

CREATE POLICY opportunity_applications_update ON public.opportunity_applications
  FOR UPDATE TO authenticated
  USING (
    applicant_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = opportunity_id
        AND (
          o.created_by = auth.uid()
          OR (
            o.issuer_kind = 'organisation'
            AND public.is_org_member(
              o.issuer_organisation_id,
              auth.uid(),
              ARRAY['owner', 'admin', 'recruiter']::public.organisation_member_role[]
            )
          )
        )
    )
  );

CREATE POLICY opportunity_saves_manage_own ON public.opportunity_saves
  FOR ALL TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- Network
CREATE POLICY connections_select_own ON public.connections
  FOR SELECT TO authenticated
  USING (requester_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY connections_insert_own ON public.connections
  FOR INSERT TO authenticated
  WITH CHECK (requester_id = auth.uid());

CREATE POLICY connections_update_own ON public.connections
  FOR UPDATE TO authenticated
  USING (requester_id = auth.uid() OR recipient_id = auth.uid());

CREATE POLICY follows_manage_own ON public.follows
  FOR ALL TO authenticated
  USING (follower_id = auth.uid())
  WITH CHECK (follower_id = auth.uid());

CREATE POLICY recommendations_select ON public.recommendations
  FOR SELECT TO anon, authenticated
  USING (
    author_id = auth.uid()
    OR recipient_id = auth.uid()
    OR (is_accepted_by_recipient = true AND visibility = 'public' AND public.can_view_profile(recipient_id, auth.uid()))
  );

CREATE POLICY recommendations_insert ON public.recommendations
  FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());

CREATE POLICY recommendations_update ON public.recommendations
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR recipient_id = auth.uid());

-- Conversations & Messages: Strictly authorised members only
CREATE POLICY conversations_select_member ON public.conversations
  FOR SELECT TO authenticated
  USING (created_by = auth.uid() OR public.is_conversation_member(id, auth.uid()));

CREATE POLICY conversations_insert_auth ON public.conversations
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY conversation_members_select ON public.conversation_members
  FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));

CREATE POLICY conversation_members_insert ON public.conversation_members
  FOR INSERT TO authenticated
  WITH CHECK (
    profile_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.created_by = auth.uid()
    )
  );

CREATE POLICY messages_select_member ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_conversation_member(conversation_id, auth.uid()));

CREATE POLICY messages_insert_member ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND public.is_conversation_member(conversation_id, auth.uid())
  );

CREATE POLICY messages_update_own ON public.messages
  FOR UPDATE TO authenticated
  USING (sender_id = auth.uid() AND public.is_conversation_member(conversation_id, auth.uid()))
  WITH CHECK (sender_id = auth.uid());

-- Notifications
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_id = auth.uid());

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- Trust & Governance
CREATE POLICY verification_cases_select_own ON public.verification_cases
  FOR SELECT TO authenticated
  USING (requested_by = auth.uid());

CREATE POLICY verification_cases_insert_own ON public.verification_cases
  FOR INSERT TO authenticated
  WITH CHECK (requested_by = auth.uid());

CREATE POLICY verification_evidence_select_own ON public.verification_evidence
  FOR SELECT TO authenticated
  USING (
    uploaded_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.verification_cases vc
      WHERE vc.id = case_id AND vc.requested_by = auth.uid()
    )
  );

CREATE POLICY verification_evidence_insert_own ON public.verification_evidence
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.verification_cases vc
      WHERE vc.id = case_id AND vc.requested_by = auth.uid()
    )
  );

CREATE POLICY reports_select_own ON public.reports
  FOR SELECT TO authenticated
  USING (reporter_id = auth.uid());

CREATE POLICY reports_insert_own ON public.reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid());

CREATE POLICY audit_logs_select_actor ON public.audit_logs
  FOR SELECT TO authenticated
  USING (actor_id = auth.uid());

-- admin_actions has zero policies for anon/authenticated -> service_role only!

-- =============================================================================
-- 10. SAFE PUBLIC VIEWS (DISPUTE GUARD & INVITATION TOKEN PROTECTION)
-- =============================================================================

CREATE OR REPLACE VIEW public.public_project_credits AS
SELECT
  pc.id,
  pc.project_id,
  pc.contributor_id,
  pc.role_id,
  pc.role_title,
  pc.department,
  pc.contribution_note,
  pc.status,
  pc.visibility,
  (
    pc.status = 'confirmed'
    AND NOT EXISTS (
      SELECT 1 FROM public.credit_disputes cd
      WHERE cd.credit_id = pc.id AND cd.status IN ('open', 'under_review')
    )
  ) AS is_displayable_as_confirmed,
  pc.created_at,
  pc.updated_at
FROM public.project_credits pc
WHERE pc.is_confidential = false
  AND pc.status <> 'withdrawn'
  AND public.can_view_credit(pc.id, auth.uid());

GRANT SELECT ON public.public_project_credits TO anon, authenticated;

-- =============================================================================
-- 11. SUPABASE STORAGE BUCKETS & POLICIES (WHEN STORAGE SCHEMA IS PRESENT)
-- =============================================================================

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES
      ('profile-avatars', 'profile-avatars', true),
      ('organisation-logos', 'organisation-logos', true),
      ('project-artwork', 'project-artwork', true),
      ('project-documents', 'project-documents', false),
      ('verification-evidence', 'verification-evidence', false)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF to_regclass('storage.objects') IS NOT NULL THEN
    BEGIN
      EXECUTE $p$
        DROP POLICY IF EXISTS cwid_public_avatars_read ON storage.objects;
        CREATE POLICY cwid_public_avatars_read ON storage.objects
          FOR SELECT TO anon, authenticated
          USING (bucket_id IN ('profile-avatars', 'organisation-logos', 'project-artwork'));

        DROP POLICY IF EXISTS cwid_avatars_manage_own ON storage.objects;
        CREATE POLICY cwid_avatars_manage_own ON storage.objects
          FOR ALL TO authenticated
          USING (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
          WITH CHECK (bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

        DROP POLICY IF EXISTS cwid_verification_evidence_private ON storage.objects;
        CREATE POLICY cwid_verification_evidence_private ON storage.objects
          FOR ALL TO authenticated
          USING (
            bucket_id = 'verification-evidence'
            AND (storage.foldername(name))[2] = auth.uid()::text
          )
          WITH CHECK (
            bucket_id = 'verification-evidence'
            AND (storage.foldername(name))[2] = auth.uid()::text
          );
      $p$;
    EXCEPTION
      WHEN insufficient_privilege THEN
        RAISE NOTICE 'Skipping storage.objects policies (manage via Supabase Storage UI if needed).';
    END;
  END IF;
END;
$$;
