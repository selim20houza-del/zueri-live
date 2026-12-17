-- Digitales Büro: Berichte der KI-Mitarbeiterinnen (Tatjana, Natascha, Valentina, Jasmina, Svetlana)
-- Jede Runde (täglich per Vercel Cron oder per Knopf im Admin-Bereich) schreibt pro Mitarbeiterin eine Zeile.
-- Schreiben nur der Server (geheimer Schlüssel), lesen nur Admins. Berichte älter als 30 Tage löscht die App.

create table if not exists office_rounds (
  id bigint generated always as identity primary key,
  member text not null check (member in ('tatjana', 'natascha', 'valentina', 'jasmina', 'svetlana')),
  ran_at timestamptz not null default now(),
  trigger text not null default 'cron' check (trigger in ('cron', 'manual')),
  status text not null check (status in ('ok', 'warn', 'alert')),
  summary text not null,
  items jsonb not null default '[]',
  stats jsonb not null default '{}'
);
create index if not exists office_rounds_member_idx on office_rounds (member, ran_at desc);

alter table office_rounds enable row level security;
drop policy if exists "admin reads office" on office_rounds;
create policy "admin reads office" on office_rounds for select using (private.is_admin());
