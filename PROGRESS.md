# Progress

## Milestones
- [x] 1. Map + Companies
- [x] 2. Jobs tab (live API sync written; tested against fixtures only, APIs blocked here)
- [x] 3. Events tab
- [x] 4. List your company (form + Supabase schema/RLS; geocoding happens on approval in admin)
- [x] 5. Admin (built; not run against a live Supabase: no project or network here)
- [x] 6. Newsletter (stores signups with confirm_token; no sending built)
- [x] 7. Polish (SEO metadata, OG image, sitemap, robots, /about, /privacy, 404, footer, Lighthouse pass)

## Blocked tonight (sandbox network)
The sandbox only reaches the npm registry. These were unreachable, so they are built against fallbacks:
- **Map tiles** (tiles.openfreemap.org): the map shows a blank base with all markers. Metro/tram/3D layers are unit-tested on a style fixture but **not visually checked**. Check them first in the morning.
- **Job board APIs** (Ashby, Greenhouse, Lever): `scripts/sync-jobs.ts` is tested against the snapshot fixture; `data/jobs.json` was built from `seed/jobs-snapshot-2026-12-03.json`.
- **Company websites** (logos): every company shows a monogram tile until `pnpm fetch:logos` is run somewhere with internet.
- **londonstartupmap.com**: couldn't be visited; the layout follows the written brief.
