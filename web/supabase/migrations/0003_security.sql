-- Sicherheit (Hinweise aus dem Supabase Security Advisor)
-- 1. "gehen hin"-Zahl als Spalte, die ein Trigger pflegt. Die View läuft dann mit den Rechten
--    der abfragenden Person und zeigt nur veröffentlichte Events.
-- 2. Hilfsfunktionen in ein Schema, das nicht über die API erreichbar ist.

alter table events add column if not exists going_count int not null default 0;
update events e set going_count = (select count(*) from attendances a where a.event_id = e.id);

create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.sync_going() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update events set going_count = going_count + 1 where id = new.event_id;
  elsif tg_op = 'DELETE' then
    update events set going_count = greatest(going_count - 1, 0) where id = old.event_id;
  end if;
  return null;
end $$;
revoke all on function private.sync_going() from public, anon, authenticated;

drop trigger if exists attendances_going on attendances;
create trigger attendances_going after insert or delete on attendances
  for each row execute function private.sync_going();

drop view if exists event_going;
create view event_going with (security_invoker = on) as
  select id as event_id, going_base + going_count as going from events;
grant select on event_going to anon, authenticated;

-- Wird nur vom Trigger auf auth.users gebraucht
alter function public.handle_new_user() set schema private;
revoke all on function private.handle_new_user() from public, anon, authenticated;

-- Wird in den RLS-Regeln gebraucht, soll aber nicht als API-Aufruf erreichbar sein
alter function public.is_admin() set schema private;
