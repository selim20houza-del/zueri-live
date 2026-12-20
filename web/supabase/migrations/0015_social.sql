-- Freunde und Crews (Gruppen, die zusammen Events planen)
--
-- Zugriff nur über den Server (Server Actions mit dem Secret Key). Die Tabellen haben darum
-- RLS eingeschaltet, aber keine Regeln: über die öffentliche API kommt niemand direkt dran.
-- Der Server prüft bei jeder Aktion, wer eingeloggt ist und ob die Person dazugehört.

-- Name, den Freunde sehen, und persönlicher Einladungs-Code für den Freundes-Link
alter table profiles add column if not exists name text;
alter table profiles drop constraint if exists profiles_name_len;
alter table profiles add constraint profiles_name_len check (name is null or char_length(name) between 2 and 30);
alter table profiles add column if not exists invite_code text unique;

-- Freundschaft wird in beide Richtungen gespeichert (A→B und B→A)
create table if not exists friendships (
  user_id uuid not null references auth.users on delete cascade,
  friend_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);
create index if not exists friendships_friend_idx on friendships (friend_id);

create table if not exists crews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists crew_members (
  crew_id uuid not null references crews on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (crew_id, user_id)
);
create index if not exists crew_members_user_idx on crew_members (user_id);

-- Ein Event, das eine Crew zusammen plant
create table if not exists crew_plans (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references crews on delete cascade,
  event_id text not null references events on delete cascade,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  unique (crew_id, event_id)
);
create index if not exists crew_plans_event_idx on crew_plans (event_id);

-- Abstimmung: kommst du mit?
create table if not exists crew_votes (
  plan_id uuid not null references crew_plans on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  vote text not null check (vote in ('ja', 'vielleicht', 'nein')),
  updated_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

alter table friendships enable row level security;
alter table crews enable row level security;
alter table crew_members enable row level security;
alter table crew_plans enable row level security;
alter table crew_votes enable row level security;
