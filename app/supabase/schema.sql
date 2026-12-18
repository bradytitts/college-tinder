-- Database for when the app moves from demo data to real users (Supabase / Postgres).
-- Not connected yet: the demo app stores everything on the device.

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text not null,
  birth_year int not null,
  gender text not null,                -- 'guy' | 'girl' | 'nb'
  room_with text not null default 'same', -- 'same' = same gender only, 'any' = any gender (both people must agree)
  high_school text not null,
  class_year int not null,             -- e.g. 2027
  path text not null,                  -- 'college' | 'community' | 'trade' | 'working'
  school_id text,                      -- listed school, or null
  school_name text,                    -- typed in when not listed
  focus text not null,                 -- major, program or job
  housing text not null,               -- 'dorm' | 'apartment'
  start_term text,                     -- dorm: e.g. 'Fall 2027'
  dorms text[] not null default '{}',  -- dorm: ranked preferences
  area text,                           -- apartment: e.g. 'Hammond'
  budget int,                          -- apartment: max monthly rent per person
  move_in text,                        -- apartment: 'YYYY-MM'
  bio text not null default '',
  answers jsonb not null default '{}', -- lifestyle quiz
  instagram text,
  referred_by text,                    -- invite code of the friend who brought them
  ambassador boolean not null default false,
  phone_verified boolean not null default false,
  school_email_verified boolean not null default false,
  id_status text not null default 'none', -- 'none' | 'pending' | 'approved' | 'rejected'
  premium_until timestamptz,
  boosted_until timestamptz,
  created_at timestamptz not null default now()
);

-- Phone numbers and school emails live in their own table so they are
-- never sent with a profile.
create table private_contact (
  user_id uuid primary key references profiles on delete cascade,
  phone text not null,
  school_email text
);

-- ID check submissions, reviewed by a person. Delete photos after review.
create table id_checks (
  id bigint generated always as identity primary key,
  user_id uuid references profiles on delete cascade,
  id_photo_path text not null,
  selfie_path text not null,
  status text not null default 'pending',
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table blocks (
  blocker uuid references profiles on delete cascade,
  blocked uuid references profiles on delete cascade,
  primary key (blocker, blocked)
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
alter table id_checks enable row level security;
alter table blocks enable row level security;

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
create policy "submit own id check" on id_checks for insert with check (user_id = auth.uid());
create policy "own blocks" on blocks for all using (blocker = auth.uid());
-- Verification flags must only be set by the server (after a code or a
-- review), never by the app. Enforce this with a trigger or by moving the
-- flags to a table users cannot write to.

-- ---------------------------------------------------------------------------
-- Dorm checklist: who's bringing what, shared by two matched roommates.
create table checklist_claims (
  match_id uuid references matches on delete cascade,
  item_id text not null,
  claimed_by uuid references profiles on delete cascade, -- null = skipped
  skipped boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (match_id, item_id)
);
alter table checklist_claims enable row level security;
create policy "roommates edit their checklist" on checklist_claims for all using (
  exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b))
);

-- Campus mode revenue: sponsored deals, featured apartments and their leads.
create table sponsors (
  id bigint generated always as identity primary key,
  kind text not null,                  -- 'deal' | 'apartment'
  area text not null,                  -- e.g. 'Baton Rouge'
  name text not null,
  offer text not null,
  code text,
  contact_email text not null,         -- where leads are sent
  monthly_price_cents int,             -- deals: $50–300/month
  price_per_lead_cents int,            -- apartments: $25–100/lead
  active boolean not null default true
);
alter table sponsors enable row level security;
create policy "anyone signed in sees active sponsors" on sponsors for select using (active and auth.uid() is not null);

create table leads (
  id bigint generated always as identity primary key,
  sponsor_id bigint references sponsors,
  user_id uuid references profiles on delete cascade,
  consented boolean not null,          -- student tapped "Yes, share"
  created_at timestamptz not null default now()
);
alter table leads enable row level security;
create policy "create own leads" on leads for insert with check (user_id = auth.uid() and consented);

create table subleases (
  id bigint generated always as identity primary key,
  user_id uuid references profiles on delete cascade,
  area text not null,
  price int not null,
  available_from text not null,        -- 'YYYY-MM'
  note text not null,
  created_at timestamptz not null default now()
);
alter table subleases enable row level security;
create policy "read subleases" on subleases for select using (auth.uid() is not null);
create policy "post own subleases" on subleases for all using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Numbers to pitch colleges and private dorms, e.g. "80% of Mandeville
-- seniors going to LSU used ROOMIE". Compare signed_up against each high
-- school's senior class size (ask the school or use public enrollment data).
create view school_stats as
select
  p.high_school,
  p.class_year,
  coalesce(p.school_id, p.school_name, 'working') as headed_to,
  count(*) as signed_up,
  count(*) filter (where p.phone_verified and (p.school_email_verified or p.id_status = 'approved')) as verified,
  count(distinct m.id) as matches,
  count(*) filter (where p.referred_by is not null) as joined_from_invites
from profiles p
left join matches m on p.id in (m.user_a, m.user_b)
group by 1, 2, 3;

-- Which invite codes bring in the most people (ambassador rewards).
create view top_inviters as
select referred_by as invite_code, count(*) as friends_joined
from profiles where referred_by is not null
group by 1 order by 2 desc;
