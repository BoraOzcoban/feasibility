// Applies every Supabase migration to an in-memory Postgres (PGlite) and runs
// the SQL tests in tests/db. No Docker needed: npm run test:db
//
// The stub below stands in for the parts of Supabase the migrations rely on
// (roles, auth.users and its helpers, the storage schema).
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "supabase/migrations");
const testsDir = path.join(root, "tests/db");

const SUPABASE_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb,
  raw_app_meta_data jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$
  select nullif(current_setting('request.jwt.claim.role', true), '') $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean default false);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select string_to_array(name, '/') $$;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

const sqlFiles = (dir, filter = () => true) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".sql") && filter(f))
        .sort()
    : [];

const plan = [
  ...sqlFiles(migrationsDir).map((f) => path.join(migrationsDir, f)),
  ...sqlFiles(testsDir, (f) => f.endsWith(".test.sql")).map((f) => path.join(testsDir, f)),
];

const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(SUPABASE_STUB);

for (const file of plan) {
  const label = path.relative(root, file);
  try {
    await db.exec(fs.readFileSync(file, "utf8"));
    console.log(`ok    ${label}`);
  } catch (error) {
    console.error(`FAIL  ${label}\n      ${String(error.message).split("\n")[0]}`);
    process.exit(1);
  }
}

console.log(`\n${plan.length} files applied.`);
process.exit(0);
