-- Flyer hochladen: öffentlicher Bildspeicher «flyers» in Supabase Storage.
-- Hochladen läuft nur über den Server der App (geheimer Schlüssel, prüft Grösse und Bildtyp),
-- deshalb braucht es keine Schreib-Regeln für Besucher. Lesen ist öffentlich (Flyer in der App).
-- Ordner: admin/… (Gründer im Admin-Bereich), einreichungen/… (Veranstalter im Formular).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('flyers', 'flyers', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
