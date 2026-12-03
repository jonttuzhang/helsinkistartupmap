-- Row Level Security.
-- Public (anon + signed-in): read approved/public rows; insert submissions + newsletter signups.
-- Admins (rows in public.admins): everything else.

create or replace function public.is_admin() returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.companies          enable row level security;
alter table public.jobs               enable row level security;
alter table public.events             enable row level security;
alter table public.company_events     enable row level security;
alter table public.submissions        enable row level security;
alter table public.newsletter_signups enable row level security;
alter table public.featured           enable row level security;
alter table public.admins             enable row level security;

-- Belt and braces: table privileges as well as policies.
revoke all on public.companies, public.jobs, public.events, public.company_events,
  public.submissions, public.newsletter_signups, public.featured, public.admins from anon, authenticated;

grant select on public.companies, public.jobs, public.events, public.company_events, public.featured to anon, authenticated;
grant insert, update, delete on public.companies, public.jobs, public.events, public.company_events, public.featured to authenticated;
grant select, update, delete on public.submissions, public.newsletter_signups to authenticated;
grant select on public.admins to authenticated;

-- Forms may only set user-facing columns (not status, tokens or review fields).
grant insert (name, website, address, sector, stage, description, logo_path, contact_email, consent)
  on public.submissions to anon, authenticated;
grant insert (email, consent, source) on public.newsletter_signups to anon, authenticated;

-- ---------- companies ----------
create policy "companies: public reads approved" on public.companies
  for select to anon, authenticated
  using (status = 'approved' or (select public.is_admin()));
create policy "companies: admins insert" on public.companies
  for insert to authenticated with check ((select public.is_admin()));
create policy "companies: admins update" on public.companies
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "companies: admins delete" on public.companies
  for delete to authenticated using ((select public.is_admin()));

-- ---------- jobs ----------
create policy "jobs: public reads open" on public.jobs
  for select to anon, authenticated
  using (is_open or (select public.is_admin()));
create policy "jobs: admins insert" on public.jobs
  for insert to authenticated with check ((select public.is_admin()));
create policy "jobs: admins update" on public.jobs
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "jobs: admins delete" on public.jobs
  for delete to authenticated using ((select public.is_admin()));

-- ---------- events ----------
create policy "events: public reads approved" on public.events
  for select to anon, authenticated
  using (status = 'approved' or (select public.is_admin()));
create policy "events: admins insert" on public.events
  for insert to authenticated with check ((select public.is_admin()));
create policy "events: admins update" on public.events
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "events: admins delete" on public.events
  for delete to authenticated using ((select public.is_admin()));

-- ---------- company_events ----------
create policy "company_events: public reads" on public.company_events
  for select to anon, authenticated using (true);
create policy "company_events: admins insert" on public.company_events
  for insert to authenticated with check ((select public.is_admin()));
create policy "company_events: admins delete" on public.company_events
  for delete to authenticated using ((select public.is_admin()));

-- ---------- featured ----------
create policy "featured: public reads active" on public.featured
  for select to anon, authenticated
  using (active or (select public.is_admin()));
create policy "featured: admins insert" on public.featured
  for insert to authenticated with check ((select public.is_admin()));
create policy "featured: admins update" on public.featured
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "featured: admins delete" on public.featured
  for delete to authenticated using ((select public.is_admin()));

-- ---------- submissions ----------
create policy "submissions: anyone submits a pending row" on public.submissions
  for insert to anon, authenticated
  with check (status = 'pending' and consent);
create policy "submissions: admins read" on public.submissions
  for select to authenticated using ((select public.is_admin()));
create policy "submissions: admins update" on public.submissions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "submissions: admins delete" on public.submissions
  for delete to authenticated using ((select public.is_admin()));

-- ---------- newsletter_signups ----------
create policy "newsletter: anyone signs up" on public.newsletter_signups
  for insert to anon, authenticated
  with check (consent and confirmed_at is null and unsubscribed_at is null);
create policy "newsletter: admins read" on public.newsletter_signups
  for select to authenticated using ((select public.is_admin()));
create policy "newsletter: admins update" on public.newsletter_signups
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "newsletter: admins delete" on public.newsletter_signups
  for delete to authenticated using ((select public.is_admin()));

-- ---------- admins ----------
-- Read-only through the API (a user can see whether they are an admin). Manage in SQL.
create policy "admins: read own row" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
