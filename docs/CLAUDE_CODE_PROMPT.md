# Overnight build: Helsinki Startup Map (helsinkistartupmap.fi)

You are building the first real version of **Helsinki Startup Map**, a public website that shows Helsinki-area startups on a detailed interactive map, with their open jobs and upcoming startup events. I'm asleep while you work. **Do not stop to ask me questions.** When something is unclear, choose the simplest sensible option, write it down in `DECISIONS.md`, and keep going.

This repo already contains:

- `seed/companies.json`: 51 real startups and 3 hubs (Maria 01, A Grid, Epicenter) with addresses from the Finnish trade register and geocoded coordinates. Fields: `id, name, sector, stage, founded, web, address, lat, lon, desc`. `stage` and `desc` were written by hand and are unverified. Keep them, but flag them as unverified in the data (`verified: false`).
- `seed/events.json`: 25 upcoming events (Dec 2026 to Dec 2027) with links.
- `seed/ats-boards.json`: which public job-board API each hiring company uses (Ashby, Greenhouse, Lever) and its board slug.
- `seed/jobs-snapshot-2026-12-03.json`: a snapshot of open roles, for use as test fixtures and as offline fallback data.
- `prototype/helsinki-startup-map.html`: a single-file prototype. Use it to see the features and data shape only. Don't reuse its hand-drawn map.

## What to build

### 1. The look: same layout as London Startup Map, our own brand

Use **londonstartupmap.com** as the reference for layout and interaction. Visit it if you have web access. Match its structure closely:

- A full-screen map with company logos as markers.
- A slim top bar with: logo, a "Search the map" field, tabs **Companies / Jobs / Events**, a **Newsletter** link, a **List your company** button, a light/dark toggle and an info button.
- A row of filter chips over the map: **Hiring (count)**, **All (count)**, **Stage ▾**, **Sector ▾**, **Has events**, **Hub residents** (companies based at Maria 01 or A Grid, in place of London's "YC" chip) and **Co-working**. Add a **Sort: Nearest / A–Z / Newest** control.
- A **List view** toggle that opens a side panel of company cards over the map. On phones this becomes a bottom sheet.
- A horizontal row of **Featured** cards along the bottom edge. It is driven by data and empty by default. Never invent sponsors or ads.
- A clicked marker opens a company card: logo, name, stage and sector, one-line description, address, a "Visit site" link, an open-roles count linking to Jobs, and the company's upcoming events.

**Do not copy their code, logo, colors, icons, fonts or text.** Copy the layout and how it works. Give the site its own visual identity: clean and Apple-like, with few buttons and lots of space. Base the palette on Helsinki (Baltic sea blues, granite neutrals, an HSL tram-green accent), with Inter as the main font. Support both light and dark themes. Make it fully responsive and accessible (keyboard navigation, focus states, WCAG AA contrast). The site's UI is in English.

### 2. A detailed real map

- Use **MapLibre GL JS** with **OpenFreeMap** vector tiles. They are free and need no API key. Use the Positron style for light mode and a matching dark style for dark mode. Put the style URLs in env/config so the provider can be swapped (MapTiler, Stadia, Protomaps PMTiles).
- Show streets, building footprints (3D extrusion when zoom is 15 or more is a nice extra), parks, water, district and street labels, and the metro and tram lines.
- Logo markers come from a GeoJSON source with MapLibre **clustering**. Clusters show a count; clicking one zooms in.
- Selecting a card flies the map to the company. "Nearest" sorting uses the map centre, or the browser location if the user allows it.
- Logos: write a script (`scripts/fetch-logos.ts`) that downloads each company's favicon or logo once into `public/logos/{id}.png`. Fall back to a coloured monogram tile.
- Show the attribution that OpenStreetMap and OpenFreeMap require.

### 3. Stack

- **Next.js** (App Router) with **TypeScript** (strict) and **Tailwind CSS**. Use **pnpm**.
- **Supabase** (Postgres + Auth + Row Level Security):
  - Write SQL migrations in `supabase/migrations/` for these tables: `companies`, `jobs`, `events`, `company_events`, `submissions` (from "List your company", with status `pending/approved/rejected`), `newsletter_signups` and `featured`.
  - Turn on RLS. The public can read approved rows and insert submissions and signups. Only admins can write anything else.
  - Write `supabase/seed.sql`, generated from the `seed/` JSON files by `scripts/build-seed.ts`.
- **No secrets are available tonight.** The app must still run, build and pass tests without Supabase env vars. Put all data access behind one data layer (`lib/data/`). It reads Supabase when `NEXT_PUBLIC_SUPABASE_URL` and the keys are set, and falls back to the `seed/` JSON otherwise. In fallback mode, forms validate and show a clear "demo mode: not saved" message.
- Write `.env.example` with every variable documented.

### 4. Features, in priority order

Finish each milestone, with build and tests passing, before you start the next. Commit after each one.

1. **Map + Companies:** the map, markers and clusters, filters, search (company name, sector, street), list view, company cards, and shareable URLs (for example `/?company=supercell`, `/?sector=AI&hiring=1`).
2. **Jobs tab:** roles grouped by company, with search and a company filter, linking to the original posting.
   - `scripts/sync-jobs.ts` pulls live roles from the public Ashby, Greenhouse and Lever APIs listed in `seed/ats-boards.json`. It keeps only Helsinki, Espoo, Vantaa, Finland or Remote-Europe roles, then writes to Supabase, or to `data/jobs.json` in fallback mode.
   - Add a GitHub Action that runs it every day.
   - If the sandbox can't reach those APIs tonight, build and test the script against the snapshot fixture and say so in `PROGRESS.md`.
3. **Events tab:** events grouped by date, with type filters and "Free" tags. Link companies to events where the venue or organiser matches a company or hub. Add an "Add to calendar" button that generates an .ics file.
4. **List your company:** a form with name, website, address, sector, stage, short description, logo upload, contact email and a consent checkbox. It writes to `submissions`. Geocode the address on approval, not on submit.
5. **Admin:** `/admin` uses Supabase Auth with an `admins` allowlist. It can approve or reject submissions, edit companies, mark companies verified and manage featured cards.
6. **Newsletter:** an email signup that stores to `newsletter_signups` with double-opt-in fields ready. Don't build actual email sending.
7. **Polish:**
   - SEO metadata and an Open Graph image.
   - `sitemap.xml`.
   - A `/about` page that credits the data sources (PRH open data, OpenStreetMap, OpenFreeMap, company job boards, foundercal) and states the map was inspired by londonstartupmap.com.
   - A `/privacy` page written for GDPR basics: what we store from submissions and signups, and how to ask for deletion.
   - A Lighthouse pass on mobile performance.

### 5. Quality bar

- **Tests:**
  - Vitest for the data layer, filters, the job-sync parser (using the snapshot fixture) and the ICS generator.
  - Playwright smoke tests at desktop and phone width: map loads, a filter works, a company card opens, and all three tabs render.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` must all pass before every commit on the branch.
- No analytics or tracking cookies. If you think analytics are needed, leave a note in `DECISIONS.md` instead of adding them.
- Never invent companies, jobs, events, funding figures or testimonials. Only use the seed data and live API data.

### 6. How to work overnight

- Work on a branch called `overnight-build` and commit small, meaningful steps.
- Keep `PROGRESS.md` up to date: what is done, what is half-done, and what is blocked and why.
- Keep `DECISIONS.md` up to date with every choice you made on my behalf.
- If something blocks you (network, a dependency, an API), stub it behind an interface, note it, and move on to the next milestone. Don't spend hours on one problem.
- Finish with a `README.md` that explains:
  - how to run the app locally;
  - how to connect a Supabase project (create the project, run the migrations and seed, set the env vars);
  - how to deploy to Vercel;
  - how to run the job sync;
  - how to point the domain helsinkistartupmap.fi at the deployment.
- End with a short summary at the top of `PROGRESS.md`: what works, what to check first in the morning, and the next three things to build.
