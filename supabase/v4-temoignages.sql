-- Hub de recherche Luka : v4, messagerie des témoignages (table + stockage des photos/vidéos).
-- Supabase > SQL Editor > New query > coller tout > Run. Ré-exécutable sans risque.

create table if not exists public.testimonies (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  client_id text, session_id text,
  name text, phone text, email text,
  when_text text, when_iso timestamptz,
  where_text text, where_lat double precision, where_lon double precision,
  content text not null,
  media_path text, media_type text, media_name text,
  consent_recontact boolean not null default false,
  consent_updates boolean not null default false,
  status text not null default 'new' check (status in ('new','read','replied','archived','flagged')),
  is_deleted boolean not null default false,
  note text,
  country text default public.req_country(),
  user_agent text, page text
);
create index if not exists testimonies_created_idx on public.testimonies (created_at desc);

alter table public.testimonies enable row level security;
drop policy if exists "public insert testimonies" on public.testimonies;
drop policy if exists "admin read testimonies" on public.testimonies;
drop policy if exists "admin update testimonies" on public.testimonies;
-- Le public peut seulement DÉPOSER un témoignage (jamais lire ceux des autres).
create policy "public insert testimonies" on public.testimonies for insert to anon, authenticated
  with check (char_length(content) between 3 and 5000 and status = 'new' and is_deleted = false and note is null
    and char_length(coalesce(name,'')) <= 120 and char_length(coalesce(phone,'')) <= 40 and char_length(coalesce(email,'')) <= 200
    and char_length(coalesce(where_text,'')) <= 600 and char_length(coalesce(when_text,'')) <= 120);
create policy "admin read testimonies"   on public.testimonies for select to authenticated using (public.is_admin());
create policy "admin update testimonies" on public.testimonies for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.testimonies from anon;
grant insert on public.testimonies to anon;
grant insert, select, update on public.testimonies to authenticated;

-- Stockage privé des photos / vidéos / sons joints (50 Mo max par fichier).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('testimony-media', 'testimony-media', false, 52428800, array['image/*','video/*','audio/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "public upload testimony media" on storage.objects;
drop policy if exists "admin read testimony media" on storage.objects;
create policy "public upload testimony media" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'testimony-media');
create policy "admin read testimony media" on storage.objects for select to authenticated
  using (bucket_id = 'testimony-media' and public.is_admin());

do $$ begin
  begin alter publication supabase_realtime add table public.testimonies; exception when others then null; end;
end $$;

notify pgrst, 'reload schema';
