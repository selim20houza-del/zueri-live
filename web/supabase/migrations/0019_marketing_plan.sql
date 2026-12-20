-- Marketing-Plan: welcher Post (Reel, Karussell, Story ...) wann auf welchem Kanal erscheint.
-- Nur Admins dürfen lesen und schreiben (Seite /admin/marketing). Für normale Nutzer unsichtbar.
-- Datei-Links zeigen z. B. auf Google Drive, Dropbox oder den Projektordner; die Dateien selbst liegen nicht in der App.

create table if not exists marketing_posts (
  id bigint generated always as identity primary key,
  post_date date not null,
  post_time time,
  platform text not null default 'instagram' check (platform in ('instagram', 'tiktok', 'whatsapp', 'andere')),
  format text not null default 'reel' check (format in ('reel', 'karussell', 'story', 'post')),
  title text not null,
  caption text,
  file_name text,
  file_url text,
  status text not null default 'geplant' check (status in ('idee', 'geplant', 'fertig', 'gepostet', 'ausgelassen')),
  posted_url text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketing_posts_date_idx on marketing_posts (post_date, post_time);

alter table marketing_posts enable row level security;
drop policy if exists "admin manages marketing" on marketing_posts;
create policy "admin manages marketing" on marketing_posts for all
  using (private.is_admin()) with check (private.is_admin());

-- Startplan vom 20. Dez. 2026 (nur einfügen, wenn die Tabelle noch leer ist)
insert into marketing_posts (post_date, post_time, platform, format, title, file_name, status, note)
select * from (values
  (date '2026-12-21', time '18:00', 'instagram', 'karussell', 'Weihnachtswoche in Zürich', 'marketing/karussell-weihnachtswoche (9 Bilder)', 'fertig', 'Erster Post von @placetobezh'),
  (date '2026-12-22', time '18:00', 'instagram', 'reel', 'Reel Weihnachten', 'marketing/reel-weihnachten.mp4', 'fertig', 'Voice-over: Laura. Auch auf TikTok, sobald das Konto steht.'),
  (date '2026-12-27', time '18:00', 'instagram', 'karussell', 'Silvester in Zürich', 'marketing/karussell-silvester (10 Bilder)', 'fertig', null),
  (date '2026-12-28', time '18:00', 'instagram', 'reel', 'Reel Silvester', 'marketing/reel-silvester.mp4', 'fertig', 'Voice-over: Laura. Auch auf TikTok, sobald das Konto steht.')
) as v(post_date, post_time, platform, format, title, file_name, status, note)
where not exists (select 1 from marketing_posts);
