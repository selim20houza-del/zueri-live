-- Freunde: sehen, welche Freunde zu einem Event gehen (Idee vom Konkurrenten Mapin, 19. Dez. 2026).
--
-- So funktioniert es:
-- 1. Jede Person hat einen geheimen Einladungs-Code (profiles.invite_code) und einen Namen (profiles.name).
-- 2. Wer den Link /freunde/<code> öffnet und annimmt, wird mit der einladenden Person befreundet (beidseitig).
-- 3. Nur Freunde sehen, wer von ihnen zu einem Event geht. «Ich gehe hin» bleibt sonst privat
--    (attendances ist weiterhin nur für die Person selbst lesbar).

alter table profiles add column if not exists name text check (name is null or length(btrim(name)) between 1 and 40);
alter table profiles add column if not exists invite_code text unique
  default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
update profiles set invite_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12) where invite_code is null;
alter table profiles alter column invite_code set not null;

-- Den eigenen Einladungs-Code darf man nicht selbst wählen (nur neu erzeugen über new_invite_code())
create or replace function private.keep_invite_code() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.invite_code is distinct from old.invite_code and current_setting('app.new_code', true) is distinct from '1' then
    new.invite_code := old.invite_code;
  end if;
  return new;
end $$;
revoke all on function private.keep_invite_code() from public, anon, authenticated;
drop trigger if exists profiles_keep_invite_code on profiles;
create trigger profiles_keep_invite_code before update of invite_code on profiles
  for each row execute function private.keep_invite_code();

create table if not exists friends (
  user_id uuid not null references auth.users on delete cascade,
  friend_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
alter table friends enable row level security;
-- Nur die eigene Liste lesen. Hinzufügen und Entfernen nur über die Funktionen unten.
drop policy if exists "own friends" on friends;
create policy "own friends" on friends for select to authenticated using (user_id = (select auth.uid()));

-- Wer lädt mich ein? (Name zum Code, für die Einladungs-Seite)
create or replace function public.friend_invite(p_code text)
returns table (name text, is_me boolean, already boolean)
language sql stable security definer set search_path = public as $$
  select coalesce(p.name, ''), p.id = auth.uid(),
    exists (select 1 from friends f where f.user_id = auth.uid() and f.friend_id = p.id)
  from profiles p where p.invite_code = p_code;
$$;
revoke all on function public.friend_invite(text) from public;
grant execute on function public.friend_invite(text) to anon, authenticated;

-- Einladung annehmen: beidseitig befreundet
create or replace function public.add_friend(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); other uuid; other_name text;
begin
  if me is null then raise exception 'login required'; end if;
  select id, name into other, other_name from profiles where invite_code = p_code;
  if other is null then raise exception 'invalid code'; end if;
  if other = me then raise exception 'own code'; end if;
  if (select count(*) from friends where user_id = me) >= 500 then raise exception 'too many friends'; end if;
  insert into friends (user_id, friend_id) values (me, other), (other, me) on conflict do nothing;
  return coalesce(other_name, '');
end $$;
revoke all on function public.add_friend(text) from public;
grant execute on function public.add_friend(text) to authenticated;

-- Freundschaft beenden (für beide Seiten)
create or replace function public.remove_friend(p_friend uuid)
returns void language sql security definer set search_path = public as $$
  delete from friends where (user_id = auth.uid() and friend_id = p_friend) or (user_id = p_friend and friend_id = auth.uid());
$$;
revoke all on function public.remove_friend(uuid) from public;
grant execute on function public.remove_friend(uuid) to authenticated;

-- Neuer Einladungs-Code (alter Link funktioniert dann nicht mehr)
create or replace function public.new_invite_code()
returns text language plpgsql security definer set search_path = public as $$
declare c text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
begin
  perform set_config('app.new_code', '1', true);
  update profiles set invite_code = c where id = auth.uid();
  return c;
end $$;
revoke all on function public.new_invite_code() from public;
grant execute on function public.new_invite_code() to authenticated;

-- Meine Freunde mit Namen
create or replace function public.my_friends()
returns table (id uuid, name text)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(p.name, '') from friends f join profiles p on p.id = f.friend_id
  where f.user_id = auth.uid() order by p.name nulls last;
$$;
revoke all on function public.my_friends() from public;
grant execute on function public.my_friends() to authenticated;

-- Welche Freunde gehen zu welchen kommenden Events?
create or replace function public.friends_going()
returns table (event_id text, names text[])
language sql stable security definer set search_path = public as $$
  select a.event_id, array_agg(coalesce(nullif(p.name, ''), '?') order by p.name)
  from friends f
  join attendances a on a.user_id = f.friend_id
  join events e on e.id = a.event_id and e.status = 'published' and e.ends_at > now() - interval '1 day'
  join profiles p on p.id = f.friend_id
  where f.user_id = auth.uid()
  group by a.event_id;
$$;
revoke all on function public.friends_going() from public;
grant execute on function public.friends_going() to authenticated;
