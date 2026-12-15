-- CWID Migration 0001: Extensions, Enum Types, and Shared Utility Functions

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA extensions;

-- Visibility & Availability
CREATE TYPE public.visibility_level AS ENUM ('public', 'network_only', 'private');
CREATE TYPE public.project_visibility AS ENUM ('public', 'unlisted', 'confidential');
CREATE TYPE public.availability_status AS ENUM ('open_to_work', 'selective', 'booked', 'unspecified');

-- Disciplines & Organisations
CREATE TYPE public.craft_category AS ENUM (
  'direction',
  'cinematography',
  'editing',
  'design',
  'animation',
  'photography',
  'writing',
  'production',
  'sound',
  'creator_publishing',
  'management'
);

CREATE TYPE public.organisation_member_role AS ENUM (
  'owner',
  'admin',
  'recruiter',
  'project_manager',
  'viewer'
);

CREATE TYPE public.organisation_member_status AS ENUM (
  'invited',
  'active',
  'suspended',
  'removed'
);

-- Projects & Credits
CREATE TYPE public.project_release_status AS ENUM (
  'in_production',
  'post_production',
  'released',
  'archived'
);

CREATE TYPE public.project_org_relationship AS ENUM (
  'client',
  'commissioning_agency',
  'production_company',
  'post_production_studio',
  'distribution_partner',
  'other'
);

CREATE TYPE public.org_confirmation_status AS ENUM (
  'proposed',
  'confirmed',
  'declined'
);

CREATE TYPE public.project_asset_kind AS ENUM (
  'artwork',
  'still',
  'document',
  'script_brief'
);

CREATE TYPE public.credit_status AS ENUM (
  'proposed',
  'claimed',
  'accepted',
  'confirmed',
  'disputed',
  'withdrawn'
);

CREATE TYPE public.confirmation_type AS ENUM (
  'contributor_acceptance',
  'creator_confirmation',
  'organisation_confirmation'
);

CREATE TYPE public.confirmation_decision AS ENUM (
  'confirmed',
  'declined'
);

CREATE TYPE public.dispute_status AS ENUM (
  'open',
  'under_review',
  'resolved_upheld',
  'resolved_amended',
  'dismissed'
);

CREATE TYPE public.compensation_arrangement AS ENUM (
  'paid_commission',
  'salaried_staff',
  'revenue_share',
  'pro_bono_collaborative',
  'undisclosed'
);

-- Invitations
CREATE TYPE public.invitation_status AS ENUM (
  'pending',
  'accepted',
  'rejected',
  'expired',
  'cancelled'
);

CREATE TYPE public.invitation_event_type AS ENUM (
  'created',
  'sent',
  'resent',
  'accepted',
  'rejected',
  'expired',
  'cancelled'
);

-- Marketplace
CREATE TYPE public.engagement_format AS ENUM (
  'freelance_gig',
  'full_time_employment',
  'retainer',
  'project_commission',
  'production_crew_call',
  'creator_collaboration'
);

CREATE TYPE public.compensation_kind AS ENUM ('paid', 'unpaid_collaboration');
CREATE TYPE public.location_model AS ENUM ('on_site', 'hybrid', 'remote');
CREATE TYPE public.opportunity_status AS ENUM ('draft', 'open', 'closed', 'archived');
CREATE TYPE public.application_status AS ENUM ('submitted', 'shortlisted', 'declined', 'withdrawn');

-- Network & Communication
CREATE TYPE public.connection_status AS ENUM ('pending', 'accepted', 'declined', 'blocked');
CREATE TYPE public.conversation_context_kind AS ENUM ('project', 'credit_review', 'opportunity', 'direct');
CREATE TYPE public.conversation_member_role AS ENUM ('participant', 'moderator');
CREATE TYPE public.notification_category AS ENUM (
  'credit_invitation',
  'credit_amendment_request',
  'credit_dispute',
  'project_published',
  'opportunity_response',
  'message_received',
  'verification_update',
  'system_notice'
);

-- Trust & Verification
CREATE TYPE public.verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected', 'revoked');
CREATE TYPE public.verification_subject_kind AS ENUM ('profile', 'organisation', 'credit');
CREATE TYPE public.report_status AS ENUM ('open', 'investigating', 'resolved', 'dismissed');

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
