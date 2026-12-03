# Progress

## Morning summary

**What works.** All seven milestones are built, tested and pushed to `overnight-build`. You can run it with `pnpm install && pnpm dev`, no configuration needed.
- Full-screen MapLibre map with logo markers, clusters, the filter chips from the brief (Hiring, All, Stage, Sector, Has events, Hub residents, Co-working), Sort (Nearest/A–Z/Newest), search, list view, company cards, Featured row (empty by default), light/dark theme, and shareable URLs (`/?company=supercell`, `/?sector=AI&hiring=1`). Phones get bottom sheets you can swipe down to close.
- `/jobs` (176 roles at 10 companies, from the 3 Dec snapshot), `/events` (25 events, type filters, Free tags, .ics and Google Calendar), `/company/{id}` profile pages, `/submit`, `/newsletter`, `/admin`, `/about`, `/privacy`, sitemap, robots, OG image, 404.
- Supabase schema + RLS + storage migrations, generated `seed.sql`, and a daily GitHub Action for jobs.
- **160 unit tests**, including RLS tests that run the real migrations in PGlite and WCAG contrast checks of every text colour.
- **88 Playwright tests** on desktop and phone, including axe WCAG 2.1 AA scans of every page in both themes.
- `pnpm lint`, `typecheck`, `test` and `build` all pass.
- Per-company share images, Event and Organization structured data, and a tested GDPR retention function.

**Check first.** None of these could be checked here, because the sandbox only reached npm:
1. **The real map.** Run `pnpm dev` and look at the tiles, the metro (orange) and tram (green) lines, and the 3D buildings at zoom 15+ in both themes. Here the map showed only a blank base with markers. If OpenFreeMap's `dark` style looks rough, swap `NEXT_PUBLIC_MAP_STYLE_DARK` (see README).
2. **Live jobs.** Run `pnpm sync:jobs --dry-run` to check the Ashby/Greenhouse/Lever parsers against the real APIs (they were tested only on fixtures built from the snapshot), then `pnpm sync:jobs`.
3. **Logos.** Run `pnpm fetch:logos` and commit `public/logos/` + `data/logos.json`. Until then every company shows a monogram tile.
4. Also worth a click: the HSL directions link on a company card (URL format unverified), and the admin flow once Supabase is connected (built against the docs, never run against a live project).

**Next three things to build.**
1. **Connect Supabase + deploy to Vercel** (README has the steps), then add the `SUPABASE_SERVICE_ROLE_KEY` secret so the daily job sync writes to the database.
2. **More data.** Add job boards for more of the 51 companies to `seed/ats-boards.json`, and verify stage/description for the seed companies in `/admin` (all are marked unverified).
3. **Newsletter sending + event import.** Send the double-opt-in confirmation email (e.g. a Supabase Edge Function with Resend/Postmark) and automate the events list (foundercal feed or organiser calendars) instead of the static seed.

The `overnight-build` branch is the only branch (the repo was empty). Create `main` from it, or open a PR, when you're happy.

## Milestones
- [x] 1. Map + Companies
- [x] 2. Jobs tab: live API sync written; tested against fixtures only (APIs blocked here)
- [x] 3. Events tab
- [x] 4. List your company: form + Supabase schema/RLS; geocoding happens on approval in admin
- [x] 5. Admin: built, but not run against a live Supabase (no project or network here)
- [x] 6. Newsletter: stores signups with `confirm_token`; no sending built
- [x] 7. Polish: SEO metadata, OG image, sitemap, robots, /about, /privacy, 404, footer, Lighthouse pass

### Extras after the milestones
- Company profile pages `/company/{id}` with roles, events, nearby companies, HSL directions and JSON-LD; the sitemap lists them.
- Marker name labels on hover/focus, selected company never hidden in a cluster, co-located markers fanned out, swipe-to-close sheets.
- Static HTML contains the full lists (SSR fallbacks), for SEO and no layout shift.
- An independent code review found no critical security holes; its 9 findings (fly-to race, ICS escaping, approve-flow logo overwrite, job-sync robustness, pagination, hidden-company leaks) are fixed or documented in DECISIONS.md.

## Lighthouse (mobile, in the sandbox)
| Page | Perf | A11y | Best practices | SEO |
| --- | --- | --- | --- | --- |
| /jobs | 97 | 100 | 100 | 100 |
| /events | 95 | 100 | 100 | 100 |
| /about | 96 | 100 | 100 | 100 |
| / (map) | ~66 | 100 | 96 | 100 |

The map page is held back by MapLibre's JavaScript and, in the sandbox only, by the "tiles could not be loaded" notice becoming the largest paint. Re-run on the deployed site.

## Blocked tonight (sandbox network)
The sandbox only reached the npm registry. These were unreachable, so they were built against fallbacks:
- **Map tiles** (tiles.openfreemap.org): the map shows a blank base with all markers. Metro/tram/3D layers are unit-tested on a style fixture but **not visually checked**.
- **Job board APIs** (Ashby, Greenhouse, Lever): `scripts/sync-jobs.ts` is tested against raw-format fixtures and the snapshot; `data/jobs.json` was built from `seed/jobs-snapshot-2026-12-03.json`.
- **Company websites** (logos): every company shows a monogram tile until `pnpm fetch:logos` is run somewhere with internet.
- **londonstartupmap.com**: couldn't be visited; the layout follows the written brief.
- **Supabase**: no project or keys; the schema and RLS are tested in PGlite with a stand-in for Supabase's `auth` and `storage` schemas.

## Half-done / known gaps
- Newsletter confirmation emails are not sent (fields are ready: `confirm_token`, `confirm_sent_at`, `confirmed_at`).
- Retention cleanup exists (`purge_expired_personal_data()`, tested) but must be scheduled with pg_cron once Supabase is set up (README step 6).
- Events are static seed data; only jobs sync automatically.
- The privacy notice names "Helsinki Startup Map" as controller: replace with the legal entity, and create the contact mailbox (`NEXT_PUBLIC_CONTACT_EMAIL`).
