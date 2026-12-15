#!/usr/bin/env bash
set -euo pipefail

# CWID PostgreSQL Migration & RLS Security Test Runner
# Spins up an isolated ephemeral PostgreSQL 14 cluster in /tmp/cwid_pgtest,
# installs a minimal Supabase auth/storage shim + roles, applies all migrations,
# loads development seed, and executes supabase/tests/rls_security_tests.sql.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
MIGRATIONS_DIR="${PROJECT_ROOT}/supabase/migrations"
TAXONOMY_SEED_FILE="${PROJECT_ROOT}/supabase/seed_taxonomies.sql"
SEED_FILE="${PROJECT_ROOT}/supabase/seed.sql"
TEST_SQL="${SCRIPT_DIR}/rls_security_tests.sql"

PG_BIN_DIR="${PG_BIN_DIR:-/opt/homebrew/opt/postgresql@14/bin}"
if [[ ! -x "${PG_BIN_DIR}/initdb" ]]; then
  PG_BIN_DIR="$(dirname "$(command -v initdb)")"
fi

TEST_DATA_DIR="/tmp/cwid_pgtest_$$"
TEST_PORT="${CWID_PG_TEST_PORT:-55432}"
TEST_DB="cwid_test"

cleanup() {
  if [[ -d "${TEST_DATA_DIR}" ]]; then
    "${PG_BIN_DIR}/pg_ctl" -D "${TEST_DATA_DIR}" -m immediate stop >/dev/null 2>&1 || true
    rm -rf "${TEST_DATA_DIR}"
  fi
}
trap cleanup EXIT

echo "1. Initialising ephemeral PostgreSQL cluster in ${TEST_DATA_DIR}..."
"${PG_BIN_DIR}/initdb" -D "${TEST_DATA_DIR}" -U postgres --auth=trust >/dev/null
"${PG_BIN_DIR}/pg_ctl" -D "${TEST_DATA_DIR}" -l "${TEST_DATA_DIR}/postgres.log" \
  -o "-p ${TEST_PORT} -k ${TEST_DATA_DIR}" start >/dev/null

PSQL=("${PG_BIN_DIR}/psql" -h "${TEST_DATA_DIR}" -p "${TEST_PORT}" -U postgres -v ON_ERROR_STOP=1)

"${PSQL[@]}" -d postgres -c "CREATE DATABASE ${TEST_DB};" >/dev/null

echo "2. Installing test-only Supabase auth/role shim..."
"${PSQL[@]}" -d "${TEST_DB}" >/dev/null <<'SQL'
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN NOINHERIT BYPASSRLS;
  END IF;
END;
$$;

CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE,
  raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.jwt()
RETURNS jsonb
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
$$;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(auth.jwt() ->> 'sub', '')::uuid;
$$;

CREATE OR REPLACE FUNCTION auth.role()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(NULLIF(auth.jwt() ->> 'role', ''), current_user::text);
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
SQL

echo "3. Applying version-controlled CWID migrations..."
for migration in "${MIGRATIONS_DIR}"/*.sql; do
  echo "   -> Applying $(basename "${migration}")"
  "${PSQL[@]}" -d "${TEST_DB}" -f "${migration}" >/dev/null
done

# Grant table privileges mirroring Supabase default schema privileges
"${PSQL[@]}" -d "${TEST_DB}" >/dev/null <<'SQL'
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
SQL

echo "4. Loading production-safe taxonomy seed + local demonstration seed data..."
"${PSQL[@]}" -d "${TEST_DB}" -f "${TAXONOMY_SEED_FILE}" >/dev/null
"${PSQL[@]}" -d "${TEST_DB}" -f "${SEED_FILE}" >/dev/null

echo "5. Running PostgreSQL RLS & governance security test suite..."
"${PSQL[@]}" -d "${TEST_DB}" -f "${TEST_SQL}"

echo "ALL CWID DATABASE MIGRATION & RLS SECURITY TESTS PASSED."
