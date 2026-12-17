-- Digitales Büro: «Korb» mit Aufgaben, die die KI-Mitarbeiterinnen dem Gründer hinlegen.
-- Jede Runde legt Aufgaben mit festem Schlüssel (key) hinein, aktualisiert sie oder hakt sie
-- von selbst ab, wenn das Problem weg ist (done_by = 'auto'). Abhaken von Hand: done_by = 'du'.
-- Schreiben: Server (geheimer Schlüssel); Admins dürfen lesen und abhaken.

create table if not exists office_tasks (
  id bigint generated always as identity primary key,
  key text not null unique,
  member text not null check (member in ('tatjana', 'natascha', 'valentina', 'jasmina', 'svetlana')),
  title text not null,
  detail text,
  href text,
  level text not null default 'warn' check (level in ('ok', 'warn', 'alert')),
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  done_at timestamptz,
  done_by text check (done_by in ('du', 'auto'))
);
create index if not exists office_tasks_open_idx on office_tasks (done_at, level, created_at);

alter table office_tasks enable row level security;
drop policy if exists "admin reads tasks" on office_tasks;
create policy "admin reads tasks" on office_tasks for select using (private.is_admin());
drop policy if exists "admin updates tasks" on office_tasks;
create policy "admin updates tasks" on office_tasks for update using (private.is_admin()) with check (private.is_admin());
