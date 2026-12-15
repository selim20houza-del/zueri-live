-- Ticketverkauf und Marketing: Signale, wie voll ein Abend wird.
-- Gesetzt vom Agenten «Tickets & Marketing» (Mi und Fr) oder von Hand.
--   ticket_status  on_sale (normal im Verkauf), selling_fast (Preisstufen gehen weg, z. B. Early Bird weg),
--                  few_left (wenige Tickets / letzte Stufe), sold_out (ausverkauft), door_only (nur Abendkasse)
--   buzz           Stärke des Marketings: 1 kaum beworben, 2 normal, 3 stark (viele Posts, DJs teilen),
--                  4 riesig (Ads, Reels überall, Countdown)
alter table events
  add column if not exists ticket_status text
    check (ticket_status in ('on_sale', 'selling_fast', 'few_left', 'sold_out', 'door_only')),
  add column if not exists buzz smallint check (buzz between 1 and 4),
  add column if not exists signals_checked_at timestamptz;

-- Verlauf jeder Prüfung, damit man sieht, wie schnell ein Abend verkauft (nur für Admins).
create table if not exists event_signals (
  id bigint generated always as identity primary key,
  event_id text not null references events on delete cascade,
  checked_at timestamptz not null default now(),
  ticket_status text check (ticket_status in ('on_sale', 'selling_fast', 'few_left', 'sold_out', 'door_only')),
  ticket_tier text,      -- z. B. «2nd Release CHF 28», «Early Bird ausverkauft»
  ticket_url text,
  buzz smallint check (buzz between 1 and 4),
  ig_posts int,          -- Posts/Reels von Label, Lokal und DJs zum Abend
  ra_interested int,     -- «Interested» auf Resident Advisor, falls sichtbar
  ads boolean,           -- bezahlte Werbung gesehen (z. B. Meta-Werbebibliothek)
  note text,
  source text
);
create index if not exists event_signals_event_idx on event_signals (event_id, checked_at desc);

alter table event_signals enable row level security;
drop policy if exists "admin signals" on event_signals;
-- is_admin() liegt nach der Sicherheits-Migration 0003 im Schema private, vorher in public.
do $$
declare f text := case when to_regprocedure('private.is_admin()') is not null then 'private.is_admin()' else 'public.is_admin()' end;
begin
  execute format('create policy "admin signals" on event_signals for all using (%s) with check (%s)', f, f);
end $$;
