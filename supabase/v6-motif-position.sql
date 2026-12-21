-- v6 (21/12) : à lancer UNE fois dans Supabase > SQL Editor > New query > Run.
-- Sans danger : n'efface rien, peut être relancé.

-- 1) Témoignages : motif, prénom/nom séparés, position de l'expéditeur à l'envoi, batterie
alter table public.testimonies add column if not exists reason      text;
alter table public.testimonies add column if not exists first_name  text;
alter table public.testimonies add column if not exists last_name   text;
alter table public.testimonies add column if not exists sender_lat  double precision;
alter table public.testimonies add column if not exists sender_lon  double precision;
alter table public.testimonies add column if not exists sender_acc  integer;
alter table public.testimonies add column if not exists battery     smallint check (battery between 0 and 100);
alter table public.testimonies add column if not exists charging    boolean;
alter table public.testimonies add column if not exists geo_status  text;

-- 2) Index pour la lecture incrémentale de l'admin (moins de bande passante, plus rapide)
create index if not exists visits_created_idx      on public.visits (created_at desc);
create index if not exists events_created_idx      on public.events (created_at desc);
create index if not exists geo_trail_created_idx   on public.geo_trail (created_at desc);
create index if not exists testimonies_created_idx on public.testimonies (created_at desc);

-- 3) Taille de la base, lisible seulement par l'admin (pour suivre le quota gratuit de 500 Mo)
create or replace function public.db_usage()
returns table (objet text, lignes bigint, taille text, octets bigint)
language sql stable security definer set search_path = public as $$
  select 'BASE ENTIERE', null::bigint, pg_size_pretty(pg_database_size(current_database())), pg_database_size(current_database())
  where public.is_admin()
  union all
  select c.relname::text, c.reltuples::bigint, pg_size_pretty(pg_total_relation_size(c.oid)), pg_total_relation_size(c.oid)
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and public.is_admin()
  order by 4 desc;
$$;
revoke all on function public.db_usage() from public, anon;
grant execute on function public.db_usage() to authenticated;

-- 4) Vérification : doit afficher la taille de chaque table
-- select * from public.db_usage();
