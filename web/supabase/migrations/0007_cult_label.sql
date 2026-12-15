-- Kult-Labels: Zugkraft 5 nur für Labels (z. B. Warehouse, Sanapa).
-- Nur damit gibt es die 4. Flamme, und nur an einem Abend, der als «sehr voll» eingeschätzt ist.
-- DJs (artists.pull) bleiben bei 1 bis 4.
alter table organizers drop constraint if exists organizers_pull_check;
alter table organizers add constraint organizers_pull_check check (pull between 1 and 5);
