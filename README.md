# Helsinki Startup Map

An interactive map of Helsinki-area startups, with their open jobs and upcoming startup events.
Live at **[helsinkistartupmap.fi](https://helsinkistartupmap.fi)** once deployed.

- **Map**: MapLibre GL + OpenFreeMap vector tiles (no API key), a detailed style repainted in the Helsinki palette, logo markers (clustered only when zoomed out), metro and tram lines, 3D buildings from zoom 15.
- **Companies**: filters (Hiring, Stage, Sector, Has events, Hub residents, Co-working), search, sort, list view, company cards, shareable URLs.
- **Jobs**: pulled daily from public Ashby, Greenhouse and Lever boards.
- **Events**: grouped by date, with type filters, "Free" tags and "Add to calendar" (.ics).
- **List your company**, **newsletter** signup and an **admin** area, all on Supabase with Row Level Security.
- Runs with **no configuration** on the bundled seed data ("demo mode").

Stack: Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS 4 · Supabase · Vitest · Playwright · pnpm.

---

## Run it locally

Requirements: Node.js 20.9+ (22 recommended) and pnpm 10 (`corepack enable`).

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:3000. With no `.env.local` the app runs in demo mode: data comes from `seed/*.json` and `data/jobs.json`, and the forms validate but say "Demo mode: not saved".

Checks (all must pass before committing):

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

End-to-end smoke tests (desktop + phone width) against the production build:

```bash
pnpm build && pnpm test:e2e
```

If Playwright has no browser yet: `pnpm exec playwright install chromium`.

### Project layout

| Path | What |
| --- | --- |
| `app/` | Routes: `/` map, `/jobs`, `/events`, `/submit`, `/newsletter`, `/admin`, `/about`, `/privacy`, `/api/ics/[id]`, `/api/admin/geocode` |
| `components/` | UI (`explorer/` map page, `jobs/`, `events/`, `forms/`, `admin/`) |
| `lib/data/` | **The data layer.** `getSiteData()` reads Supabase when configured, seed JSON otherwise. `write.ts` holds the public form writes. |
| `lib/` | Pure logic with unit tests: filters, URL state, job parsers, ICS, geocoding, validation, map style |
| `scripts/` | `sync-jobs.ts`, `build-seed.ts`, `fetch-logos.ts` |
| `supabase/` | `migrations/` (schema, RLS, storage) and generated `seed.sql` |
| `seed/` | Source data: companies, events, job boards, a jobs snapshot |
| `tests/`, `e2e/` | Vitest unit tests (incl. RLS tests on PGlite) and Playwright smoke tests |

---

## Connect Supabase

1. **Create a project** at [supabase.com](https://supabase.com/dashboard). Pick an EU region (e.g. Stockholm `eu-north-1`), because the privacy notice says data is stored in the EU.
2. **Run the migrations** in order. Either:
   - with the [Supabase CLI](https://supabase.com/docs/guides/cli):
     ```bash
     supabase link --project-ref <your-project-ref>
     ```
     ```bash
     supabase db push
     ```
   - or paste each file from `supabase/migrations/` into **SQL Editor → New query** and run them in filename order.
3. **Load the seed data**: run `supabase/seed.sql` in the SQL Editor (or `psql "$DATABASE_URL" -f supabase/seed.sql`). It is idempotent, so you can run it again later. To regenerate it after editing `seed/*.json`:
   ```bash
   pnpm build:seed
   ```
4. **Set the env vars**: copy `.env.example` to `.env.local` and fill in, from **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`: the project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the publishable / anon key (safe in the browser; RLS protects the data)
   - `SUPABASE_SERVICE_ROLE_KEY`: the secret / service role key, **only** for the job sync (never in the browser, never `NEXT_PUBLIC_`)
5. **Make yourself an admin**:
   - **Authentication → Sign In / Providers**: turn off **Allow new users to sign up** (the site never needs public accounts).
   - **Authentication → Users → Add user**: create a user with your email. Only existing users get sign-in emails.
   - **Authentication → Email Templates → Magic Link**: add `{{ .Token }}` to the template if you want to type a 6-digit code instead of clicking the link.
   - **Authentication → URL Configuration**: set Site URL to `https://helsinkistartupmap.fi` and add `http://localhost:3000/admin` to Redirect URLs for local use.
   - In the SQL Editor:
     ```sql
     insert into public.admins (user_id, email)
     select id, email from auth.users where email = 'you@example.com';
     ```
   - Go to `/admin` and sign in.

6. **Schedule the data-retention cleanup** promised in the privacy notice. In **Database → Extensions**, enable `pg_cron`, then run:
   ```sql
   select cron.schedule('hsm-retention', '23 3 * * *', $$select public.purge_expired_personal_data()$$);
   ```
   It deletes rejected submissions and unconfirmed newsletter signups after 12 months, and unsubscribed addresses after 30 days.

Restart `pnpm dev`. The map now reads from Supabase, forms save, and `/admin` works.

**What the database allows** (see `supabase/migrations/20261203000002_rls.sql`, tested in `tests/sql.test.ts`):
anyone can read approved companies, open jobs, approved events and active featured cards, and can insert a pending submission or a newsletter signup (only the user-facing columns). Only admins can read submissions/signups or change anything else.

---

## Deploy to Vercel

1. Push the repo to GitHub, then **Add New → Project** in [Vercel](https://vercel.com/new) and import it. Vercel detects Next.js and pnpm; no build settings needed.
2. In **Settings → Environment Variables**, add for Production (and Preview if you like):
   `NEXT_PUBLIC_SITE_URL=https://helsinkistartupmap.fi`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `GEOCODER_CONTACT`.
   Do **not** add `SUPABASE_SERVICE_ROLE_KEY` to Vercel; the site doesn't need it.
3. Deploy. Pages are static and revalidate every 5 minutes, so Supabase edits show up within 5 minutes.
4. Choose a Vercel region close to your Supabase project (e.g. `arn1` Stockholm) in **Settings → Functions**.

Without Supabase variables the deployment runs in demo mode, which is fine for previews.

---

## Job sync

`scripts/sync-jobs.ts` reads `seed/ats-boards.json` (company id → provider + board slug), fetches each public board, keeps roles in Helsinki/Espoo/Vantaa, elsewhere in Finland, or remote within Europe, and writes:

- to **Supabase** `jobs` when `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set (roles that disappear are marked `is_open = false`), or
- to **`data/jobs.json`** otherwise.

If a board can't be fetched, that company keeps its previous roles. Behind an HTTPS proxy (some CI or cloud sandboxes), run it with `NODE_USE_ENV_PROXY=1` (Node ≥ 22.21) so Node's `fetch` uses the proxy.

```bash
pnpm sync:jobs              # live APIs
```

```bash
pnpm sync:jobs --dry-run    # fetch and summarise, write nothing
```

```bash
pnpm sync:jobs --fixture    # rebuild data/jobs.json from the newest seed/jobs-snapshot-*.json
```

**Daily, automatically:** `.github/workflows/sync-jobs.yml` runs at 04:17 UTC and can be started by hand under **Actions → Sync jobs → Run workflow**.
- With Supabase: add the repository **secret** `SUPABASE_SERVICE_ROLE_KEY` and the repository **variable** `NEXT_PUBLIC_SUPABASE_URL` (Settings → Secrets and variables → Actions).
- Without Supabase: the workflow commits `data/jobs.json` when roles changed, which redeploys the site on Vercel.

**Adding a company's job board:** add `"company-id": { "provider": "ashby" | "greenhouse" | "lever", "slug": "..." }` to `seed/ats-boards.json` (Lever EU accounts: add `"region": "eu"`). The slug is the part of the board URL after `jobs.ashbyhq.com/`, `job-boards.greenhouse.io/` or `jobs.lever.co/`.

### Logos

```bash
pnpm fetch:logos
```

downloads each company's icon once into `public/logos/{id}.png` (128×128) and lists them in `data/logos.json`. Commit both. Companies without a usable logo get a coloured monogram tile. Approved submissions use the logo uploaded with the form (Supabase Storage).

---

## Point helsinkistartupmap.fi at Vercel

1. In Vercel: **Project → Settings → Domains → Add**, enter `helsinkistartupmap.fi`, and also add `www.helsinkistartupmap.fi` (set it to redirect to the apex).
2. At your `.fi` registrar's DNS settings (Traficom lists the registrars), add the records Vercel shows. Usually:

   | Type | Name | Value |
   | --- | --- | --- |
   | A | `@` | `76.76.21.21` |
   | CNAME | `www` | `cname.vercel-dns.com` |

   Use exactly what the Vercel dashboard shows; it can differ per project. Alternatively, switch the domain's name servers to Vercel's (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`).
3. Wait for DNS to propagate (minutes to a few hours). Vercel issues the HTTPS certificate automatically.
4. Make sure `NEXT_PUBLIC_SITE_URL=https://helsinkistartupmap.fi` is set, and redeploy so canonical URLs, the sitemap and Open Graph images use the domain.
5. In Supabase **Authentication → URL Configuration**, set the Site URL to `https://helsinkistartupmap.fi` so admin sign-in links point to the live site.

---

## Map tiles

Style URLs are configurable, so you can switch providers without code changes:

| Provider | `NEXT_PUBLIC_MAP_STYLE_LIGHT` / `_DARK` |
| --- | --- |
| OpenFreeMap (default) | `https://tiles.openfreemap.org/styles/liberty` for both (repainted light/dark by `calmStyle`); `positron` / `dark` for a sparser look |
| MapTiler | `https://api.maptiler.com/maps/dataviz/style.json?key=KEY` / `.../dataviz-dark/style.json?key=KEY` |
| Stadia | `https://tiles.stadiamaps.com/styles/alidade_smooth.json` / `.../alidade_smooth_dark.json` |
| Protomaps | a style JSON pointing at your `.pmtiles` file (add the PMTiles protocol in `components/map/MapView.tsx`) |

Update `NEXT_PUBLIC_MAP_ATTRIBUTION` to match the provider's attribution requirements. The metro/tram/3D layers are added automatically to any style with an OpenMapTiles-schema source. If the style can't load, the map falls back to a plain background and still shows every company.

---

## Data and honesty rules

- Only seed data and live API data. Never invent companies, jobs, events, funding figures or testimonials.
- Seed companies are `verified: false` until someone checks their stage and description.
- Featured cards are empty unless an admin adds a real placement.
- No analytics or tracking cookies (see `DECISIONS.md`).

See `PROGRESS.md` for status and `DECISIONS.md` for the choices made along the way.
