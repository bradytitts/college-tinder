// Real users through Supabase (database: app/supabase/schema.sql).
//
// When SUPABASE_URL and SUPABASE_KEY are set, sign-up, the swipe deck,
// matches and chat are shared between real people. When they're empty, the
// app runs on sample profiles stored on the phone (demo mode).
//
// The publishable key is meant to be in the app: what people can read or
// change is controlled by the row-level security rules in schema.sql.
// Never put the secret key (sb_secret_...) here.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { Agreement } from '../data/agreement';
import { Claim } from '../data/checklist';
import { Profile } from '../data/demoProfiles';
import { termLabel } from './season';
import type { Message, MyProfile } from './store';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://imhhufmqhoangeazlock.supabase.co';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_Ln8JnT3izl4xNdcuf2Lirg_SrThAe8x';

export const LIVE = !!(SUPABASE_URL && SUPABASE_KEY);

let client: SupabaseClient | null = null;
const db = () => {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: {
        // On the web Supabase uses localStorage; on phones, AsyncStorage.
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
};

/** Signs in without a password (Supabase anonymous sign-in) the first time. Returns the user id. */
export async function ensureUser(): Promise<string> {
  const { data } = await db().auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: d, error } = await db().auth.signInAnonymously();
  if (error || !d.user) throw error ?? new Error('Sign-in failed');
  return d.user.id;
}

/** The public part of my profile: what other people see on my card. No phone number. */
function publicProfile(me: MyProfile, id: string): Profile {
  const { phone: _phone, referredBy: _ref, decided: _d, hideFromBoard: _h, ...rest } = me;
  return {
    ...rest,
    id,
    instagram: me.instagram || undefined,
    // Badges are only shown once verification runs on the server.
    badges: { phone: false, school: false, id: false },
    likesYou: false,
  };
}

export async function saveMyProfile(me: MyProfile, inviteCode: string): Promise<void> {
  const id = await ensureUser();
  const isDorm = me.housing === 'dorm';
  const row = {
    id,
    data: publicProfile(me, id),
    housing: me.housing,
    school_key: isDorm ? (me.schoolId ?? (me.schoolName ?? '').trim().toLowerCase()) || null : null,
    term: isDorm && me.term ? termLabel(me.term) : null,
    area: isDorm ? null : me.area ?? null,
    high_school: me.highSchool,
    class_year: me.classYear,
    referred_by: me.referredBy ?? null,
    invite_code: inviteCode,
    decided: me.decided !== false,
    hide_from_board: !!me.hideFromBoard,
    updated_at: new Date().toISOString(),
  };
  let { error } = await db().from('profiles').upsert(row);
  if (error?.code === 'PGRST204') {
    // The database doesn't have update 2 (002_live_features.sql) yet: save without its columns.
    const { invite_code: _i, decided: _d, hide_from_board: _h, ...basic } = row;
    ({ error } = await db().from('profiles').upsert(basic));
  }
  if (error) throw error;
  if (me.phone) {
    const { error: e2 } = await db().from('private_contact').upsert({ user_id: id, phone: me.phone });
    if (e2) throw e2;
  }
}

const asProfile = (id: string, data: unknown, likesYou = false): Profile => ({
  ...(data as Profile),
  id,
  badges: { phone: false, school: false, id: false },
  likesYou,
});
type Person = { id: string; data: unknown };
const people = (rows: Person[] | null | undefined) => (rows ?? []).map((r) => asProfile(r.id, r.data));

export async function myUserId(): Promise<string> {
  return ensureUser();
}

/** People in my pool I haven't swiped on yet. */
export async function fetchCandidates(): Promise<Profile[]> {
  const { data, error } = await db().rpc('candidates');
  if (error) throw error;
  return (data ?? []).map((r: { id: string; data: unknown; likes_me: boolean }) => asProfile(r.id, r.data, r.likes_me));
}

/** Records a swipe. Returns the match id when it's a match. */
export async function sendSwipe(targetId: string, like: boolean): Promise<string | null> {
  const { data, error } = await db().rpc('swipe', { target_id: targetId, like_them: like });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export type LiveMatch = { matchId: string; profile: Profile };

/** My matches and every message in them, keyed by the other person's id. */
export async function fetchMatchesAndMessages(): Promise<{ matches: LiveMatch[]; messages: Record<string, Message[]> }> {
  const userId = await ensureUser();
  const { data, error } = await db().rpc('my_matches');
  if (error) throw error;
  const matches: LiveMatch[] = (data ?? []).map((r: { match_id: string; other_id: string; data: unknown }) => ({
    matchId: r.match_id,
    profile: asProfile(r.other_id, r.data),
  }));
  const messages: Record<string, Message[]> = {};
  if (matches.length) {
    const byMatch = new Map(matches.map((m) => [m.matchId, m.profile.id]));
    const { data: rows, error: e2 } = await db()
      .from('messages')
      .select('match_id, sender, body, kind, created_at')
      .in('match_id', [...byMatch.keys()])
      .order('id')
      .limit(2000);
    if (e2) throw e2;
    for (const r of rows ?? []) {
      const other = byMatch.get(r.match_id)!;
      (messages[other] ??= []).push({
        from: r.sender === userId ? 'me' : 'them',
        text: r.body,
        at: new Date(r.created_at).getTime(),
        kind: r.kind === 'phone' ? 'phone' : undefined,
      });
    }
  }
  return { matches, messages };
}

export async function sendLiveMessage(matchId: string, body: string, kind: 'text' | 'phone' = 'text'): Promise<void> {
  const sender = await ensureUser();
  const { error } = await db().from('messages').insert({ match_id: matchId, sender, body, kind });
  if (error) throw error;
}

export async function blockLive(otherId: string, reason: string | null): Promise<void> {
  const me = await ensureUser();
  await db().from('blocks').upsert({ blocker: me, blocked: otherId });
  if (reason) await db().from('reports').insert({ reporter: me, reported: otherId, reason });
}

/** Deletes the account and everything in it (profile, swipes, matches, chats). */
export async function signOutLive(): Promise<void> {
  const { data } = await db().auth.getSession();
  if (data.session) await db().from('profiles').delete().eq('id', data.session.user.id);
  await db().auth.signOut();
}

// ---------- Class board and invites ----------

export type BoardRow = { name: string; highSchool: string; headedTo: string; schoolName: string | null; isMe: boolean; invites: number };

export async function fetchClassBoard(): Promise<BoardRow[]> {
  const { data, error } = await db().rpc('class_board');
  if (error) throw error;
  return (data ?? []).map((r: { name: string; high_school: string; headed_to: string; school_name: string | null; is_me: boolean; invites: number }) => ({
    name: r.name, highSchool: r.high_school, headedTo: r.headed_to, schoolName: r.school_name, isMe: r.is_me, invites: r.invites,
  }));
}

export async function fetchReferrals(): Promise<{ name: string; at: number }[]> {
  const { data, error } = await db().rpc('my_referrals');
  if (error) throw error;
  return (data ?? []).map((r: { name: string; joined_at: string }) => ({ name: r.name, at: new Date(r.joined_at).getTime() }));
}

// ---------- Who's bringing what (matched roommates) ----------

type ClaimRow = { match_id: string; item_id: string; kind: 'one' | 'both' | 'skip'; claimed_by: string | null };

/** Checklists keyed by the other person's id, from my point of view. */
export async function fetchChecklists(matchIds: Record<string, string>, myId: string): Promise<Record<string, Record<string, Claim>>> {
  const byMatch = new Map(Object.entries(matchIds).map(([pid, mid]) => [mid, pid]));
  if (!byMatch.size) return {};
  const { data, error } = await db().from('checklist_claims').select('match_id, item_id, kind, claimed_by').in('match_id', [...byMatch.keys()]);
  if (error) throw error;
  const out: Record<string, Record<string, Claim>> = {};
  for (const r of (data ?? []) as ClaimRow[]) {
    const pid = byMatch.get(r.match_id);
    if (!pid) continue;
    (out[pid] ??= {})[r.item_id] = r.kind === 'one' ? (r.claimed_by === myId ? 'me' : 'them') : r.kind;
  }
  return out;
}

export async function saveClaim(matchId: string, itemId: string, claim: Claim, myId: string, otherId: string): Promise<void> {
  const row =
    claim === 'me' || claim === 'them'
      ? { kind: 'one', claimed_by: claim === 'me' ? myId : otherId }
      : { kind: claim, claimed_by: null };
  const { error } = await db().from('checklist_claims').upsert({ match_id: matchId, item_id: itemId, ...row, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// ---------- Roommate agreements ----------
// Server ids: 'm:<match id>' or 'g:<group id>'. Signatures are keyed by user
// id; the app calls me 'me' and everyone else by profile id (the same id).

export async function fetchAgreements(ids: string[], myId: string): Promise<Record<string, Agreement>> {
  if (!ids.length) return {};
  const { data, error } = await db().from('agreements').select('id, picks, notes, signed, updated_at').in('id', ids);
  if (error) throw error;
  const out: Record<string, Agreement> = {};
  for (const r of data ?? []) {
    const signed: Record<string, number> = {};
    for (const [uid, at] of Object.entries(r.signed as Record<string, number>)) signed[uid === myId ? 'me' : uid] = Number(at);
    out[r.id] = { picks: r.picks, notes: r.notes, signed, updatedAt: new Date(r.updated_at).getTime() };
  }
  return out;
}

export async function saveAgreement(id: string, a: Agreement): Promise<void> {
  const { error } = await db().rpc('save_agreement', { agreement_id: id, new_picks: a.picks, new_notes: a.notes });
  if (error) throw error;
}

export async function signAgreement(id: string): Promise<void> {
  const { error } = await db().rpc('sign_agreement', { agreement_id: id });
  if (error) throw error;
}

// ---------- Groups ----------

export type LiveGroup = {
  id: string; name: string; size: number; housing: 'dorm' | 'apartment'; open: boolean; createdAt: number;
  members: Profile[]; invited: Profile[]; requests: Profile[];
};
export type GroupInvite = { id: string; name: string; size: number; members: Profile[] };
export type LiveOpenGroup = { id: string; name: string; size: number; housing: 'dorm' | 'apartment'; requested: boolean; members: Profile[] };

export async function fetchMyGroup(): Promise<{ group: LiveGroup | null; invites: GroupInvite[] }> {
  const { data, error } = await db().rpc('my_group');
  if (error) throw error;
  const g = data?.group;
  return {
    group: g
      ? {
          id: g.id, name: g.name, size: g.size, housing: g.housing, open: g.open, createdAt: new Date(g.created_at).getTime(),
          members: people(g.members), invited: people(g.invited), requests: people(g.requests),
        }
      : null,
    invites: (data?.invites_to_me ?? []).map((i: { id: string; name: string; size: number; members: Person[] }) => ({ ...i, members: people(i.members) })),
  };
}

export async function fetchOpenGroups(): Promise<LiveOpenGroup[]> {
  const { data, error } = await db().rpc('open_groups');
  if (error) throw error;
  return (data ?? []).map((g: { id: string; name: string; size: number; housing: 'dorm' | 'apartment'; requested: boolean; members: Person[] }) => ({ ...g, members: people(g.members) }));
}

const call = async (fn: string, args?: Record<string, unknown>) => {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw error;
  return data;
};
export const createGroup = (name: string, size: number) => call('create_group', { group_name: name, group_size: size }) as Promise<string>;
export const inviteToGroup = (target: string) => call('invite_to_group', { target });
export const answerInvite = (groupId: string, accept: boolean) => call('answer_invite', { gid: groupId, accept }) as Promise<boolean>;
export const requestJoin = (groupId: string) => call('request_join', { gid: groupId });
export const answerRequest = (userId: string, accept: boolean) => call('answer_request', { uid: userId, accept }) as Promise<boolean>;
export const leaveGroup = () => call('leave_group');
export const setGroupOpen = (open: boolean) => call('set_group_open', { is_open: open });

export async function fetchGroupMessages(groupId: string, myId: string, names: Record<string, string>): Promise<Message[]> {
  const { data, error } = await db().from('group_messages').select('sender, body, created_at').eq('group_id', groupId).order('id').limit(2000);
  if (error) throw error;
  return (data ?? []).map((r) => ({
    from: r.sender === myId ? 'me' : 'them',
    who: r.sender === myId ? undefined : names[r.sender] ?? 'Someone who left',
    text: r.body,
    at: new Date(r.created_at).getTime(),
  }));
}

export async function sendGroupMessage(groupId: string, body: string): Promise<void> {
  const sender = await ensureUser();
  const { error } = await db().from('group_messages').insert({ group_id: groupId, sender, body });
  if (error) throw error;
}

// ---------- Subleases ----------

export type LiveSublease = { id: string; area: string; price: number; from: string; note: string; mine: boolean };

export async function fetchSubleases(myId: string): Promise<LiveSublease[]> {
  const { data, error } = await db().from('subleases').select('id, user_id, area, price, available_from, note').order('id', { ascending: false }).limit(500);
  if (error) throw error;
  return (data ?? []).map((r) => ({ id: String(r.id), area: r.area, price: r.price, from: r.available_from, note: r.note, mine: r.user_id === myId }));
}

export async function addSublease(x: { area: string; price: number; from: string; note: string }): Promise<void> {
  const user_id = await ensureUser();
  const { error } = await db().from('subleases').insert({ user_id, area: x.area, price: x.price, available_from: x.from, note: x.note });
  if (error) throw error;
}
