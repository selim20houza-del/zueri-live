-- Reels automatisch auf Instagram posten (21. Dez. 2026)
--
-- Gepostet wird nur, was Selim freigegeben hat (freigabe = 'ok'), Status 'fertig', Format 'reel'
-- mit Video-Link. Ablauf: web/src/lib/instagram/autopost.ts, Aufruf alle 15 Minuten (web/vercel.json).
-- Der Instagram-Schlüssel liegt verschlüsselt im Supabase Vault, nie in einer Tabelle oder im Code.

alter table marketing_posts add column if not exists ki_label boolean not null default false;
alter table marketing_posts add column if not exists ig_container_id text;
alter table marketing_posts add column if not exists ig_media_id text;
-- Sperre: ein Lauf arbeitet gerade an diesem Post (verfällt nach 6 Minuten)
alter table marketing_posts add column if not exists auto_claimed_at timestamptz;
-- Gesetzt, unmittelbar bevor «veröffentlichen» an Instagram geht (gegen doppelte Posts)
alter table marketing_posts add column if not exists auto_publish_at timestamptz;
alter table marketing_posts add column if not exists auto_tries smallint not null default 0;
alter table marketing_posts add column if not exists auto_error text;

-- Reels mit KI-Szenen (21. Dez.) bekommen auf Instagram das KI-Label
update marketing_posts set ki_label = true where file_url like '%/marketing/reels/r__.mp4';

-- Verbindung zu Instagram (eine Zeile, ohne Schlüssel)
create table if not exists instagram_connection (
  id boolean primary key default true check (id),
  username text not null,
  ig_user_id text not null,
  expires_at timestamptz not null,
  refreshed_at timestamptz not null default now(),
  last_error text
);
alter table instagram_connection enable row level security;
drop policy if exists "admin reads instagram connection" on instagram_connection;
create policy "admin reads instagram connection" on instagram_connection for select using (private.is_admin());
revoke all on instagram_connection from anon, authenticated;
grant select on instagram_connection to authenticated;
grant all on instagram_connection to service_role;

-- Schlüssel lesen und speichern: nur der Server (service_role)
create or replace function instagram_token_get() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'instagram_token'
$$;
create or replace function instagram_token_set(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if coalesce(length(p_token), 0) < 20 then raise exception 'token missing'; end if;
  select id into v_id from vault.secrets where name = 'instagram_token';
  if v_id is null then
    perform vault.create_secret(p_token, 'instagram_token', 'Instagram: Reels automatisch posten');
  else
    perform vault.update_secret(v_id, p_token);
  end if;
end $$;
create or replace function instagram_token_delete() returns void
language sql security definer set search_path = '' as $$
  delete from vault.secrets where name = 'instagram_token'
$$;
revoke all on function instagram_token_get() from public, anon, authenticated;
revoke all on function instagram_token_set(text) from public, anon, authenticated;
revoke all on function instagram_token_delete() from public, anon, authenticated;
grant execute on function instagram_token_get() to service_role;
grant execute on function instagram_token_set(text) to service_role;
grant execute on function instagram_token_delete() to service_role;
