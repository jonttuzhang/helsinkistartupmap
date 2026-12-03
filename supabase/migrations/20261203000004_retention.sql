-- Data retention promised in the privacy notice (/privacy):
--   * rejected submissions are deleted 12 months after review (or submission),
--   * newsletter signups never confirmed are deleted 12 months after signing up,
--   * unsubscribed signups are deleted 30 days after unsubscribing.
-- Run daily with pg_cron (Database → Extensions → pg_cron), see README:
--   select cron.schedule('hsm-retention', '23 3 * * *', $$select public.purge_expired_personal_data()$$);

create or replace function public.purge_expired_personal_data()
returns table (rejected_submissions integer, unconfirmed_signups integer, unsubscribed_signups integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  a integer;
  b integer;
  c integer;
begin
  delete from public.submissions
  where status = 'rejected' and coalesce(reviewed_at, created_at) < now() - interval '12 months';
  get diagnostics a = row_count;

  delete from public.newsletter_signups
  where confirmed_at is null and unsubscribed_at is null and created_at < now() - interval '12 months';
  get diagnostics b = row_count;

  delete from public.newsletter_signups
  where unsubscribed_at is not null and unsubscribed_at < now() - interval '30 days';
  get diagnostics c = row_count;

  return query select a, b, c;
end;
$$;

-- Only the database owner (pg_cron) and the service role may run it; not the public API roles.
revoke all on function public.purge_expired_personal_data() from public, anon, authenticated;
