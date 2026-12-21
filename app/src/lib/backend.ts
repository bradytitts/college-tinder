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

export async function saveMyProfile(me: MyProfile): Promise<void> {
  const id = await ensureUser();
  const isDorm = me.housing === 'dorm';
  const { error } = await db().from('profiles').upsert({
    id,
    data: publicProfile(me, id),
    housing: me.housing,
    school_key: isDorm ? (me.schoolId ?? (me.schoolName ?? '').trim().toLowerCase()) || null : null,
    term: isDorm && me.term ? termLabel(me.term) : null,
    area: isDorm ? null : me.area ?? null,
    high_school: me.highSchool,
    class_year: me.classYear,
    referred_by: me.referredBy ?? null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  if (me.phone) {
    const { error: e2 } = await db().from('private_contact').upsert({ user_id: id, phone: me.phone });
    if (e2) throw e2;
  }
}

const asProfile = (id: string, data: unknown): Profile => ({
  ...(data as Profile),
  id,
  badges: { phone: false, school: false, id: false },
  likesYou: false,
});

/** People in my pool I haven't swiped on yet. */
export async function fetchCandidates(): Promise<Profile[]> {
  const { data, error } = await db().rpc('candidates');
  if (error) throw error;
  return (data ?? []).map((r: { id: string; data: unknown }) => asProfile(r.id, r.data));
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
