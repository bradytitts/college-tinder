-- Database for when the app moves from demo data to real users (Supabase / Postgres).
-- Not connected yet: the demo app stores everything on the device.

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text not null,
  birth_year int not null,
  high_school text not null,
  college_id text not null,
  start_term text not null,            -- e.g. 'Fall 2027'
  major text not null,
  dorms text[] not null default '{}',  -- ranked preferences
  bio text not null default '',
  answers jsonb not null default '{}', -- lifestyle quiz
  instagram text,
  verified boolean not null default false,
  premium_until timestamptz,
  boosted_until timestamptz,
  created_at timestamptz not null default now()
);

-- Phone numbers live in their own table so they are never sent with a profile.
create table private_contact (
  user_id uuid primary key references profiles on delete cascade,
  phone text not null
);

create table swipes (
  swiper uuid references profiles on delete cascade,
  target uuid references profiles on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (swiper, target)
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid references profiles on delete cascade,
  user_b uuid references profiles on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b)
);

create table messages (
  id bigint generated always as identity primary key,
  match_id uuid references matches on delete cascade,
  sender uuid references profiles on delete cascade,
  body text not null,
  kind text not null default 'text',   -- 'text' | 'phone'
  created_at timestamptz not null default now()
);

create table reports (
  id bigint generated always as identity primary key,
  reporter uuid references profiles,
  reported uuid references profiles,
  reason text not null,
  created_at timestamptz not null default now()
);

-- Create a match automatically when two people like each other.
create function make_match() returns trigger language plpgsql security definer as $$
begin
  if new.liked and exists (
    select 1 from swipes where swiper = new.target and target = new.swiper and liked
  ) then
    insert into matches (user_a, user_b)
    values (least(new.swiper, new.target), greatest(new.swiper, new.target))
    on conflict do nothing;
  end if;
  return new;
end $$;

create trigger on_swipe after insert on swipes for each row execute function make_match();

-- Row-level security: people only see what they should.
alter table profiles enable row level security;
alter table private_contact enable row level security;
alter table swipes enable row level security;
alter table matches enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;

create policy "read profiles" on profiles for select using (auth.uid() is not null);
create policy "edit own profile" on profiles for all using (id = auth.uid());
create policy "own phone only" on private_contact for all using (user_id = auth.uid());
create policy "own swipes" on swipes for all using (swiper = auth.uid());
create policy "my matches" on matches for select using (auth.uid() in (user_a, user_b));
create policy "read my chats" on messages for select using (
  exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b))
);
create policy "send in my chats" on messages for insert with check (
  sender = auth.uid() and
  exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b))
);
create policy "file reports" on reports for insert with check (reporter = auth.uid());
