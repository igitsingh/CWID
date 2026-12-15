# CWID — Backend Architecture, PostgreSQL Schema & RLS Specification

**Milestone:** 3 (Backend Architecture & Database Implementation)  
**Architecture Style:** Modular Monolith on Next.js App Router + Supabase (PostgreSQL, Auth, Storage, RLS)  
**Status:** Phase 1 Specification & Implementation Blueprint

---

## 1. Repository & Dependency Assessment (Phase 1.1)

- **Existing Stack:** Next.js `16.5.1` (App Router, Turbopack, `cacheComponents: true`), React `19.3.1`, TypeScript `5` (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS `4.3.3`.
- **Supabase Packages Already Installed:** `@supabase/supabase-js` (`^2.120.0`), `@supabase/ssr` (`^0.12.7`).
- **Existing Env & Integration Stubs:**
  - `.env.example` declares `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - `src/lib/env.ts` and `src/lib/supabase/config.ts` currently act as safe unconfigured placeholders.
- **Local Tooling Check:** `psql` (PostgreSQL `14.20` via Homebrew with `initdb`/`pg_ctl`) is installed locally for isolated SQL/RLS verification; `supabase` CLI is not installed globally and no hosted project credentials are configured yet.
- **Preservation Guarantee:** All Milestone 2.1 UI components, routes, and visual styling remain intact. Milestone 3 adds database migrations, security policies, server/browser Supabase clients, generated DB types, automated DB permission tests, and one read-only integration slice.

---

## 2. Entity Relationship Diagram (Phase 1.2)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 identity"
    PROFILES ||--o{ PROFILE_ROLES : has
    PROFESSIONAL_ROLES ||--o{ PROFILE_ROLES : classifies
    PROFILES ||--o{ PROFILE_SKILLS : has
    SKILLS ||--o{ PROFILE_SKILLS : classifies
    PROFILES ||--o{ PROFILE_EXPERIENCE : records
    PROFILES ||--o{ PROFILE_LINKS : owns
    PROFILES ||--o{ PROFILE_LOCATIONS : lists

    ORGANISATIONS ||--o{ ORGANISATION_MEMBERS : employs_or_authorizes
    PROFILES ||--o{ ORGANISATION_MEMBERS : represents
    ORGANISATION_CATEGORIES ||--o{ ORGANISATIONS : categorizes
    ORGANISATIONS ||--o{ ORGANISATION_LOCATIONS : operates_in
    ORGANISATIONS ||--o{ ORGANISATION_VERIFICATIONS : tracks

    PROJECTS ||--o{ PROJECT_ORGANISATIONS : involves
    ORGANISATIONS ||--o{ PROJECT_ORGANISATIONS : participates_in
    PROJECT_CATEGORIES ||--o{ PROJECTS : categorizes
    PROJECTS ||--o{ PROJECT_ASSETS : contains
    PROJECTS ||--o{ PROJECT_LINKS : references

    PROJECTS ||--o{ PROJECT_CREDITS : attributes
    PROFILES ||--o{ PROJECT_CREDITS : owns_credit
    PROJECT_CREDITS ||--o{ CREDIT_CONFIRMATIONS : verified_by
    PROJECT_CREDITS ||--o{ CREDIT_DISPUTES : challenged_via
    PROJECT_CREDITS ||--o| CREDIT_COMPENSATION : optional_private_rate
    PROJECT_CREDITS ||--o{ CREDIT_HISTORY : audits

    PROJECTS ||--o{ PROJECT_INVITATIONS : invites_to
    PROJECT_INVITATIONS ||--o{ INVITATION_EVENTS : logs
    PROJECT_CREDITS ||--o| PROJECT_INVITATIONS : fulfills

    PROFILES ||--o{ PORTFOLIO_SECTIONS : organizes
    PROFILES ||--o{ PORTFOLIO_ENTRIES : curates
    PORTFOLIO_SECTIONS ||--o{ PORTFOLIO_ENTRIES : groups
    PROJECTS ||--o{ PORTFOLIO_ENTRIES : showcases
    PROJECT_CREDITS ||--o{ PORTFOLIO_ENTRIES : anchored_to

    OPPORTUNITIES ||--o{ OPPORTUNITY_ROLES : seeks
    OPPORTUNITIES ||--o{ OPPORTUNITY_SKILLS : requires
    OPPORTUNITIES ||--o{ OPPORTUNITY_APPLICATIONS : receives
    OPPORTUNITIES ||--o{ OPPORTUNITY_SAVES : bookmarked_by

    CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : authorizes
    CONVERSATIONS ||--o{ MESSAGES : contains
    PROFILES ||--o{ NOTIFICATIONS : receives

    VERIFICATION_CASES ||--o{ VERIFICATION_EVIDENCE : backed_by
    REPORTS ||--o{ ADMIN_ACTIONS : adjudicated_by
```

---

## 3. Core Database Modules & Table Summary (44 Tables)

All primary keys are `uuid DEFAULT gen_random_uuid()`. All temporal columns use `timestamptz NOT NULL DEFAULT now()`. Generic JSON columns are avoided in favour of explicit relational tables and typed columns.

| Module | Tables | Key Design Highlights |
|---|---|---|
| **A. Identity** | `profiles`, `professional_roles`, `profile_roles`, `skills`, `profile_skills`, `profile_experience`, `profile_links`, `profile_locations` | `profiles.id` references `auth.users(id)`. Supports multi-role practitioners and `public` / `network_only` / `private` profile visibility. |
| **B. Organisations** | `organisation_categories`, `organisations`, `organisation_members`, `organisation_locations`, `organisation_verifications` | Multi-representative RBAC (`owner`, `admin`, `recruiter`, `project_manager`, `viewer`) enforced via helper functions in RLS. |
| **C. Projects** | `project_categories`, `projects`, `project_organisations`, `project_assets`, `project_links` | Single canonical record per project; `normalized_title_key` + release-year index enables duplicate detection; supports `public` / `unlisted` / `confidential` visibility. |
| **D. Credits** | `project_credits`, `credit_confirmations`, `credit_disputes`, `credit_compensation`, `credit_history` | Trigger prevents creators from silently editing `accepted`/`confirmed` credits belonging to other contributors. Compensation isolated in `credit_compensation` (private by default) and strictly decoupled from participation confirmation. |
| **E. Invitations** | `project_invitations`, `invitation_events` | Stores only SHA-256 `token_hash` (never raw token). Partial unique index blocks duplicate pending invites for the same project + normalized email + role. |
| **F. Portfolio** | `portfolio_sections`, `portfolio_entries` | Trigger guarantees each `portfolio_entry` references an existing credit owned by `owner_id` for the matching `project_id`. |
| **G. Marketplace** | `opportunities`, `opportunity_roles`, `opportunity_skills`, `opportunity_applications`, `opportunity_saves` | `CHECK` constraint enforces paid vs. unpaid collaboration separation and single explicit issuer (org or person). |
| **H. Network** | `connections`, `follows`, `recommendations` | Supports bilateral connections, asymmetric follows, and project-anchored recommendations without popularity ranking defaults. |
| **I. Communication** | `conversations`, `conversation_members`, `messages`, `notifications` | Strict membership-gated RLS on conversations & messages; user-private notifications. |
| **J. Trust & Governance** | `verification_cases`, `verification_evidence`, `reports`, `audit_logs`, `admin_actions` | Append-only audit trail for sensitive mutations; evidence isolated from public reads. |

---

## 4. Access-Control Matrix (RLS Summary)

| Resource | Public (`anon`) | Authenticated Non-Owner | Owner / Authorized Representative | Service Role / Server |
|---|---|---|---|---|
| `profiles` | Read `visibility = 'public'` (no private email) | Read `public` + `network_only` if connected | Read/Update own `profiles` row | Full admin |
| `organisations` | Read `visibility = 'public'` | Read `public` or member orgs | `owner`/`admin` update; authorized members manage | Full admin |
| `organisation_members` | Read active members of public orgs | Read active members of public/own orgs | `owner`/`admin` manage roster | Full admin |
| `projects` | Read `visibility = 'public'` & `deleted_at IS NULL` | Read `public` + `confidential` if creator/contributor/org rep | Creator / authorized org rep update | Full admin |
| `project_credits` | Read `visibility = 'public'` on public non-deleted projects & not `is_confidential` | Read `public` + `network_only` (if connected) + own credits | Contributor edits own credit; creator proposes only; **cannot** edit others' accepted/confirmed credits | Full admin |
| `credit_confirmations` | Read confirmations on visible credits | Read on visible credits | Contributor accepts/disputes own; creator/authorized org rep confirms own scope | Full admin |
| `credit_compensation` | **DENY ALL** | **DENY** unless explicit `visibility = 'public'` (no `private_note`) or `network_only` & connected | Contributor full CRUD on own compensation | Full admin |
| `credit_history` | **DENY ALL** | Read only if contributor or project creator | Read own credit history; append-only via DB triggers | Full admin |
| `project_invitations` | **DENY ALL** | **DENY** | Inviter (`invited_by`) & matched invitee (`invitee_profile_id` / verified email via RPC) | Token verification via `SECURITY DEFINER` |
| `portfolio_entries` | Read `is_visible = true` for visible profile & visible credit | Same + own hidden entries | Owner full CRUD (enforced against own credit) | Full admin |
| `opportunities` | Read `status = 'open'` | Read `open` + own drafts | Issuer person or org `owner`/`admin`/`recruiter`/`project_manager` | Full admin |
| `opportunity_applications` | **DENY ALL** | **DENY** | Applicant (own) & issuer org `owner`/`admin`/`recruiter` (read/triage) | Full admin |
| `conversations` / `messages` | **DENY ALL** | **DENY** | Active `conversation_members` only | Full admin |
| `notifications` | **DENY ALL** | **DENY** | `recipient_id = auth.uid()` only | Server triggers / RPC |
| `verification_cases` / `evidence` / `reports` / `audit_logs` | **DENY ALL** | **DENY** | Requester/reporter reads own submissions (never others' reports or admin logs) | Admin / `service_role` |

---

## 5. Business Rules Enforcement Strategy

1. **Multi-contributor projects:** `project_credits` allows N rows per `project_id` with unique active `(project_id, contributor_id, lower(role_title))`.
2. **Contributor credit ownership & lock:** `BEFORE UPDATE` trigger `enforce_project_credit_governance()` blocks any non-contributor (including the project creator) from modifying `role_title`, `department`, `contribution_note`, `visibility`, or `status` once a credit reaches `accepted` or `confirmed`.
3. **Organisation confirmation scope:** `credit_confirmations` with `confirmation_type = 'organisation_confirmation'` requires `is_org_representative(organisation_id, auth.uid(), ARRAY['owner','admin','project_manager'])` AND verifies that `organisation_id` is linked to the project in `project_organisations`.
4. **Compensation privacy & independence:** `credit_compensation.visibility` defaults to `'private'`. `credit_confirmations` never modifies `credit_compensation.is_independently_verified`.
5. **Disputed credits:** `public_project_credits` view and query helpers expose `is_displayable_as_confirmed = (status = 'confirmed' AND NOT EXISTS open dispute)`. Disputed credits can never appear as confirmed.
6. **Withdrawn credit auditability:** `AFTER UPDATE` trigger writes immutable rows to `credit_history` on every status/content transition; `DELETE` on `project_credits` is disallowed for non-service roles (users withdraw instead of deleting).
7. **Duplicate project detection:** `normalized_title_key` generated from `regexp_replace(lower(title), '[^a-z0-9]+', '', 'g')` + `release_year` index + helper RPC `find_potential_duplicate_projects(title, release_year)`.
8. **Secure invitations:** Tokens are never stored in plaintext; `token_hash` stores `encode(digest(raw_token, 'sha256'), 'hex')`. `pgcrypto` is enabled in `extensions`.

---

## 6. Storage Bucket Architecture (Phase 7 Spec)

| Bucket ID | Public? | Purpose | Path Convention | RLS Policy |
|---|---|---|---|---|
| `profile-avatars` | Public read | Profile portraits | `{profile_id}/{filename}` | Anyone reads; only `{profile_id} = auth.uid()::text` writes/deletes |
| `organisation-logos` | Public read | Org marks & emblems | `{org_id}/{filename}` | Anyone reads; only org `owner`/`admin` writes/deletes |
| `project-artwork` | Public read (for public projects) or Signed | Project covers & stills | `{project_id}/{filename}` | Project creator / org rep writes; consider private bucket + signed URLs for confidential projects |
| `project-documents` | **Private** (Signed URLs) | Production briefs, call sheets, confidential PDFs | `{project_id}/{filename}` | Project creator, accepted contributors, or authorized org reps only |
| `verification-evidence` | **Private** (Signed URLs) | IDs, contracts, paystubs, verification proof | `{case_id}/{uploader_id}/{filename}` | Case requester read/write own folder; admins/service role only |

---

## 7. Migration Plan (Phase 3–4)

1. `202612150001_extensions_and_enums.sql` — Extensions (`pgcrypto`, `citext`), PostgreSQL enums, and shared `set_updated_at()` trigger function.
2. `202612150002_identity_and_organisations.sql` — Module A (Identity) and Module B (Organisations) tables + indexes.
3. `202612150003_projects_credits_invitations_portfolio.sql` — Modules C, D, E, F tables, governance triggers (`enforce_project_credit_governance`, `record_credit_history`, `enforce_portfolio_entry_ownership`), and duplicate detection helpers.
4. `202612150004_marketplace_network_comms_governance.sql` — Modules G, H, I, J tables, constraints, and indexes.
5. `202612150005_rls_and_security_functions.sql` — `SECURITY DEFINER` membership/visibility helpers, full RLS policies across all 44 tables, safe public views, and storage bucket/object policies.
6. `202612150006_invitation_and_credit_rpcs.sql` — Transactional server-side RPCs (`accept_project_invitation`, `create_project_invitation_with_hash`, `find_potential_duplicate_projects`).
7. `supabase/seed.sql` — Coherent development demonstration records aligned with Milestone 2.

---

## 8. Clarifications & Documented Defaults

1. **Hosted Supabase Project Credentials:** Not yet provided; development config, migrations, and isolated local PostgreSQL RLS tests run without needing live production keys.
2. **Confidential Projects & Public Views:** Confidential projects (`visibility = 'confidential'`) are completely hidden from `anon` and non-participant authenticated queries at the RLS level.
3. **Phase 8 Integration Scope:** Read-only People / Projects public directory integration with graceful fallback to Milestone 2 demonstration data when Supabase env vars are unconfigured.
