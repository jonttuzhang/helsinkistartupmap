/**
 * Runs the real migrations + seed.sql in PGlite (Postgres compiled to WASM) with a small
 * stand-in for Supabase's auth/storage schemas, then checks the RLS rules as anon,
 * a signed-in user and an admin.
 */
import { describe, expect, it, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { buildSeedSql } from "../scripts/build-seed";

const ROOT = join(__dirname, "..");
const ADMIN = "00000000-0000-0000-0000-00000000000a";
const USER = "00000000-0000-0000-0000-00000000000b";

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  insert into auth.users values ('${ADMIN}', 'admin@example.org'), ('${USER}', 'user@example.org');
`;

let db: PGlite;

async function as(role: "anon" | "authenticated", sub: string | null, sql: string) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false); set role ${role};`);
  try {
    return await db.query<Record<string, unknown>>(sql);
  } finally {
    await db.exec("reset role;");
  }
}

const fails = async (p: Promise<unknown>) => {
  await expect(p).rejects.toThrow();
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const dir = join(ROOT, "supabase/migrations");
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(join(dir, f), "utf8"));
  await db.exec(buildSeedSql());
  await db.exec(`insert into public.admins (user_id, email) values ('${ADMIN}', 'admin@example.org');`);
}, 60_000);

describe("migrations + seed", () => {
  it("committed seed.sql is up to date", () => {
    expect(readFileSync(join(ROOT, "supabase/seed.sql"), "utf8")).toBe(buildSeedSql());
  });

  it("loads every seed row", async () => {
    const r = await db.query<{ n: number }>("select count(*)::int as n from public.companies");
    expect(r.rows[0]!.n).toBe(54);
    const hub = await db.query<{ hub_id: string }>("select hub_id from public.companies where id = 'saidot'");
    expect(hub.rows[0]!.hub_id).toBe("maria01");
    const ev = await db.query<{ n: number }>("select count(*)::int as n from public.events");
    expect(ev.rows[0]!.n).toBe(25);
  });

  it("seed is idempotent", async () => {
    await db.exec(buildSeedSql());
    const r = await db.query<{ n: number }>("select count(*)::int as n from public.companies");
    expect(r.rows[0]!.n).toBe(54);
  });
});

describe("RLS: public", () => {
  it("anon reads approved companies, open jobs and events", async () => {
    expect((await as("anon", null, "select id from public.companies")).rows).toHaveLength(54);
    expect((await as("anon", null, "select id from public.jobs")).rows.length).toBeGreaterThan(0);
    expect((await as("anon", null, "select id from public.events")).rows).toHaveLength(25);
  });

  it("anon does not see hidden companies or closed jobs", async () => {
    await db.exec("update public.companies set status = 'hidden' where id = 'wolt'");
    await db.exec("update public.jobs set is_open = false where id in (select id from public.jobs limit 1)");
    expect((await as("anon", null, "select id from public.companies")).rows).toHaveLength(53);
    await db.exec("update public.companies set status = 'approved' where id = 'wolt'");
    await db.exec("update public.jobs set is_open = true");
  });

  it("anon can insert a pending submission but not read it back", async () => {
    await as(
      "anon",
      null,
      `insert into public.submissions (name, website, address, sector, stage, description, contact_email, consent)
       values ('Test Oy', 'https://example.org', 'Mannerheimintie 1', 'AI', 'Early stage', 'A test submission.', 'a@example.org', true)`,
    );
    // No SELECT privilege at all for anon: reading is an error, not an empty list.
    await fails(as("anon", null, "select id from public.submissions"));
    const all = await db.query("select status from public.submissions");
    expect(all.rows).toEqual([{ status: "pending" }]);
  });

  it("anon cannot set status, skip consent or write public tables", async () => {
    await fails(
      as(
        "anon",
        null,
        `insert into public.submissions (name, website, address, sector, stage, description, contact_email, consent, status)
         values ('X Oy', 'https://x.org', 'Street 1', 'AI', 'Scaleup', 'Sneaky approved row', 'x@x.org', true, 'approved')`,
      ),
    );
    await fails(
      as(
        "anon",
        null,
        `insert into public.submissions (name, website, address, sector, stage, description, contact_email, consent)
         values ('X Oy', 'https://x.org', 'Street 1', 'AI', 'Scaleup', 'No consent given here', 'x@x.org', false)`,
      ),
    );
    await fails(as("anon", null, "update public.companies set name = 'Hacked' where id = 'wolt'"));
    await fails(as("anon", null, "delete from public.events"));
  });

  it("newsletter: anon signs up once per email (case-insensitive), cannot confirm itself", async () => {
    await as("anon", null, "insert into public.newsletter_signups (email, consent, source) values ('News@Example.org', true, 'test')");
    await fails(as("anon", null, "insert into public.newsletter_signups (email, consent) values ('news@example.org', true)"));
    await fails(
      as("anon", null, "insert into public.newsletter_signups (email, consent, confirmed_at) values ('b@example.org', true, now())"),
    );
    await fails(as("anon", null, "select id from public.newsletter_signups"));
    const row = await db.query<{ confirm_token: string; confirmed_at: string | null }>(
      "select confirm_token, confirmed_at from public.newsletter_signups",
    );
    expect(row.rows[0]!.confirm_token).toBeTruthy();
    expect(row.rows[0]!.confirmed_at).toBeNull();
  });

  it("anon may upload a logo only under submission-logos/pending/", async () => {
    await as("anon", null, "insert into storage.objects (bucket_id, name) values ('submission-logos', 'pending/a.png')");
    await fails(as("anon", null, "insert into storage.objects (bucket_id, name) values ('submission-logos', 'other/a.png')"));
    await fails(as("anon", null, "insert into storage.objects (bucket_id, name) values ('logos', 'pending/a.png')"));
  });
});

describe("RLS: signed-in non-admin", () => {
  it("cannot read submissions or edit companies", async () => {
    expect((await as("authenticated", USER, "select id from public.submissions")).rows).toHaveLength(0);
    const r = await as("authenticated", USER, "update public.companies set verified = true where id = 'wolt' returning id");
    expect(r.rows).toHaveLength(0);
    expect((await as("authenticated", USER, "select public.is_admin() as a")).rows[0]!.a).toBe(false);
  });
});

describe("RLS: admin", () => {
  it("reads and reviews submissions, edits companies and featured cards", async () => {
    expect((await as("authenticated", ADMIN, "select public.is_admin() as a")).rows[0]!.a).toBe(true);
    expect((await as("authenticated", ADMIN, "select id from public.submissions")).rows).toHaveLength(1);
    const upd = await as("authenticated", ADMIN, "update public.companies set verified = true where id = 'wolt' returning id");
    expect(upd.rows).toHaveLength(1);
    await as(
      "authenticated",
      ADMIN,
      "insert into public.featured (company_id, title, url) values ('wolt', 'Wolt', 'https://wolt.com')",
    );
    expect((await as("anon", null, "select id from public.featured")).rows).toHaveLength(1);
    await as("authenticated", ADMIN, "update public.submissions set status = 'rejected', reviewed_at = now()");
    expect((await db.query("select status from public.submissions")).rows).toEqual([{ status: "rejected" }]);
    expect((await as("authenticated", ADMIN, "select id from public.newsletter_signups")).rows).toHaveLength(1);
  });
});

describe("retention", () => {
  it("deletes expired personal data and keeps the rest", async () => {
    await db.exec(`
      delete from public.submissions; delete from public.newsletter_signups;
      insert into public.submissions (name, website, address, sector, stage, description, contact_email, consent, status, created_at, reviewed_at) values
        ('Old reject', 'https://a.fi', 'Street 1', 'AI', 'Scaleup', 'Rejected long ago.', 'a@a.fi', true, 'rejected', now() - interval '14 months', now() - interval '13 months'),
        ('New reject', 'https://b.fi', 'Street 1', 'AI', 'Scaleup', 'Rejected recently.', 'b@b.fi', true, 'rejected', now() - interval '2 months', now() - interval '1 month'),
        ('Old pending', 'https://c.fi', 'Street 1', 'AI', 'Scaleup', 'Still waiting here.', 'c@c.fi', true, 'pending', now() - interval '14 months', null);
      insert into public.newsletter_signups (email, consent, created_at, confirmed_at, unsubscribed_at) values
        ('old-unconfirmed@x.fi', true, now() - interval '13 months', null, null),
        ('old-confirmed@x.fi', true, now() - interval '13 months', now() - interval '13 months', null),
        ('left@x.fi', true, now() - interval '3 months', now() - interval '3 months', now() - interval '40 days'),
        ('new@x.fi', true, now(), null, null);
    `);
    const r = await db.query<Record<string, number>>("select * from public.purge_expired_personal_data()");
    expect(r.rows[0]).toEqual({ rejected_submissions: 1, unconfirmed_signups: 1, unsubscribed_signups: 1 });
    expect((await db.query<{ name: string }>("select name from public.submissions order by name")).rows.map((x) => x.name)).toEqual([
      "New reject",
      "Old pending",
    ]);
    expect((await db.query<{ email: string }>("select email from public.newsletter_signups order by email")).rows.map((x) => x.email)).toEqual([
      "new@x.fi",
      "old-confirmed@x.fi",
    ]);
  });

  it("cannot be called through the public API roles", async () => {
    await fails(as("anon", null, "select public.purge_expired_personal_data()"));
    await fails(as("authenticated", ADMIN, "select public.purge_expired_personal_data()"));
  });
});
