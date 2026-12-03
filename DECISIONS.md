# Decisions

Choices made on the owner's behalf during the overnight build. Newest at the bottom of each section.

## Setup
- **Repo was empty.** The brief says the repo already contains `seed/` and `prototype/`; it didn't, so the kit zip was committed as the first files (brief copied to `docs/CLAUDE_CODE_PROMPT.md`). Only the `overnight-build` branch was pushed; there is no `main` yet, so GitHub shows `overnight-build` as default. Create `main` from it when happy.
- **Versions:** Next.js 16.5 (App Router, Turbopack), React 19.3, Tailwind 4.3, MapLibre GL 6.20, Supabase JS 2.120, Vitest 5, Playwright 1.63 (matches the browser preinstalled in the sandbox). **TypeScript 5.9, not 7**: `eslint-config-next` 16.5 supports TS < 6.1.
- **Inter is self-hosted** via `@fontsource-variable/inter` (no request to Google Fonts: better for GDPR and works offline).
- **No Prettier**; ESLint (`next/core-web-vitals` + `next/typescript`) is the only linter.

## Map
- **HTML markers, not symbol layers.** Logos and clusters are DOM buttons positioned by MapLibre from a clustered GeoJSON source (an invisible circle layer makes MapLibre tile it). This gives keyboard focus, screen-reader labels and crisp logos without sprites/glyphs, and it works even when the tile server is down. Fine for hundreds of companies; for thousands, switch to symbol layers.
- **We fetch the style JSON ourselves** (`lib/map/style.ts`) so we can add Helsinki layers and fall back gracefully: metro lines in HSL orange (`#FF6319`), tram/light rail in HSL green (`#00985F`) from the OpenMapTiles `transportation` layer, and 3D building extrusion from zoom 15. If the style can't load in 8 s, a blank base map is shown with a small notice; markers still work.
- **Dark style = OpenFreeMap `dark`** (a dark-matter fork). OpenFreeMap notes its dark styles are less polished than Positron; if it looks off, set `NEXT_PUBLIC_MAP_STYLE_DARK` to another provider.
- **MapLibre's web worker is served from `public/vendor/`** (copied from `node_modules` on install/dev/build) because bundlers break the worker URL MapLibre v6 computes.
- Clusters break apart at zoom ≥ 15; selecting a company flies to zoom ≥ 15 so its own logo is visible.

## Data
- **All seed companies are `verified: false`**, as required. The card says "Stage and description not yet verified by the company."
- **Hub residents** = companies whose street address (ignoring notes in parentheses and the city) equals Maria 01's or A Grid's. Today that's only Saidot (Lapinlahdenkatu 16). Epicenter is a members club, so it isn't a "resident" hub, but it does appear under **Co-working** with the other two hubs.
- **Event ↔ company links**: an event links to a company/hub when the venue or organiser equals the company name or one starts with the other at a word boundary (min. 4 letters). E.g. "Epicenter" → Epicenter Helsinki, "Viima, Espoo" → Viima. Short names like "AI" never match.
- **Event ids** are `date-slug(title)` because the seed has no ids.
- **If Supabase is configured but fails**, pages fall back to seed data (logged) instead of showing an empty map.

## Filters & URLs
- Sector and Stage are single-select (matches the example URL `/?sector=AI&hiring=1`).
- "All" clears filters (keeps the sort). Counts on Hiring/Has events/Hub/Co-working are totals; the Sector/Stage menus show counts given the other active filters.
- Default sort is A–Z. "Nearest" asks for the browser location once; if refused, it uses the map centre.
- Search matches name, sector, stage, street and description, ignoring case and Finnish diacritics. Every word must match.
- URL params: `company, q, sector, stage, hiring, events, hub, cowork, sort, list`. State is written with `history.replaceState` (no history spam, no server round-trip).

## Jobs
- **Location rule**: keep a role if any location mentions Helsinki/Espoo/Vantaa (also Swedish names), Uusimaa or Finland, or if it's remote **and** mentions Europe/EMEA/EU/Nordics. A bare "Remote" is dropped because it's usually US-only.
- Roles that disappear from a board are marked `is_open = false` in Supabase rather than deleted.
- The snapshot lists up to 8 roles per company but reports the board's total; the UI shows the total and links to the full board.

## Database & forms
- **Migrations** live in `supabase/migrations/` (schema, RLS, storage). They are tested in CI with **PGlite** (Postgres in WASM) plus a small stand-in for Supabase's `auth`/`storage` schemas (`tests/sql.test.ts`): anon can read approved rows and insert submissions/signups; it cannot read them back, set `status`, confirm a signup or touch other tables.
- **Column-level grants** on the two public insert tables: the forms can only set user-facing columns, never `status`, `confirm_token` or review fields.
- **Logos**: PNG/JPEG/WebP up to 1 MB, checked by magic bytes (not the browser's MIME type). SVG is refused because it can carry scripts. Uploads go to a private `submission-logos` bucket under `pending/`; approved logos go to the public `logos` bucket.
- **Spam**: a hidden honeypot field (`fax`). If it's filled in, the form pretends to succeed. No CAPTCHA (it would need a third-party script).
- **Newsletter duplicates** return success, so the form never reveals whether an email is already subscribed.
- `supabase/seed.sql` is generated (`pnpm build:seed`) and a test fails if the committed file is stale.

## Admin
- **`/admin` is a client-side app** using supabase-js in the browser (session in localStorage under `hsm-admin-auth`). Every write goes straight to Supabase with the admin's own token, so **RLS is the only gatekeeper**: no service key on the web server.
- **Sign-in** is an email link or 6-digit code (`signInWithOtp` with `shouldCreateUser: false`), so only users you create in the Supabase dashboard can request one, and only those in `admins` see anything.
- **Geocoding happens on approval**, via `/api/admin/geocode`, which checks the caller is an admin, then calls Nominatim (Finland only, `GEOCODER_URL` configurable). The result is flagged if it lands outside Helsinki/Espoo/Vantaa. If geocoding fails, the admin types coordinates.
- Approving copies the logo from the private bucket to the public `logos` bucket as `{company id}.{ext}`.
- Self-submitted companies start `verified: true` (the company wrote its own stage and description). The admin can untick it.
- Hiding a company sets `status = 'hidden'` instead of deleting it.

## Polish
- **Contact email** defaults to `hello@helsinkistartupmap.fi` (`NEXT_PUBLIC_CONTACT_EMAIL`). That mailbox must exist before launch: the privacy notice promises replies to deletion requests.
- **Privacy notice**: controller named as "Helsinki Startup Map"; replace with the legal person/company running the site. Retention periods (rejected submissions and unconfirmed signups deleted within 12 months) are proposals: enforce them with a scheduled SQL job or by hand.
- **No analytics.** If you want numbers later, use a cookieless, EU-hosted tool (e.g. Plausible or self-hosted Umami) and mention it in the privacy notice. Vercel's own request logs already show traffic.
- **SSR for SEO and layout**: pages read the query string on the client (`useSearchParams`), which Next renders client-only on static pages. Each page renders its unfiltered view as the Suspense fallback, so the static HTML contains every company chip, job and event, and nothing jumps on load (CLS dropped from 0.146 to 0.055 on /jobs and /events).
- **Map attribution** is our own server-rendered line (bottom right), not MapLibre's control, so it's visible before the map loads and is never collapsed. Its text comes from `NEXT_PUBLIC_MAP_ATTRIBUTION`.
- **MapLibre starts on idle** (after the first paint) to keep the page responsive while loading.
- **Sitemap** lists the content pages and every `/?company=` deep link.
- **Markers**: the company name is visually hidden text inside the button (not `aria-label`), so screen readers and voice control both get the full name.
- **Lighthouse (mobile, in the sandbox):** /jobs 97, /events 95, /about 96 performance; 100 accessibility and SEO everywhere. The map page scores ~66: MapLibre's JS (~300 KB gz) and, here only, a "tiles could not be loaded" notice becoming the LCP element. Re-run on the deployed site.

## After the milestones
- **Company profile pages** at `/company/{id}` (static, revalidated every 5 min; new companies render on first visit). They hold the description, location, HSL directions, roles, events, residents (for hubs), the 4 nearest companies, and schema.org `Organization` JSON-LD. The sitemap lists these instead of `/?company=` links. The map card links to them ("Profile").
- **HSL directions** link to the Journey Planner as `reittiopas.hsl.fi/reitti/-/{address}::{lat},{lon}` (origin left empty for the user to fill in). The URL format couldn't be checked from the sandbox: click one and confirm it opens with the destination filled in.
- **Map density:** clusters hold until zoom 17 (`clusterMaxZoom: 16`), and the **selected company is drawn outside the clustered source**, so it's always visible however close its neighbours are. Companies at the exact same spot (within 12 m) get small pixel offsets around a circle. Marker names show as a label on hover/focus.
- Clicking a marker that would end up under the card pans the map just enough to keep it visible, without changing zoom.
- **Phones:** the company card and list are bottom sheets you can swipe down to close (the close button still works).
- **Security headers** in `next.config.ts`: nosniff, strict referrer, no framing, and geolocation limited to this origin. HSTS is left to Vercel (which sends it by default). Add `preload` only once you are sure about HTTPS on every subdomain.

## Fixes from an independent code review
- **Fly-to race:** Next 16 applies `history.replaceState` inside a transition, so the selected id could lag behind a fly request; fly requests now carry their target id.
- The open company stays on the map even when the active filters would hide it. On phones, opening the list closes the card.
- ICS semicolons are now escaped (the test had the same typo as the code).
- **Approve flow:** inserts the company first (a taken id fails cleanly), re-checks the logo's bytes, uploads with `upsert: false` (it can never overwrite another company's logo), then removes the pending upload.
- **Job sync:** each company is written separately, so one bad board can't stop the rest (the run still exits non-zero so the Action shows it). Postings without an absolute http(s) URL are dropped. The sync now also records each company's `job_board_url`.
- **Supabase reads** page through results (PostgREST caps responses at 1000 rows), and jobs or event links of hidden companies are dropped.
- `companies.job_board_url` must be http(s).
- **Known, accepted:** the anon key can upload images straight to `submission-logos/pending/` without the form (1 MB cap, image MIME types only, private bucket). Approval re-sniffs the bytes before anything becomes public. If abuse shows up, move uploads to signed upload URLs created server-side (needs the service key on the server) and clean `pending/` on a schedule.
- **Retention** is a SQL function (`purge_expired_personal_data()`, migration 0004) scheduled with pg_cron. It isn't scheduled in the migration itself, because pg_cron has to be enabled in the dashboard first. API roles can't call it. Unsubscribed newsletter addresses are deleted after 30 days, as the privacy notice now says.

## Detailed map (after seeing the real tiles)
- **Base style is OpenFreeMap "liberty" for both themes**, repainted in our palette by `calmStyle()` in `lib/map/style.ts`: white streets on granite, soft green parks, Baltic-blue water, readable labels, metro/tram stops and points of interest kept; road shields, one-way arrows and minor POIs hidden. Positron was too sparse, and liberty's own yellow roads clashed with the design. Dark mode uses the same detail with a dark palette, instead of OpenFreeMap's less detailed `dark` style.
- Liberty ships its own 3D buildings, so ours are only added to styles without them; theirs are recoloured and set to 55% opacity so logos stay readable.
- The map opens on the city centre (Kamppi–Kluuvi, zoom 13.4 on desktop) instead of fitting all of Uusimaa, so logos are visible straight away.

## Desktop layout (after seeing londonstartupmap.com)
- Same structure as the reference, in our own design: the **top bar floats** as a rounded card over a full-height map (and sticks as a card on content pages); the active tab is a dark pill; "List your company" is an outlined button.
- **Bottom card row** (desktop and phones): companies in the current sort order with logo, stage · sector, description, "N open roles" or "Next event Fri 4 Dec", and Visit site. Desktop also shows "54 companies · nearest first", List view and a "1–4 of 54" pager. Real featured placements, if any, come first with a "Featured" label. Nothing is invented and there are no ads.
- **Sort defaults to Nearest**, measured from the map centre, so the cards follow the map as you pan. The browser is only asked for location when the locate button is pressed.
- Clusters only appear when zoomed out over the whole region (below zoom 13); from city zoom every logo shows, overlapping where companies are close, like the reference.
- **Logos:** 41 real ones, from the company's own site icons or icon.horse (a public favicon service). icon.horse's generated letter placeholders are rejected automatically (`x-icon-fallback`), and logos rejected by eye are listed in `data/logo-rejects.json`. Everyone else gets a coloured monogram.
- `NODE_USE_ENV_PROXY=1` is needed for the Node scripts behind an HTTPS proxy (like this sandbox); GitHub Actions doesn't need it.
