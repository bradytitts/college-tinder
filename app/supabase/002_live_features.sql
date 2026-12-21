-- ROOMIE update 2: class board, invites, "who liked you", groups, roommate
-- agreements, the shared dorm checklist and subleases on real data.
-- Run once, after schema.sql (SQL Editor → New query → paste → Run).

-- ---------------------------------------------------------------------------
-- Profiles: invite code and class board settings.
alter table profiles
  add column if not exists invite_code text,
  add column if not exists decided boolean not null default true,
  add column if not exists hide_from_board boolean not null default false;
create index if not exists profiles_referred_by on profiles (referred_by);
create index if not exists profiles_class_year on profiles (class_year);

-- Swipe deck, now also saying whether they already liked me (Roomie+ "who liked you").
drop function if exists candidates();
create function candidates() returns table (id uuid, data jsonb, likes_me boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.data,
    exists (select 1 from swipes s where s.swiper = p.id and s.target = me.id and s.liked)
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

-- "Where's everyone going?" and the invite leaderboard for my class year.
-- First names only. People who hid themselves are left out.
create function class_board() returns table (name text, high_school text, headed_to text, school_name text, is_me boolean, invites int)
language sql stable security definer set search_path = public as $$
  select p.data->>'name', p.high_school,
    case
      when p.data->>'path' = 'working' then 'working'
      when not p.decided then 'deciding'
      else coalesce(p.data->>'schoolId', lower(trim(p.data->>'schoolName')), 'deciding')
    end,
    p.data->>'schoolName',
    p.id = me.id,
    (select count(*) from profiles r where p.invite_code is not null and r.referred_by = p.invite_code and r.id <> p.id)::int
  from profiles me
  join profiles p on p.class_year = me.class_year and (p.id = me.id or not p.hide_from_board)
  where me.id = auth.uid()
  limit 5000;
$$;

-- Friends who signed up with my invite code.
create function my_referrals() returns table (name text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.data->>'name', r.created_at
  from profiles me join profiles r on r.referred_by = me.invite_code and r.id <> me.id
  where me.id = auth.uid() and me.invite_code is not null
  order by r.created_at;
$$;

-- ---------------------------------------------------------------------------
-- Dorm checklist: who's bringing what, shared by two matched roommates.
-- kind 'one' = claimed_by brings it, 'both' = each brings one, 'skip' = nobody.
drop table if exists checklist_claims;
create table checklist_claims (
  match_id uuid references matches on delete cascade,
  item_id text not null,
  kind text not null check (kind in ('one', 'both', 'skip')),
  claimed_by uuid references profiles on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (match_id, item_id)
);
alter table checklist_claims enable row level security;
create policy "roommates edit their checklist" on checklist_claims for all
  using (exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b)))
  with check (exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.user_a, m.user_b)));
grant select, insert, update, delete on checklist_claims to authenticated;

-- ---------------------------------------------------------------------------
-- Groups (suites and shared apartments, 3–6 people). One group per person.
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 60),
  size int not null check (size between 3 and 6),
  housing text not null,
  school_key text,
  term text,
  area text,
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create table group_members (
  group_id uuid references groups on delete cascade,
  user_id uuid unique references profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table group_invites (
  group_id uuid references groups on delete cascade,
  user_id uuid references profiles on delete cascade,
  invited_by uuid references profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table group_requests (
  group_id uuid references groups on delete cascade,
  user_id uuid references profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create table group_messages (
  id bigint generated always as identity primary key,
  group_id uuid references groups on delete cascade,
  sender uuid references profiles on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index group_messages_by_group on group_messages (group_id, id);

alter table groups enable row level security;
alter table group_members enable row level security;
alter table group_invites enable row level security;
alter table group_requests enable row level security;
alter table group_messages enable row level security;

create function my_group_id() returns uuid language sql stable security definer set search_path = public as $$
  select group_id from group_members where user_id = auth.uid();
$$;

-- Group chat: members only. Everything else goes through the functions below.
create policy "read group chat" on group_messages for select using (group_id = my_group_id());
create policy "send in group chat" on group_messages for insert with check (sender = auth.uid() and group_id = my_group_id());
grant select, insert on group_messages to authenticated;

-- People in the same pool as me (same school + semester, or same apartment area).
create function same_pool(g groups, p profiles) returns boolean language sql stable as $$
  select g.housing = p.housing and (
    (g.housing = 'dorm' and g.school_key = p.school_key and g.term = p.term)
    or (g.housing = 'apartment' and g.area = p.area));
$$;

create function people_json(ids uuid[]) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'data', p.data)), '[]'::jsonb) from profiles p where p.id = any(ids);
$$;

create function create_group(group_name text, group_size int) returns uuid
language plpgsql security definer set search_path = public as $$
declare me profiles; gid uuid;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null then raise exception 'Make your profile first'; end if;
  if my_group_id() is not null then raise exception 'You are already in a group'; end if;
  insert into groups (name, size, housing, school_key, term, area)
  values (group_name, group_size, me.housing, me.school_key, me.term, me.area) returning id into gid;
  insert into group_members (group_id, user_id) values (gid, me.id);
  delete from group_requests where user_id = me.id;
  delete from group_invites where user_id = me.id;
  return gid;
end $$;

create function invite_to_group(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid := my_group_id();
begin
  if gid is null then raise exception 'Not in a group'; end if;
  if is_blocked(auth.uid(), target) then return; end if;
  if exists (select 1 from group_members where user_id = target) then return; end if;
  insert into group_invites (group_id, user_id, invited_by) values (gid, target, auth.uid()) on conflict do nothing;
end $$;

-- Adds someone to a group if there's room. Clears their other invites and requests.
create function add_member(gid uuid, uid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  select * into g from groups where id = gid for update;
  if g.id is null or exists (select 1 from group_members where user_id = uid) then return false; end if;
  if (select count(*) from group_members where group_id = gid) >= g.size then return false; end if;
  insert into group_members (group_id, user_id) values (gid, uid);
  delete from group_invites where user_id = uid;
  delete from group_requests where user_id = uid;
  if (select count(*) from group_members where group_id = gid) >= g.size then
    update groups set open = false where id = gid;
  end if;
  return true;
end $$;

create function answer_invite(gid uuid, accept boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from group_invites where group_id = gid and user_id = auth.uid()) then return false; end if;
  if not accept then delete from group_invites where group_id = gid and user_id = auth.uid(); return false; end if;
  return add_member(gid, auth.uid());
end $$;

create function request_join(gid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g groups; me profiles;
begin
  select * into g from groups where id = gid;
  select * into me from profiles where id = auth.uid();
  if g.id is null or me.id is null or not g.open or not same_pool(g, me) or my_group_id() is not null then
    raise exception 'You can''t join this group';
  end if;
  insert into group_requests (group_id, user_id) values (gid, me.id) on conflict do nothing;
end $$;

create function answer_request(uid uuid, accept boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare gid uuid := my_group_id();
begin
  if gid is null or not exists (select 1 from group_requests where group_id = gid and user_id = uid) then return false; end if;
  if not accept then delete from group_requests where group_id = gid and user_id = uid; return false; end if;
  return add_member(gid, uid);
end $$;

create function leave_group() returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid := my_group_id();
begin
  if gid is null then return; end if;
  delete from group_members where user_id = auth.uid();
  if not exists (select 1 from group_members where group_id = gid) then
    delete from groups where id = gid;
  else
    update groups g set open = true where g.id = gid
      and (select count(*) from group_members where group_id = gid) < g.size;
  end if;
end $$;

create function set_group_open(is_open boolean) returns void
language sql security definer set search_path = public as $$
  update groups set open = is_open where id = my_group_id();
$$;

-- My group with members, pending invites and join requests, plus invites sent to me.
create function my_group() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare gid uuid := my_group_id(); g groups; out jsonb;
begin
  out := jsonb_build_object('invites_to_me', (
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'size', x.size,
      'members', people_json(array(select user_id from group_members where group_id = x.id)))), '[]'::jsonb)
    from groups x join group_invites i on i.group_id = x.id and i.user_id = auth.uid()));
  if gid is null then return out || jsonb_build_object('group', null); end if;
  select * into g from groups where id = gid;
  return out || jsonb_build_object('group', jsonb_build_object(
    'id', g.id, 'name', g.name, 'size', g.size, 'housing', g.housing, 'open', g.open, 'created_at', g.created_at,
    'members', people_json(array(select user_id from group_members where group_id = gid and user_id <> auth.uid())),
    'invited', people_json(array(select user_id from group_invites where group_id = gid)),
    'requests', people_json(array(select user_id from group_requests where group_id = gid))));
end $$;

-- Open groups in my pool with room, not including anyone I blocked.
create function open_groups() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id, 'name', g.name, 'size', g.size, 'housing', g.housing,
    'requested', exists (select 1 from group_requests r where r.group_id = g.id and r.user_id = me.id),
    'members', people_json(array(select user_id from group_members where group_id = g.id)))), '[]'::jsonb)
  from profiles me join groups g on g.open and same_pool(g, me)
  where me.id = auth.uid()
    and (select count(*) from group_members m where m.group_id = g.id) < g.size
    and not exists (select 1 from group_members m where m.group_id = g.id and (m.user_id = me.id or is_blocked(me.id, m.user_id)));
$$;

-- ---------------------------------------------------------------------------
-- Roommate agreements, for a match ('m:<match id>') or a group ('g:<group id>').
-- Any change clears the signatures, so nobody is held to something they didn't sign.
create table agreements (
  id text primary key,
  picks jsonb not null default '{}',
  notes text not null default '' check (length(notes) <= 4000),
  signed jsonb not null default '{}',   -- user id -> when they signed (ms)
  updated_at timestamptz not null default now()
);
alter table agreements enable row level security;

create function in_agreement(agreement_id text) returns boolean language sql stable security definer set search_path = public as $$
  select case
    when agreement_id like 'm:%' then exists (select 1 from matches m where m.id::text = substr(agreement_id, 3)
      and auth.uid() in (m.user_a, m.user_b) and not is_blocked(m.user_a, m.user_b))
    when agreement_id like 'g:%' then my_group_id()::text = substr(agreement_id, 3)
    else false end;
$$;

create policy "read my agreements" on agreements for select using (in_agreement(id));
grant select on agreements to authenticated;

create function save_agreement(agreement_id text, new_picks jsonb, new_notes text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not in_agreement(agreement_id) then raise exception 'Not your agreement'; end if;
  insert into agreements (id, picks, notes, signed, updated_at) values (agreement_id, new_picks, new_notes, '{}', now())
  on conflict (id) do update set picks = excluded.picks, notes = excluded.notes, signed = '{}', updated_at = now();
end $$;

create function sign_agreement(agreement_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not in_agreement(agreement_id) then raise exception 'Not your agreement'; end if;
  insert into agreements (id) values (agreement_id) on conflict do nothing;
  update agreements set signed = signed || jsonb_build_object(auth.uid()::text, (extract(epoch from now()) * 1000)::bigint)
  where id = agreement_id;
end $$;

-- ---------------------------------------------------------------------------
-- Permissions for the functions above: signed-in people only.
revoke execute on function candidates(), class_board(), my_referrals(), my_group_id(), people_json(uuid[]),
  create_group(text, int), invite_to_group(uuid), add_member(uuid, uuid), answer_invite(uuid, boolean),
  request_join(uuid), answer_request(uuid, boolean), leave_group(), set_group_open(boolean), my_group(),
  open_groups(), in_agreement(text), save_agreement(text, jsonb, text), sign_agreement(text) from public, anon;
grant execute on function candidates(), class_board(), my_referrals(), my_group_id(),
  create_group(text, int), invite_to_group(uuid), answer_invite(uuid, boolean),
  request_join(uuid), answer_request(uuid, boolean), leave_group(), set_group_open(boolean), my_group(),
  open_groups(), in_agreement(text), save_agreement(text, jsonb, text), sign_agreement(text) to authenticated;
-- add_member and people_json are only called from inside the functions above.

-- Remove the test accounts made while building this (a made-up school nobody else uses).
delete from profiles where school_key = 'zz roomie test school';
