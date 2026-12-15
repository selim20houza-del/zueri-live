-- Hot-Ranking: wie voll wird es und welches Publikum kommt typischerweise.
-- Alles optional. Wird von Hand (Admin) oder von der wöchentlichen Event-Suche gesetzt.
--   crowd     erwarteter Andrang: 1 = wenig Leute / entspannt, 2 = gut besucht, 3 = voll, 4 = sehr voll
--   age_from  typisches Publikum ab Alter (z. B. 20)
--   age_to    typisches Publikum bis Alter (z. B. 28)
--   min_age   Einlass ab (z. B. 18), null = keine Altersgrenze bekannt
alter table events
  add column if not exists crowd smallint check (crowd between 1 and 4),
  add column if not exists age_from smallint check (age_from between 10 and 99),
  add column if not exists age_to smallint check (age_to between 10 and 99),
  add column if not exists min_age smallint check (min_age between 0 and 30);

alter table events drop constraint if exists events_age_range;
alter table events add constraint events_age_range check (age_from is null or age_to is null or age_from <= age_to);

-- Wie viele Leute ein Event gemerkt haben (ohne zu zeigen, wer). Fliesst ins Hot-Ranking ein.
-- Gleiches Muster wie going_count (0003): Zähler-Spalte, die ein Trigger pflegt.
alter table events add column if not exists saves_count int not null default 0;
update events e set saves_count = (select count(*) from favorites f where f.event_id = e.id);

create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.sync_saves() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update events set saves_count = saves_count + 1 where id = new.event_id;
  elsif tg_op = 'DELETE' then
    update events set saves_count = greatest(saves_count - 1, 0) where id = old.event_id;
  end if;
  return null;
end $$;
revoke all on function private.sync_saves() from public, anon, authenticated;

drop trigger if exists favorites_saves on favorites;
create trigger favorites_saves after insert or delete on favorites
  for each row execute function private.sync_saves();
