-- MVP schema for Church Devotion (Supabase Postgres)
-- Apply this in Supabase SQL editor.

create extension if not exists "pgcrypto";

-- Profiles (one per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Devotion sources (data-driven list; only store title + external URL)
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  enabled boolean not null default true,
  today_title text,
  today_url text,
  updated_at timestamptz not null default now()
);

-- Posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  source_key text,
  devotion_title text,
  devotion_url text,
  highlight text not null,
  reflection text not null,
  image_url text,
  day_key text not null, -- e.g. '2026-03-19' (timezone decided by app)
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_day_key_idx on public.posts (day_key, created_at desc);
create index if not exists posts_source_key_idx on public.posts (source_key, created_at desc);

-- Comments (phase 2, but included now)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_post_created_idx on public.comments (post_id, created_at asc);

-- Likes (phase 2, but included now)
create table if not exists public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- RLS
alter table public.profiles enable row level security;
alter table public.sources enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;

-- Profiles policies
create policy "profiles_read_all"
on public.profiles for select
using (true);

create policy "profiles_insert_own"
on public.profiles for insert
with check (auth.uid() = id);

create policy "profiles_update_own"
on public.profiles for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- Sources policies (public read)
create policy "sources_read_all"
on public.sources for select
using (true);

-- Posts policies (public read, auth create)
create policy "posts_read_all"
on public.posts for select
using (true);

create policy "posts_insert_auth"
on public.posts for insert
with check (auth.uid() = user_id);

create policy "posts_delete_own"
on public.posts for delete
using (auth.uid() = user_id);

-- Comments policies
create policy "comments_read_all"
on public.comments for select
using (true);

create policy "comments_insert_auth"
on public.comments for insert
with check (auth.uid() = user_id);

create policy "comments_delete_own"
on public.comments for delete
using (auth.uid() = user_id);

-- Likes policies
create policy "likes_read_all"
on public.likes for select
using (true);

create policy "likes_insert_auth"
on public.likes for insert
with check (auth.uid() = user_id);

create policy "likes_delete_own"
on public.likes for delete
using (auth.uid() = user_id);

