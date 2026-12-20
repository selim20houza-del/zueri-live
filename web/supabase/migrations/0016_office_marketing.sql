-- Digitales Büro: zwei neue KI-Mitarbeiterinnen
--   mila  Marketing & Social Media (Wochen-Post, Flyer für Posts, Co-Posts mit Labels, Wachstum)
--   zora  Viral & Trends (Events mit Viral-Potenzial und Aufhänger, angesagte Musikrichtungen)
-- Nur die erlaubten Namen in office_rounds und office_tasks erweitern. Ändert keine Daten.

alter table office_rounds drop constraint if exists office_rounds_member_check;
alter table office_rounds add constraint office_rounds_member_check
  check (member in ('tatjana', 'natascha', 'valentina', 'jasmina', 'svetlana', 'mila', 'zora'));

alter table office_tasks drop constraint if exists office_tasks_member_check;
alter table office_tasks add constraint office_tasks_member_check
  check (member in ('tatjana', 'natascha', 'valentina', 'jasmina', 'svetlana', 'mila', 'zora'));
