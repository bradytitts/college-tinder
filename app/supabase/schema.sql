-- ROOMIE database (Supabase / Postgres). The app uses it when
-- app/src/lib/backend.ts has a Supabase URL and key; otherwise it runs on
-- sample profiles stored on the phone.

-- Paste this whole file into Supabase → SQL Editor → New query → Run, once.

-- One row per person. `data` is the public profile shown on swipe cards
-- (name, age, school, quiz answers, bio...). It never holds a phone number.
-- The other columns are copies used to find who is in whose pool.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 20000),
  housing text not null,               -- 'dorm' | 'apartment'
  school_key text,                     -- dorm: school id, or the typed-in name in lower case
  term text,                           -- dorm: e.g. 'Fall 2027'
  area text,                           -- apartment: e.g. 'Hammond'
  high_school text,
  class_year int,
  referred_by text,                    -- invite code of the friend who brought them
  ambassador boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_dorm_pool on profiles (housing, school_key, term);
create index profiles_apartment_pool on profiles (housing, area);

-- Phone numbers live in their own table, readable only by their owner.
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
  body text not null check (length(body) between 1 and 2000),
  kind text not null default 'text',   -- 'text' | 'phone'
  created_at timestamptz not null default now()
);
create index messages_by_match on messages (match_id, id);

create table reports (
  id bigint generated always as identity primary key,
  reporter uuid references profiles,
  reported uuid references profiles,
  reason text not null,
  created_at timestamptz not null default now()
);

-- Create a match automatically when two people like each other.
create function make_match() returns trigger language plpgsql security definer set search_path = public as $$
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

create trigger on_swipe after insert or update on swipes for each row execute function make_match();

-- True when either person blocked the other.
create function is_blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;

-- Row-level security: people only see what they should.
alter table profiles enable row level security;
alter table private_contact enable row level security;
alter table swipes enable row level security;
alter table matches enable row level security;
alter table messages enable row level security;
alter table reports enable row level security;
alter table id_checks enable row level security;
alter table blocks enable row level security;

-- Nobody can list every profile. Others' profiles come only through
-- candidates() (your pool) and my_matches() below.
create policy "own profile" on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own phone only" on private_contact for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own swipes" on swipes for select using (swiper = auth.uid());
create policy "my matches" on matches for select using (auth.uid() in (user_a, user_b));
create policy "read my chats" on messages for select using (
  exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b))
);
create policy "send in my chats" on messages for insert with check (
  sender = auth.uid() and
  exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b)
          and not is_blocked(m.user_a, m.user_b))
);
create policy "file reports" on reports for insert with check (reporter = auth.uid());
create policy "submit own id check" on id_checks for insert with check (user_id = auth.uid());
create policy "own blocks" on blocks for all using (blocker = auth.uid()) with check (blocker = auth.uid());

-- Your swipe deck: same school and semester (dorms) or same area (apartments),
-- not already swiped, nobody blocked. Budget and move-in are checked in the app.
create function candidates() returns table (id uuid, data jsonb) language sql stable security definer set search_path = public as $$
  select p.id, p.data
  from profiles me
  join profiles p on p.id <> me.id and p.housing = me.housing
   and (
     (me.housing = 'dorm' and p.school_key = me.school_key and p.term = me.term)
     or (me.housing = 'apartment' and p.area = me.area)
   )
  where me.id = auth.uid()
    and not exists (select 1 from swipes s where s.swiper = me.id and s.target = p.id)
    and not is_blocked(me.id, p.id)
  order by p.updated_at desc
  limit 300;
$$;

-- Swipe on someone. Returns the match id when it's a match, otherwise null.
create function swipe(target_id uuid, like_them boolean) returns uuid language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  if auth.uid() is null or target_id = auth.uid() then return null; end if;
  insert into swipes (swiper, target, liked) values (auth.uid(), target_id, like_them)
  on conflict (swiper, target) do update set liked = excluded.liked;
  if not like_them then return null; end if;
  select m.id into mid from matches m
  where m.user_a = least(auth.uid(), target_id) and m.user_b = greatest(auth.uid(), target_id);
  return mid;
end $$;

-- Your matches with the other person's profile (not blocked).
create function my_matches() returns table (match_id uuid, other_id uuid, data jsonb, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, p.id, p.data, m.created_at
  from matches m
  join profiles p on p.id = case when m.user_a = auth.uid() then m.user_b else m.user_a end
  where auth.uid() in (m.user_a, m.user_b) and not is_blocked(m.user_a, m.user_b)
  order by m.created_at;
$$;

-- New Supabase projects don't give the app access to tables by default.
-- Signed-in people get table access here; the row-level security policies
-- above still decide which rows they can see or change.
grant select, insert, update, delete on profiles, private_contact, blocks to authenticated;
grant select on swipes, matches to authenticated;
grant select, insert on messages to authenticated;
grant insert on reports, id_checks to authenticated;

-- Only signed-in people can call these.
revoke execute on function candidates(), swipe(uuid, boolean), my_matches(), is_blocked(uuid, uuid) from public, anon;
grant execute on function candidates(), swipe(uuid, boolean), my_matches(), is_blocked(uuid, uuid) to authenticated;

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
grant select, insert, update, delete on checklist_claims to authenticated;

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
grant select on sponsors to authenticated;

create table leads (
  id bigint generated always as identity primary key,
  sponsor_id bigint references sponsors,
  user_id uuid references profiles on delete cascade,
  consented boolean not null,          -- student tapped "Yes, share"
  created_at timestamptz not null default now()
);
alter table leads enable row level security;
create policy "create own leads" on leads for insert with check (user_id = auth.uid() and consented);
grant insert on leads to authenticated;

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
grant select, insert, update, delete on subleases to authenticated;

-- ---------------------------------------------------------------------------
-- Numbers to pitch colleges and private dorms, e.g. "80% of Mandeville
-- seniors going to LSU used ROOMIE". Compare signed_up against each high
-- school's senior class size (ask the school or use public enrollment data).
create view school_stats with (security_invoker = true) as
select
  p.high_school,
  p.class_year,
  coalesce(p.school_key, p.area, 'other') as headed_to,
  count(*) as signed_up,
  count(distinct m.id) as matches,
  count(*) filter (where p.referred_by is not null) as joined_from_invites
from profiles p
left join matches m on p.id in (m.user_a, m.user_b)
group by 1, 2, 3;

-- Which invite codes bring in the most people (ambassador rewards).
-- Both views are for you in the SQL editor: through the app, people only see their own row.
create view top_inviters with (security_invoker = true) as
select referred_by as invite_code, count(*) as friends_joined
from profiles where referred_by is not null
group by 1 order by 2 desc;
