-- CWID Migration 0009: WIP Slates (Focused Shareable Curated Work Showcases)
-- Allows contributors to assemble focused project/credit slates (e.g. Feature Films Only,
-- Commercial Editorial) with an optional personal pitch note and unlisted/public sharing.

CREATE TABLE public.profile_slates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug extensions.citext NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  focus_label text NOT NULL DEFAULT '' CHECK (char_length(focus_label) <= 120),
  pitch_note text NOT NULL DEFAULT '' CHECK (char_length(pitch_note) <= 1200),
  share_mode text NOT NULL DEFAULT 'unlisted' CHECK (share_mode IN ('unlisted', 'public')),
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_slates_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$'),
  UNIQUE (owner_id, slug)
);

CREATE INDEX idx_profile_slates_owner_mode
  ON public.profile_slates(owner_id, share_mode, is_active, display_order);

CREATE TRIGGER trg_profile_slates_updated_at
  BEFORE UPDATE ON public.profile_slates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.profile_slate_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slate_id uuid NOT NULL REFERENCES public.profile_slates(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  credit_id uuid NOT NULL REFERENCES public.project_credits(id) ON DELETE CASCADE,
  custom_note text NOT NULL DEFAULT '' CHECK (char_length(custom_note) <= 1000),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (slate_id, credit_id)
);

CREATE INDEX idx_profile_slate_items_slate_id
  ON public.profile_slate_items(slate_id, display_order);
CREATE INDEX idx_profile_slate_items_owner_id
  ON public.profile_slate_items(owner_id);

-- Enforce strict contributor & slate ownership integrity on every Slate item
CREATE OR REPLACE FUNCTION public.enforce_slate_item_ownership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slate_owner uuid;
  v_credit_contributor uuid;
  v_credit_project uuid;
  v_credit_status public.credit_status;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.slate_id IS DISTINCT FROM OLD.slate_id
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
       OR NEW.credit_id IS DISTINCT FROM OLD.credit_id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id THEN
      RAISE EXCEPTION 'Slate item ownership and credit linkage cannot be reassigned.';
    END IF;
    RETURN NEW;
  END IF;

  SELECT s.owner_id INTO v_slate_owner
  FROM public.profile_slates s
  WHERE s.id = NEW.slate_id;

  IF v_slate_owner IS NULL OR v_slate_owner IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'Slate items may only be added to slates owned by the same profile.';
  END IF;

  SELECT pc.contributor_id, pc.project_id, pc.status
    INTO v_credit_contributor, v_credit_project, v_credit_status
  FROM public.project_credits pc
  WHERE pc.id = NEW.credit_id;

  IF v_credit_contributor IS NULL OR v_credit_contributor IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'You may only include your own WIP credits in a Slate.';
  END IF;

  IF v_credit_project IS DISTINCT FROM NEW.project_id THEN
    RAISE EXCEPTION 'Slate item project_id must match the referenced credit project.';
  END IF;

  IF v_credit_status = 'withdrawn' THEN
    RAISE EXCEPTION 'Withdrawn credits cannot be featured in a Slate.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_slate_items_ownership ON public.profile_slate_items;
CREATE TRIGGER trg_profile_slate_items_ownership
  BEFORE INSERT OR UPDATE ON public.profile_slate_items
  FOR EACH ROW EXECUTE FUNCTION public.enforce_slate_item_ownership();

ALTER TABLE public.profile_slates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_slate_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY profile_slates_select ON public.profile_slates
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (
      is_active = true
      AND public.can_view_profile(owner_id, auth.uid())
    )
  );

CREATE POLICY profile_slates_manage_own ON public.profile_slates
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY profile_slate_items_select ON public.profile_slate_items
  FOR SELECT TO anon, authenticated
  USING (
    owner_id = auth.uid()
    OR (
      EXISTS (
        SELECT 1 FROM public.profile_slates s
        WHERE s.id = slate_id AND s.is_active = true
      )
      AND public.can_view_profile(owner_id, auth.uid())
      AND public.can_view_credit(credit_id, auth.uid())
    )
  );

CREATE POLICY profile_slate_items_manage_own ON public.profile_slate_items
  FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

GRANT SELECT ON public.profile_slates, public.profile_slate_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profile_slates, public.profile_slate_items TO authenticated;
GRANT ALL ON public.profile_slates, public.profile_slate_items TO service_role;
