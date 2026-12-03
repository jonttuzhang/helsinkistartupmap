-- Helsinki Startup Map: core schema.
-- Public content (companies, jobs, events, featured) is readable by everyone through RLS
-- (see the next migration). Forms insert into submissions and newsletter_signups.

-- ---------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------
-- Companies (startups + hubs)
-- ---------------------------------------------------------------------------------------
create table public.companies (
  id            text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  name          text not null check (char_length(name) between 1 and 120),
  sector        text not null,
  stage         text not null,
  founded       integer check (founded between 1800 and 2100),
  website       text check (website is null or website ~* '^https?://'),
  address       text not null,
  lat           double precision not null check (lat between -90 and 90),
  lon           double precision not null check (lon between -180 and 180),
  description   text not null default '' check (char_length(description) <= 500),
  -- Seed stage + description were written by hand: false until a person checks them.
  verified      boolean not null default false,
  is_hub        boolean not null default false,
  hub_id        text references public.companies (id) on delete set null,
  logo_url      text,
  job_board_url text check (job_board_url is null or job_board_url ~* '^https?://'),
  status        text not null default 'approved' check (status in ('approved', 'hidden')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index companies_status_idx on public.companies (status);
create trigger companies_updated_at before update on public.companies
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------
-- Jobs (written by scripts/sync-jobs.ts with the service role key)
-- ---------------------------------------------------------------------------------------
create table public.jobs (
  id            text primary key,
  company_id    text not null references public.companies (id) on delete cascade,
  title         text not null,
  location      text not null default '',
  url           text not null check (url ~* '^https?://'),
  department    text,
  source        text not null check (source in ('ashby', 'greenhouse', 'lever')),
  is_open       boolean not null default true,
  first_seen_at timestamptz not null default now(),
  last_seen_at  timestamptz not null default now()
);
create index jobs_open_company_idx on public.jobs (company_id) where is_open;

-- ---------------------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------------------
create table public.events (
  id         text primary key,
  date       date not null,
  time       time,
  title      text not null,
  type       text not null,
  venue      text not null default '',
  organizer  text not null default '',
  free       boolean not null default false,
  url        text not null check (url ~* '^https?://'),
  status     text not null default 'approved' check (status in ('approved', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_date_idx on public.events (date);
create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

create table public.company_events (
  event_id   text not null references public.events (id) on delete cascade,
  company_id text not null references public.companies (id) on delete cascade,
  primary key (event_id, company_id)
);
create index company_events_company_idx on public.company_events (company_id);

-- ---------------------------------------------------------------------------------------
-- "List your company" submissions
-- ---------------------------------------------------------------------------------------
create type public.submission_status as enum ('pending', 'approved', 'rejected');

create table public.submissions (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 100),
  website       text not null check (website ~* '^https?://' and char_length(website) <= 300),
  address       text not null check (char_length(address) between 3 and 200),
  sector        text not null check (char_length(sector) <= 40),
  stage         text not null check (char_length(stage) <= 40),
  description   text not null check (char_length(description) between 10 and 280),
  -- Path in the private "submission-logos" bucket, e.g. pending/<uuid>.png
  logo_path     text check (logo_path is null or logo_path ~ '^pending/[0-9a-f-]{36}\.(png|jpg|webp)$'),
  contact_email text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 254),
  consent       boolean not null check (consent),
  status        public.submission_status not null default 'pending',
  company_id    text references public.companies (id) on delete set null,
  review_note   text,
  reviewed_by   uuid references auth.users (id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index submissions_status_idx on public.submissions (status, created_at desc);

-- ---------------------------------------------------------------------------------------
-- Newsletter (double opt-in ready: confirm_token + confirmed_at; sending is not built)
-- ---------------------------------------------------------------------------------------
create table public.newsletter_signups (
  id              uuid primary key default gen_random_uuid(),
  email           text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  consent         boolean not null check (consent),
  source          text check (char_length(source) <= 40),
  confirm_token   uuid not null default gen_random_uuid(),
  confirm_sent_at timestamptz,
  confirmed_at    timestamptz,
  unsubscribed_at timestamptz,
  created_at      timestamptz not null default now()
);
create unique index newsletter_signups_email_key on public.newsletter_signups (lower(email));
create unique index newsletter_signups_token_key on public.newsletter_signups (confirm_token);

-- ---------------------------------------------------------------------------------------
-- Featured cards (sponsors / editorial picks). Empty by default. Never invent these.
-- ---------------------------------------------------------------------------------------
create table public.featured (
  id         uuid primary key default gen_random_uuid(),
  company_id text references public.companies (id) on delete cascade,
  title      text not null check (char_length(title) <= 80),
  blurb      text not null default '' check (char_length(blurb) <= 140),
  url        text not null check (url ~* '^https?://'),
  image_url  text,
  position   integer not null default 0,
  active     boolean not null default true,
  starts_at  timestamptz,
  ends_at    timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------
-- Admin allowlist. Add rows in the SQL editor:
--   insert into public.admins (user_id, email)
--   select id, email from auth.users where email = 'you@example.com';
-- ---------------------------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);
