# WIP Experiences — Hosted Rollout & Verification Runbook

> **Documentation only.** Do not execute against hosted Supabase until explicit release approval is granted.

## 1. Preflight Checks
1. Confirm Git working tree is clean on the intended release commit and `.env.local` / Vercel production environment variables point to the target hosted Supabase project.
2. Confirm no previously applied migrations (`0001`–`0009`) were modified:
   - Existing `supabase_migrations.schema_migrations` on hosted Supabase must already contain `202612150001` through `202612190009`.
3. Back up hosted database state (Supabase Dashboard PITR / snapshot) before applying new migrations.

## 2. Exact Migration Order (Forward-Only)
Apply these three migrations **in exact order**:
1. `supabase/migrations/202612220010_wip_experiences.sql`
2. `supabase/migrations/202612220011_experiences_e2_hosting.sql`
3. `supabase/migrations/202612220012_experiences_e3_reservations.sql`

## 3. Post-Migration Database & Storage Verification
Run read-only verification queries against hosted Postgres:
- **Migrations recorded:** `202612220010`, `202612220011`, `202612220012` present in `supabase_migrations.schema_migrations`.
- **Tables & RLS enabled (`rowsecurity = true`):** `public.experiences`, `public.experience_access_details`, `public.experience_bookings`.
- **Policies:**
  - `experiences`: `experiences_select_public` (`anon, authenticated`), `experiences_select_private` (`authenticated`), `experiences_insert`, `experiences_update`.
  - `experience_access_details`: `experience_access_details_select`, `experience_access_details_manage_host`.
  - `experience_bookings`: `experience_bookings_select`.
- **RPCs & Grants:**
  - `get_experience_confirmed_counts(uuid[])`: `anon, authenticated, service_role` only.
  - `reserve_experience_spot`, `cancel_experience_booking`, `host_cancel_experience_booking`, `cancel_experience`, `get_experience_participants`, `is_experience_host`: `PUBLIC` and `anon` revoked; `authenticated` and `service_role` granted.
- **Storage Bucket & Policies (`experience-covers`):**
  - Confirm `storage.buckets` has `id = 'experience-covers'`, `public = true`, `file_size_limit = 5242880`, `allowed_mime_types = {'image/jpeg','image/png','image/webp'}`.
  - Confirm `storage.objects` policies `wip_experience_covers_public_read`, `wip_experience_covers_owner_insert`, `wip_experience_covers_owner_update`, `wip_experience_covers_owner_delete` exist.

## 4. Rollback Considerations
- Each migration (`0010`, `0011`, `0012`) contains a dependency-safe manual rollback reference block at the bottom of the SQL file.
- If rolling back, execute in **reverse order** (`0012` → `0011` → `0010`), and ensure any `experience-covers` storage objects or `draft` rows with `NULL` `starts_at`/`duration_minutes`/`capacity` are handled before restoring `NOT NULL` constraints.

## 5. Post-Migration Application Smoke Tests
1. **Logged-out `/experiences`:** Returns HTTP `200`, renders the clean empty state (`No upcoming experiences match your selection yet`) with **no** `"WIP Experiences database setup pending"` banner and **no** `permission denied` errors.
2. **Missing slug (`/experiences/non-existent-slug`):** Renders clean 404 recovery UI inside the WIP shell.
3. **Authenticated host flow:** Create draft → upload cover → save → edit as org co-host → remove cover → publish → verify on `/experiences`.
4. **Authenticated participant flow:** Reserve spot → verify `spotsLeft` decrements & private access unlocks → verify `/notifications` click-through & mark-as-read → verify `/experiences/my` Upcoming → self-cancel → verify revocation & `/experiences/my` Cancelled.
5. **Report flow:** Submit a test report (or verify validation), then clean up smoke-test records.
