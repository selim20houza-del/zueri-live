-- Freigabe im Marketing-Plan: Selim sagt pro Post «ok» oder «nein».
-- Gepostet wird nur, was freigegeben ist (freigabe = 'ok').
alter table marketing_posts add column if not exists freigabe text not null default 'offen'
  check (freigabe in ('offen', 'ok', 'nein'));
alter table marketing_posts add column if not exists freigabe_at timestamptz;
alter table marketing_posts add column if not exists freigabe_note text;

-- Bestehende Posts aus dem Startplan (vor dieser Migration) gelten als freigegeben.
update marketing_posts set freigabe = 'ok', freigabe_at = now()
  where freigabe = 'offen' and created_at < now() - interval '1 minute';
