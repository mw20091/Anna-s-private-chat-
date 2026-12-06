-- Run in Supabase Dashboard → SQL Editor after creating the admin user.
-- Keep gallery SELECT public. Writes require BOTH an authenticated user and an
-- explicit allowlist entry in public.gallery_admins. No service-role key needed.

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  storage_path text not null unique,
  mime_type text not null,
  views bigint not null default 0 check (views >= 0),
  likes bigint not null default 0 check (likes >= 0),
  comments jsonb not null default '[]'::jsonb check (jsonb_typeof(comments) = 'array'),
  created_at timestamptz not null default now()
);

alter table public.media enable row level security;
grant select on public.media to anon, authenticated;
grant insert, update, delete on public.media to authenticated;

drop policy if exists "public_read_media" on public.media;
create policy "public_read_media" on public.media for select to anon, authenticated using (true);

create table if not exists public.gallery_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.gallery_admins enable row level security;
revoke all on public.gallery_admins from anon, authenticated;

create or replace function public.is_gallery_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.gallery_admins
    where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_gallery_admin() from public, anon;
grant execute on function public.is_gallery_admin() to authenticated;

drop policy if exists "admin_insert_media" on public.media;
create policy "admin_insert_media" on public.media for insert to authenticated
  with check (public.is_gallery_admin() and storage_path like (auth.uid()::text || '/%'));
drop policy if exists "admin_update_media" on public.media;
create policy "admin_update_media" on public.media for update to authenticated
  using (public.is_gallery_admin()) with check (public.is_gallery_admin());
drop policy if exists "admin_delete_media" on public.media;
create policy "admin_delete_media" on public.media for delete to authenticated
  using (public.is_gallery_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('anna-gallery', 'anna-gallery', true, 8388608,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public_read_gallery_objects" on storage.objects;
create policy "public_read_gallery_objects" on storage.objects for select to anon, authenticated
  using (bucket_id = 'anna-gallery');
drop policy if exists "admin_upload_gallery_objects" on storage.objects;
create policy "admin_upload_gallery_objects" on storage.objects for insert to authenticated
  with check (bucket_id = 'anna-gallery' and public.is_gallery_admin()
    and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "admin_update_gallery_objects" on storage.objects;
create policy "admin_update_gallery_objects" on storage.objects for update to authenticated
  using (bucket_id = 'anna-gallery' and public.is_gallery_admin()
    and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'anna-gallery' and public.is_gallery_admin()
    and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "admin_delete_gallery_objects" on storage.objects;
create policy "admin_delete_gallery_objects" on storage.objects for delete to authenticated
  using (bucket_id = 'anna-gallery' and public.is_gallery_admin()
    and (storage.foldername(name))[1] = (select auth.uid())::text);

-- SETUP STEPS:
-- 1) Create the admin account in Supabase Dashboard → Authentication → Users → Add user.
-- 2) Copy that user's UUID (UID) from the Users list.
-- 3) Run this separately, replacing the placeholder with that UUID:
--    insert into public.gallery_admins (user_id) values ('YOUR-AUTH-USER-UUID') on conflict do nothing;
-- Only allowlisted accounts can write. Keep public signups disabled; never use service_role in frontend.
