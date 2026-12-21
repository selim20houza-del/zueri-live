-- Sicherheits-Check 21. Dez. 2026 (Strix): push_subscribe() nahm jede beliebige Adresse als
-- Push-Empfänger an (ohne Login). Der tägliche Versand hätte dann Anfragen an fremde Server
-- geschickt, und viele langsame Adressen hätten den Versand für alle blockieren können.
-- Neu: nur https-Adressen der bekannten Push-Dienste (Chrome/Android, Firefox, Safari/iPhone, Edge).
-- Gleiche Liste wie in web/src/lib/push-endpoint.ts.

create or replace function private.is_push_endpoint(p text) returns boolean
language sql immutable set search_path = public as $$
  select p is not null and length(p) <= 1000 and p ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'
$$;
revoke all on function private.is_push_endpoint(text) from public, anon, authenticated;

create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_follows text[], p_lang text)
returns void language plpgsql security definer set search_path = public as $$
declare clean text[];
begin
  if not private.is_push_endpoint(p_endpoint) or length(coalesce(p_p256dh, '')) > 200 or length(coalesce(p_auth, '')) > 100 then
    raise exception 'invalid push endpoint';
  end if;
  select coalesce(array_agg(distinct f), '{}') into clean
    from unnest(coalesce(p_follows, '{}')) f
    where f ~ '^(dj|org):[a-z0-9][a-z0-9-]{0,80}$';
  if array_length(clean, 1) > 300 then
    raise exception 'too many follows';
  end if;
  insert into push_subscriptions (endpoint, p256dh, auth, follows, lang)
    values (p_endpoint, p_p256dh, p_auth, clean, case when p_lang = 'en' then 'en' else 'de' end)
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, follows = excluded.follows, lang = excluded.lang;
end $$;
revoke all on function public.push_subscribe(text, text, text, text[], text) from public;
grant execute on function public.push_subscribe(text, text, text, text[], text) to anon, authenticated;

-- Bereits gespeicherte ungültige Adressen entfernen (am 21. Dez. gab es keine)
delete from push_subscriptions where not private.is_push_endpoint(endpoint);
