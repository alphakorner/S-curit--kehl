-- Hub de recherche Luka : schéma de la base.
-- À exécuter une fois dans Supabase > SQL Editor > New query > Run.
-- Puis créer le compte admin dans Authentication > Users (admin@strassgo.fr, « Auto Confirm User » coché).

create extension if not exists pgcrypto;

-- Pays du visiteur, lu dans l'en-tête Cloudflare transmis par l'API (vide si absent). Aucune IP n'est stockée.
create or replace function public.req_country() returns text
language sql stable as $$
  select nullif(upper(coalesce(
    (current_setting('request.headers', true)::json ->> 'cf-ipcountry'),
    '')), '')
$$;

-- ===== Tables =====
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id uuid,
  page text check (char_length(page) <= 80),
  referrer text check (char_length(referrer) <= 200),
  ref_url text check (char_length(ref_url) <= 500),
  utm_source text check (char_length(utm_source) <= 120),
  utm_medium text check (char_length(utm_medium) <= 120),
  utm_campaign text check (char_length(utm_campaign) <= 120),
  utm_content text check (char_length(utm_content) <= 120),
  utm_term text check (char_length(utm_term) <= 120),
  lang text check (char_length(lang) <= 12),
  user_agent text check (char_length(user_agent) <= 300),
  device text check (char_length(device) <= 20),
  os text check (char_length(os) <= 20),
  browser text check (char_length(browser) <= 20),
  screen text check (char_length(screen) <= 20),
  tz text check (char_length(tz) <= 40),
  country text default public.req_country()
);

create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id uuid,
  page text check (char_length(page) <= 80),
  type text not null check (char_length(type) <= 60),
  target text check (char_length(target) <= 200),
  meta jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 2000)
);

create table if not exists public.subscribers (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  consent_recontact boolean not null default false,
  consent_updates boolean not null default false,
  locale text check (char_length(locale) <= 12),
  source text check (char_length(source) <= 80),
  session_id uuid,
  country text default public.req_country(),
  constraint subscribers_consent check (consent_recontact or consent_updates)
);

-- Position partagée volontairement (arrondie à ~100 m côté navigateur).
create table if not exists public.geo_points (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id uuid,
  page text check (char_length(page) <= 80),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  accuracy integer check (accuracy between 0 and 100000)
);

-- Comptes autorisés à lire le tableau de bord.
create table if not exists public.admins (
  email text primary key
);

create index if not exists visits_created_idx on public.visits (created_at desc);
create index if not exists visits_session_idx on public.visits (session_id);
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists events_type_idx on public.events (type, created_at desc);
create index if not exists events_session_idx on public.events (session_id);
create index if not exists subscribers_created_idx on public.subscribers (created_at desc);
create index if not exists geo_created_idx on public.geo_points (created_at desc);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- ===== Sécurité (RLS) : le public peut seulement écrire, seul l'admin lit =====
alter table public.visits      enable row level security;
alter table public.events      enable row level security;
alter table public.subscribers enable row level security;
alter table public.geo_points  enable row level security;
alter table public.admins      enable row level security;

drop policy if exists "anon insert visits" on public.visits;
drop policy if exists "anon insert events" on public.events;
drop policy if exists "anon insert subscribers" on public.subscribers;
drop policy if exists "anon insert geo" on public.geo_points;
create policy "anon insert visits"      on public.visits      for insert to anon, authenticated with check (true);
create policy "anon insert events"      on public.events      for insert to anon, authenticated with check (true);
create policy "anon insert subscribers" on public.subscribers for insert to anon, authenticated with check (true);
create policy "anon insert geo"         on public.geo_points  for insert to anon, authenticated with check (true);

drop policy if exists "admin read visits" on public.visits;
drop policy if exists "admin read events" on public.events;
drop policy if exists "admin read subscribers" on public.subscribers;
drop policy if exists "admin read geo" on public.geo_points;
drop policy if exists "admin read admins" on public.admins;
drop policy if exists "admin delete subscribers" on public.subscribers;
create policy "admin read visits"      on public.visits      for select to authenticated using (public.is_admin());
create policy "admin read events"      on public.events      for select to authenticated using (public.is_admin());
create policy "admin read subscribers" on public.subscribers for select to authenticated using (public.is_admin());
create policy "admin read geo"         on public.geo_points  for select to authenticated using (public.is_admin());
create policy "admin read admins"      on public.admins      for select to authenticated using (public.is_admin());
create policy "admin delete subscribers" on public.subscribers for delete to authenticated using (public.is_admin());

-- Le public n'a que le droit d'insérer.
revoke all on public.visits, public.events, public.subscribers, public.geo_points, public.admins from anon;
grant insert on public.visits, public.events, public.subscribers, public.geo_points to anon;
grant insert, select on public.visits, public.events, public.subscribers, public.geo_points to authenticated;
grant delete on public.subscribers to authenticated;
grant select on public.admins to authenticated;

-- Temps réel pour le compteur « en direct » du tableau de bord.
do $$ begin
  begin alter publication supabase_realtime add table public.visits; exception when others then null; end;
  begin alter publication supabase_realtime add table public.events; exception when others then null; end;
end $$;

-- ===== À FAIRE UNE FOIS : votre e-mail admin (le même que le compte créé dans Authentication > Users) =====
insert into public.admins (email) values ('admin@strassgo.fr') on conflict do nothing;
