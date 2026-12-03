-- Storage buckets.
-- submission-logos: PRIVATE. Anyone may upload one image under pending/ with a submission;
--                   only admins can read it (to review) or move/delete it.
-- logos:            PUBLIC. Approved company logos; only admins write.
-- SVG is not allowed: it can carry scripts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('submission-logos', 'submission-logos', false, 1048576, array['image/png', 'image/jpeg', 'image/webp']),
  ('logos', 'logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "submission logos: anyone uploads to pending/" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'submission-logos' and (storage.foldername(name))[1] = 'pending');

create policy "logos: admins read" on storage.objects
  for select to authenticated
  using (bucket_id in ('submission-logos', 'logos') and (select public.is_admin()));

create policy "logos: admins insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('submission-logos', 'logos') and (select public.is_admin()));

create policy "logos: admins update" on storage.objects
  for update to authenticated
  using (bucket_id in ('submission-logos', 'logos') and (select public.is_admin()));

create policy "logos: admins delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('submission-logos', 'logos') and (select public.is_admin()));
