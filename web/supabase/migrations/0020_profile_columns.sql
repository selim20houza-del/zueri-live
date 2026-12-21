-- Sicherheits-Check 21. Dez. 2026 (Cloudflare Security Audit Skill + Supabase-Advisor):
-- Eingeloggte konnten über die öffentliche API alle Spalten ihres eigenen Profils ändern
-- (Name, Instagram, Einladungs-Code) und damit die Prüfungen der App umgehen
-- (Name max. 30 Zeichen, gültiger Instagram-Name, zufälliger Code).
-- Die App selbst ändert im Browser nur «prefs»; alles andere läuft über den Server (geheimer Schlüssel).
-- Darum darf die öffentliche API nur noch «prefs» ändern. Die Policy «update own profile» bleibt.

revoke update on table public.profiles from anon, authenticated;
grant update (prefs) on table public.profiles to authenticated;
