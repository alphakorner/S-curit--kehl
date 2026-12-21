-- Hub de recherche Luka : schéma de la base (version 2, ré-exécutable sans risque).
-- Supabase > SQL Editor > New query > coller tout ce fichier > Run.
-- Il complète les tables déjà créées (aucune donnée supprimée) et remet les règles de sécurité à plat.

create extension if not exists pgcrypto;

create or replace function public.req_country() returns text
language sql stable as $$
  select nullif(upper(coalesce((current_setting('request.headers', true)::json ->> 'cf-ipcountry'), '')), '')
$$;

create table if not exists public.visits (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), session_id text not null);
create table if not exists public.events (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), session_id text not null, type text not null);
create table if not exists public.subscribers (id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), email text not null);
create table if not exists public.geo_trail (id bigint generated always as identity primary key, created_at timestamptz not null default now(), session_id text not null, lat double precision not null, lon double precision not null);
create table if not exists public.admins (email text primary key);

alter table public.visits add column if not exists page text;
alter table public.visits add column if not exists referrer text;
alter table public.visits add column if not exists ref_url text;
alter table public.visits add column if not exists utm_source text;
alter table public.visits add column if not exists utm_medium text;
alter table public.visits add column if not exists utm_campaign text;
alter table public.visits add column if not exists utm_content text;
alter table public.visits add column if not exists utm_term text;
alter table public.visits add column if not exists lang text;
alter table public.visits add column if not exists user_agent text;
alter table public.visits add column if not exists device text;
alter table public.visits add column if not exists os text;
alter table public.visits add column if not exists browser text;
alter table public.visits add column if not exists screen text;
alter table public.visits add column if not exists tz text;
alter table public.visits add column if not exists country text default public.req_country();

alter table public.events add column if not exists page text;
alter table public.events add column if not exists target text;
alter table public.events add column if not exists meta jsonb default '{}'::jsonb;

alter table public.subscribers add column if not exists consent_recontact boolean default false;
alter table public.subscribers add column if not exists consent_updates boolean default false;
alter table public.subscribers add column if not exists locale text;
alter table public.subscribers add column if not exists source text;
alter table public.subscribers add column if not exists session_id text;
alter table public.subscribers add column if not exists country text default public.req_country();

alter table public.geo_trail add column if not exists accuracy double precision;
alter table public.geo_trail add column if not exists page text;

create index if not exists visits_created_idx on public.visits (created_at desc);
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists geo_trail_created_idx on public.geo_trail (created_at desc);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- Sécurité : on efface les anciennes règles et on repart propre
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('visits','events','subscribers','geo_trail','admins') loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.visits      enable row level security;
alter table public.events      enable row level security;
alter table public.subscribers enable row level security;
alter table public.geo_trail   enable row level security;
alter table public.admins      enable row level security;

-- Le public peut seulement ÉCRIRE (avec garde-fous de taille), jamais lire.
create policy "public insert visits" on public.visits for insert to anon, authenticated
  with check (char_length(coalesce(user_agent,'')) <= 400 and char_length(coalesce(ref_url,'')) <= 600);
create policy "public insert events" on public.events for insert to anon, authenticated
  with check (char_length(type) <= 60 and char_length(coalesce(target,'')) <= 200 and pg_column_size(meta) <= 2000);
create policy "public insert subscribers" on public.subscribers for insert to anon, authenticated
  with check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200);
create policy "public insert geo" on public.geo_trail for insert to anon, authenticated
  with check (lat between -90 and 90 and lon between -180 and 180);

-- Seul le compte admin peut LIRE.
create policy "admin read visits"      on public.visits      for select to authenticated using (public.is_admin());
create policy "admin read events"      on public.events      for select to authenticated using (public.is_admin());
create policy "admin read subscribers" on public.subscribers for select to authenticated using (public.is_admin());
create policy "admin read geo"         on public.geo_trail   for select to authenticated using (public.is_admin());
create policy "admin read admins"      on public.admins      for select to authenticated using (public.is_admin());
create policy "admin delete subscribers" on public.subscribers for delete to authenticated using (public.is_admin());

revoke all on public.visits, public.events, public.subscribers, public.geo_trail, public.admins from anon;
grant usage on schema public to anon, authenticated;
grant insert on public.visits, public.events, public.subscribers, public.geo_trail to anon;
grant insert, select on public.visits, public.events, public.subscribers, public.geo_trail to authenticated;
grant delete on public.subscribers to authenticated;
grant select on public.admins to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function public.is_admin(), public.req_country() to anon, authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.visits; exception when others then null; end;
  begin alter publication supabase_realtime add table public.events; exception when others then null; end;
end $$;

insert into public.admins (email) values ('admin@strassgo.fr') on conflict do nothing;

alter table public.visits add column if not exists client_id text;
alter table public.visits add column if not exists connection_type text;
alter table public.visits add column if not exists downlink numeric;
alter table public.visits add column if not exists rtt int;
alter table public.visits add column if not exists save_data boolean;
alter table public.visits add column if not exists cpu_cores int;
alter table public.visits add column if not exists ram_gb numeric;
alter table public.visits add column if not exists dpr numeric;
alter table public.visits add column if not exists touch boolean;
alter table public.visits add column if not exists dark_mode boolean;
alter table public.visits add column if not exists reduced_motion boolean;
alter table public.visits add column if not exists langs text;
alter table public.events      add column if not exists client_id text;
alter table public.geo_trail   add column if not exists client_id text;
alter table public.subscribers add column if not exists client_id text;
create index if not exists visits_client_idx on public.visits (client_id);
create index if not exists events_client_idx on public.events (client_id);

notify pgrst, 'reload schema';
