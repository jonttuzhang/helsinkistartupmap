# Progress

## Summary

**What works.** All seven milestones are built, tested and pushed to `overnight-build`. You can run it with `pnpm install && pnpm dev`, no configuration needed.
- **Map page:**
  - **Map:** a detailed OpenFreeMap "liberty" base repainted in our Helsinki palette (light and dark), with metro and tram lines, 3D buildings and points of interest.
  - **Logos:** real logos for 41 companies, shown individually from city zoom.
  - **Layout:** a desktop layout modelled on London Startup Map: floating top bar, pill filter chips, "Sort: Nearest", a bottom row of company cards with "54 companies · nearest first", List view and "1–4 of 54".
  - **Interaction:** company cards and shareable URLs. Phones get a card row and bottom sheets you can swipe down to close.
- **Other pages:**
  - `/jobs`: **179 live roles** from all 10 job boards, with role and company filters.
  - `/events`: 25 events, with .ics export and Google Calendar.
  - `/company/{id}` profile pages, plus `/submit`, `/newsletter`, `/admin`, `/about`, `/privacy`, the sitemap, OG images and a 404 page.
- **Back end:** Supabase schema + RLS + storage + retention migrations, a generated `seed.sql`, and a daily GitHub Action for jobs.
- **Tests:**
  - **190 unit tests**, including RLS tests on the real migrations (PGlite) and WCAG contrast checks.
  - **91 Playwright tests** on desktop and phone, including axe WCAG 2.1 AA scans.
  - `pnpm lint`, `typecheck`, `test` and `build` all pass.

**Verified with real network access** (granted part-way through via a `helsinkistartupmap` cloud environment): the map tiles and styles in both themes, the live Ashby/Greenhouse/Lever APIs, logo fetching, and the London reference site.

**Still to check yourself:**
1. The HSL directions link on a company card (URL format unverified).
2. The admin flow once Supabase is connected (built against the docs, never run against a live project).
3. Lighthouse on the deployed site.

**Next three things to build.**
1. **Connect Supabase + deploy to Vercel** (README has the steps), then add the `SUPABASE_SERVICE_ROLE_KEY` secret so the daily job sync writes to the database.
2. **More data.** Add job boards for more of the 51 companies to `seed/ats-boards.json`, find logos for the 10 that still show monograms (`data/logo-rejects.json` lists rejected ones), and verify stage/description in `/admin` (all seed companies are unverified).
3. **Newsletter sending + event import.** Send the double-opt-in email (e.g. a Supabase Edge Function with Resend/Postmark) and automate the events list instead of the static seed.

The `overnight-build` branch is the only branch (the repo was empty). Create `main` from it, or open a PR, when you're happy.

## Milestones
- [x] 1. Map + Companies
- [x] 2. Jobs tab: live sync verified against all 10 boards (179 roles)
- [x] 3. Events tab
- [x] 4. List your company: form + Supabase schema/RLS; geocoding happens on approval in admin
- [x] 5. Admin: built, but not run against a live Supabase (no project or network here)
- [x] 6. Newsletter: stores signups with `confirm_token`; no sending built
- [x] 7. Polish: SEO metadata, OG image, sitemap, robots, /about, /privacy, 404, footer, Lighthouse pass

### Extras after the milestones
- Desktop redesign after the London reference (floating bar, card row, Nearest by default), a detailed repainted base map, real logos and live jobs.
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

## Network
Overnight the sandbox only reached npm, so the map tiles, job APIs, logos and the London site were built against fallbacks. The next morning a cloud environment (`helsinkistartupmap`) was added with tiles.openfreemap.org, the three job-board APIs, icon.horse, icons.duckduckgo.com and londonstartupmap.com, and all of those were then checked for real. Supabase is still not connected: the schema and RLS are tested in PGlite with a stand-in for Supabase's `auth` and `storage` schemas.

## Half-done / known gaps
- Newsletter confirmation emails are not sent (fields are ready: `confirm_token`, `confirm_sent_at`, `confirmed_at`).
- Retention cleanup exists (`purge_expired_personal_data()`, tested) but must be scheduled with pg_cron once Supabase is set up (README step 6).
- Events are static seed data; only jobs sync automatically.
- The privacy notice names "Helsinki Startup Map" as controller: replace with the legal entity, and create the contact mailbox (`NEXT_PUBLIC_CONTACT_EMAIL`).
