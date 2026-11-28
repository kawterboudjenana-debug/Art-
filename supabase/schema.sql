-- Kawthar Anfal portfolio: database setup.
-- Paste this whole file into Supabase → SQL Editor → New query, and click Run.
-- Safe to run more than once.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------ tables
create table if not exists public.site_settings (
  id          int primary key default 1 check (id = 1),   -- a single row holds all page texts
  content     jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists public.murals (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 200),
  location     text not null default '',
  year         int,
  category     text not null default '',
  description  text not null default '',
  images       text[] not null default '{}',
  featured     boolean not null default true,
  published    boolean not null default true,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create table if not exists public.process_steps (
  id          uuid primary key default gen_random_uuid(),
  title       text not null default '',
  body        text not null default '',
  sort_order  int not null default 0
);

create table if not exists public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 120),
  email       text not null check (char_length(email) between 3 and 200 and email like '%@%'),
  message     text not null check (char_length(message) between 1 and 4000),
  status      text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at  timestamptz not null default now()
);

-- Who may edit the site. Add Kawthar's account here after creating it (see README).
create table if not exists public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;

-- ------------------------------------------------------------ row level security
alter table public.site_settings enable row level security;
alter table public.murals        enable row level security;
alter table public.process_steps enable row level security;
alter table public.enquiries     enable row level security;
alter table public.admins        enable row level security;

drop policy if exists "Anyone can read site texts" on public.site_settings;
drop policy if exists "Admins manage site texts"   on public.site_settings;
create policy "Anyone can read site texts" on public.site_settings for select using (true);
create policy "Admins manage site texts"   on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Anyone can read published murals" on public.murals;
drop policy if exists "Admins manage murals"             on public.murals;
create policy "Anyone can read published murals" on public.murals for select using (published or public.is_admin());
create policy "Admins manage murals"             on public.murals for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Anyone can read steps" on public.process_steps;
drop policy if exists "Admins manage steps"   on public.process_steps;
create policy "Anyone can read steps" on public.process_steps for select using (true);
create policy "Admins manage steps"   on public.process_steps for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Visitors can send an enquiry but never read them back.
drop policy if exists "Anyone can send an enquiry" on public.enquiries;
drop policy if exists "Admins read enquiries"      on public.enquiries;
drop policy if exists "Admins update enquiries"    on public.enquiries;
drop policy if exists "Admins delete enquiries"    on public.enquiries;
create policy "Anyone can send an enquiry" on public.enquiries for insert to anon, authenticated with check (status = 'new');
create policy "Admins read enquiries"      on public.enquiries for select to authenticated using (public.is_admin());
create policy "Admins update enquiries"    on public.enquiries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete enquiries"    on public.enquiries for delete to authenticated using (public.is_admin());

drop policy if exists "Users see their own admin row" on public.admins;
create policy "Users see their own admin row" on public.admins for select to authenticated using (user_id = auth.uid());

grant select on public.site_settings, public.murals, public.process_steps to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, insert, update, delete on public.site_settings, public.murals, public.process_steps, public.enquiries to authenticated;
grant select on public.admins to authenticated;

-- ------------------------------------------------------------ image storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do update set public = true;

drop policy if exists "Admins upload media" on storage.objects;
drop policy if exists "Admins update media" on storage.objects;
drop policy if exists "Admins delete media" on storage.objects;
create policy "Admins upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "Admins update media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "Admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ------------------------------------------------------------ starting content
insert into public.site_settings (id, content) values (1, '{}'::jsonb) on conflict (id) do nothing;

insert into public.process_steps (title, body, sort_order)
select * from (values
  ('Mint tea & a chat', 'Your space, your story and your budget.', 1),
  ('Pattern sketches', 'Two directions shown on a photo of your wall.', 2),
  ('Painting', 'One to three weeks on site, by hand.', 3),
  ('Reveal', 'A small celebration with your guests.', 4)
) v where not exists (select 1 from public.process_steps);

-- Kawthar's first murals (photos ship with the site in /img/murals). Edit titles, years and stories in the admin.
insert into public.murals (title, location, category, description, images, featured, sort_order)
select * from (values
  ('Laughter by the Sea', 'Portrait mural', 'Portrait', 'A woman in a bright headwrap laughing with her whole heart, painted against a calm turquoise sea and a palm frond.', array['/img/murals/laughter-by-the-sea.jpg', '/img/murals/laughter-by-the-sea-detail.jpg'], true, 1),
  ('Time Zones', 'School hallway', 'School', 'A wall of real clocks above a globe floating in clouds, so pupils can see what time it is across the world on their way to class.', array['/img/murals/time-zones.jpg'], true, 2),
  ('Watermelon Summer', 'Portrait mural', 'Portrait', 'Summer in one gesture: a cool slice of watermelon under palm leaves, painted in warm skin tones and patterned cloth.', array['/img/murals/watermelon-summer.jpg'], true, 3),
  ('Crescent & Acacia', 'Interior wall', 'Interior', 'A tall figure in a woven hat beneath a crescent sun and an acacia tree, in clay, ochre and black.', array['/img/murals/crescent-and-acacia.jpg'], false, 4)
) v where not exists (select 1 from public.murals);
