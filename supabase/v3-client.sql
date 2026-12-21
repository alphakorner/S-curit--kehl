-- Hub de recherche Luka : mise à jour v3 (identifiant client + infos appareil + nettoyage des tests).
-- Supabase > SQL Editor > New query > coller tout > Run. Ré-exécutable sans risque.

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

-- Suppression des visites de test faites par Claude (et seulement elles).
with t as (
  select session_id from public.visits
  where utm_source in ('test_e2e','realtime_test') or session_id like 'e2e-%' or session_id like 'test-e2e%' or device = 'test'
)
, d1 as (delete from public.events    where session_id in (select session_id from t) or session_id like 'e2e-%' or type = 'test')
, d2 as (delete from public.geo_trail where session_id in (select session_id from t) or session_id like 'e2e-%')
delete from public.visits where session_id in (select session_id from t);

notify pgrst, 'reload schema';
