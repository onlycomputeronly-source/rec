-- Railroad Electronic Communication department website
-- Run this entire script in Supabase Dashboard > SQL Editor > New query.
-- The script creates public-facing content tables and a role-based admin model.

create extension if not exists pgcrypto;

-- 1) User profiles and roles -------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'viewer'
    check (role in ('super_admin', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now()
);

-- New accounts always start as viewer. Never trust a role supplied at sign-up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    'viewer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('super_admin', 'admin', 'editor'), false)
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('super_admin', 'admin'), false)
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'super_admin', false)
$$;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_editor() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;

-- 2) Posts: notice and department news --------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('notice', 'news')),
  title text not null,
  summary text not null default '',
  body text not null,
  thumbnail_url text,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists posts_publication_idx
  on public.posts (is_published, published_at desc);
create index if not exists posts_category_idx
  on public.posts (category, created_at desc);

create or replace function public.set_post_timestamps()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  if new.is_published and (tg_op = 'INSERT' or old.is_published = false) then
    new.published_at = coalesce(new.published_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists posts_set_timestamps on public.posts;
create trigger posts_set_timestamps
before insert or update on public.posts
for each row execute procedure public.set_post_timestamps();

-- 3) Gallery -----------------------------------------------------------------
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  image_url text not null,
  event_date date,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists gallery_publication_idx
  on public.gallery_items (is_published, event_date desc);

-- 4) Resources ---------------------------------------------------------------
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '자료',
  description text not null default '',
  file_url text not null,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists resources_publication_idx
  on public.resources (is_published, created_at desc);

-- 5) Row Level Security ------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.gallery_items enable row level security;
alter table public.resources enable row level security;

drop policy if exists "profiles_select_own_or_super_admin" on public.profiles;
create policy "profiles_select_own_or_super_admin"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_super_admin());

drop policy if exists "profiles_update_super_admin_only" on public.profiles;
create policy "profiles_update_super_admin_only"
on public.profiles for update to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

-- Public visitors can see published content. Staff can also see drafts.
drop policy if exists "posts_read_published_or_staff" on public.posts;
create policy "posts_read_published_or_staff"
on public.posts for select to anon, authenticated
using (is_published = true or (auth.uid() is not null and public.is_editor()));

drop policy if exists "posts_insert_staff" on public.posts;
create policy "posts_insert_staff"
on public.posts for insert to authenticated
with check (public.is_editor() and created_by = auth.uid());

drop policy if exists "posts_update_staff" on public.posts;
create policy "posts_update_staff"
on public.posts for update to authenticated
using (public.is_editor())
with check (public.is_editor());

drop policy if exists "posts_delete_admin" on public.posts;
create policy "posts_delete_admin"
on public.posts for delete to authenticated
using (public.is_admin());

drop policy if exists "gallery_read_published_or_staff" on public.gallery_items;
create policy "gallery_read_published_or_staff"
on public.gallery_items for select to anon, authenticated
using (is_published = true or (auth.uid() is not null and public.is_editor()));

drop policy if exists "gallery_insert_staff" on public.gallery_items;
create policy "gallery_insert_staff"
on public.gallery_items for insert to authenticated
with check (public.is_editor() and created_by = auth.uid());

drop policy if exists "gallery_update_staff" on public.gallery_items;
create policy "gallery_update_staff"
on public.gallery_items for update to authenticated
using (public.is_editor())
with check (public.is_editor());

drop policy if exists "gallery_delete_admin" on public.gallery_items;
create policy "gallery_delete_admin"
on public.gallery_items for delete to authenticated
using (public.is_admin());

-- Resource rows are public only after publication.
drop policy if exists "resources_read_published_or_staff" on public.resources;
create policy "resources_read_published_or_staff"
on public.resources for select to anon, authenticated
using (is_published = true or (auth.uid() is not null and public.is_editor()));

drop policy if exists "resources_insert_staff" on public.resources;
create policy "resources_insert_staff"
on public.resources for insert to authenticated
with check (public.is_editor() and created_by = auth.uid());

drop policy if exists "resources_update_staff" on public.resources;
create policy "resources_update_staff"
on public.resources for update to authenticated
using (public.is_editor())
with check (public.is_editor());

drop policy if exists "resources_delete_admin" on public.resources;
create policy "resources_delete_admin"
on public.resources for delete to authenticated
using (public.is_admin());

-- API privileges are still constrained by the RLS policies above.
grant usage on schema public to anon, authenticated;
grant select on public.posts, public.gallery_items, public.resources to anon, authenticated;
grant insert, update, delete on public.posts, public.gallery_items, public.resources to authenticated;
grant select, update on public.profiles to authenticated;

-- 6) Public image bucket -----------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'department-media',
  'department-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "department_media_public_read" on storage.objects;
create policy "department_media_public_read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'department-media');

drop policy if exists "department_media_staff_upload" on storage.objects;
create policy "department_media_staff_upload"
on storage.objects for insert to authenticated
with check (bucket_id = 'department-media' and public.is_editor());

drop policy if exists "department_media_staff_update" on storage.objects;
create policy "department_media_staff_update"
on storage.objects for update to authenticated
using (bucket_id = 'department-media' and public.is_editor())
with check (bucket_id = 'department-media' and public.is_editor());

drop policy if exists "department_media_admin_delete" on storage.objects;
create policy "department_media_admin_delete"
on storage.objects for delete to authenticated
using (bucket_id = 'department-media' and public.is_admin());

-- 7) Initial super-admin bootstrap ------------------------------------------
-- 1. First, create an account from admin.html and complete email verification.
-- 2. Replace the email below with that exact account email and run this query.
-- 3. Sign in again. The account will now have full control.
--
-- update public.profiles
-- set role = 'super_admin'
-- where id = (select id from auth.users where email = 'YOUR_EMAIL@example.com');


-- 8) Public contact / consultation inquiries -------------------------------
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null check (char_length(phone) between 1 and 30),
  email text,
  category text not null check (char_length(category) between 1 and 60),
  subject text not null check (char_length(subject) between 1 and 120),
  message text not null check (char_length(message) between 1 and 4000),
  status text not null default 'new' check (status in ('new','in_progress','answered','closed')),
  admin_note text,
  notification_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.contact_inquiries enable row level security;
drop policy if exists "contact_inquiries_public_insert" on public.contact_inquiries;
create policy "contact_inquiries_public_insert" on public.contact_inquiries
  for insert to anon, authenticated with check (status = 'new' and admin_note is null);
drop policy if exists "contact_inquiries_staff_read" on public.contact_inquiries;
create policy "contact_inquiries_staff_read" on public.contact_inquiries
  for select to authenticated using (public.is_editor());
drop policy if exists "contact_inquiries_admin_update" on public.contact_inquiries;
create policy "contact_inquiries_admin_update" on public.contact_inquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "contact_inquiries_admin_delete" on public.contact_inquiries;
create policy "contact_inquiries_admin_delete" on public.contact_inquiries
  for delete to authenticated using (public.is_admin());
grant insert on public.contact_inquiries to anon, authenticated;
grant select, update, delete on public.contact_inquiries to authenticated;
