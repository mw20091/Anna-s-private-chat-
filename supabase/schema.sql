-- Run this entire script in Supabase Dashboard → SQL Editor.
-- Public reads are enabled. No public writes are enabled.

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

drop policy if exists "public_read_media" on public.media;
create policy "public_read_media"
  on public.media for select
  to anon, authenticated
  using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'anna-gallery',
  'anna-gallery',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public_read_gallery_objects" on storage.objects;
create policy "public_read_gallery_objects"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'anna-gallery');

-- Deliberately no public INSERT/UPDATE/DELETE policies.
