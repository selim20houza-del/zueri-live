-- Zugkraft eines Labels / Veranstalters fürs Hot-Ranking.
-- 1 = kleine Crowd, 2 = normal, 3 = zieht gut, 4 = sicher voll (z. B. 079me, Addiction)
-- Gilt für alle Events dieses Veranstalters und wirkt, auch wenn ein Event noch keine eigene Einschätzung hat.
alter table organizers
  add column if not exists pull smallint check (pull between 1 and 4);
