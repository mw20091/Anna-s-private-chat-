-- Anna's Fan Page: initial Supabase setup (public gallery, no authentication yet).
-- Run this in Supabase Dashboard → SQL Editor.
-- This is intentionally READ-ONLY for anonymous visitors. Do not add open INSERT,
-- UPDATE, or DELETE policies: unauthenticated public writes invite spam, abuse,
-- and unexpected storage/billing costs. Add authenticated admin policies later.

create extension if not exists pgcrypto;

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

drop policy if exists "Anyone can read gallery media" on public.media;
create policy "Anyone can read gallery media"
  on public.media for select
  to anon, authenticated
  using (true);

-- Public bucket makes uploaded objects viewable by visitors. Object upload,
-- update, and deletion policies are deliberately omitted until admin auth exists.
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

-- Visitors can fetch objects whose paths are referenced by gallery rows.
drop policy if exists "Anyone can view gallery files" on storage.objects;
create policy "Anyone can view gallery files"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'anna-gallery');

-- No anonymous INSERT/UPDATE/DELETE policies are created. Until authentication
-- and admin-only policies are added, the dashboard cannot publish to Supabase.
