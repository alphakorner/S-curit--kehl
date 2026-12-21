-- Hub de recherche Luka : v5, notes et étiquettes des fiches visiteurs, partagées entre tous les appareils de l'admin.
-- Supabase > SQL Editor > New query > coller tout > Run. Ré-exécutable sans risque.

create table if not exists public.client_notes (
  client_id text primary key,
  note text not null default '',
  updated_at timestamptz not null default now()
);
create table if not exists public.client_tags (
  client_id text not null,
  tag text not null check (char_length(tag) <= 40),
  created_at timestamptz not null default now(),
  primary key (client_id, tag)
);

alter table public.client_notes enable row level security;
alter table public.client_tags  enable row level security;
drop policy if exists "admin all notes" on public.client_notes;
drop policy if exists "admin all tags"  on public.client_tags;
-- Réservé au compte admin : le public ne peut ni lire ni écrire.
create policy "admin all notes" on public.client_notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin all tags"  on public.client_tags  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.client_notes, public.client_tags from anon;
grant select, insert, update, delete on public.client_notes, public.client_tags to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.client_tags; exception when others then null; end;
  begin alter publication supabase_realtime add table public.client_notes; exception when others then null; end;
end $$;

notify pgrst, 'reload schema';
