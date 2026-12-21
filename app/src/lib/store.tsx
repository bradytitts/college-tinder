import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Agreement } from '../data/agreement';
import { Claim } from '../data/checklist';
import { OpenGroup } from '../data/groups';
import { Badges, DEMO_PROFILES, Profile, samplesFor } from '../data/demoProfiles';
import { Mode } from './season';
import * as live from './backend';

export const FREE_SWIPES_PER_DAY = 25;
export const PRICE_SUB = '$1.99/month';
export const PRICE_BOOST = '$0.99';
export const PRICE_PARENT = '$4.99';
export const INVITES_PER_REWARD = 3; // friends who join with your code = 1 free month of Roomie+
export const MAX_FREE_MONTHS = 12;
const MONTH_MS = 30 * 24 * 3_600_000;

export type MyProfile = Omit<Profile, 'id' | 'likesYou' | 'badges' | 'instagram'> & {
  phone: string;
  instagram: string;
  referredBy?: string; // invite code of the friend whose story brought them here
  decided?: boolean; // committed to their school (false = still deciding). Missing = committed.
  hideFromBoard?: boolean; // keep me off "Where's everyone going?"
};

export type Referral = { name: string; at: number };

export type Verification = {
  phone: boolean;
  schoolEmail: string;
  school: boolean;
  id: 'none' | 'pending' | 'approved';
};

export type Message = { from: 'me' | 'them'; text: string; at: number; kind?: 'phone' | 'system'; who?: string };

/** A group of 3–6 for a suite or a shared apartment. Messages live under `g:<id>`. */
export type Group = {
  id: string;
  name: string;
  size: number;
  members: string[]; // profile ids (not counting me)
  housing: 'dorm' | 'apartment';
  open: boolean; // listed so others can ask to join
  invited: string[]; // asked to join, no answer yet
  createdAt: number;
};

export const groupKey = (g: { id: string }) => `g:${g.id}`;

type State = {
  me: MyProfile | null;
  swipes: Record<string, 'like' | 'pass'>;
  matches: string[];
  messages: Record<string, Message[]>;
  premium: boolean;
  swipeDay: string;
  swipeCount: number;
  boostedUntil: number;
  modeOverride: Mode | null;
  verification: Verification;
  blocked: string[];
  reports: { id: string; reason: string; at: number }[];
  checklists: Record<string, Record<string, Claim>>; // matchId -> itemId -> who brings it
  remindersOn: boolean;
  leads: { listingId: string; at: number }[]; // apartment "I'm interested" requests
  subleases: Sublease[];
  ambassador: boolean;
  referrals: Referral[]; // friends who signed up with my invite code
  freePlusUntil: number; // Roomie+ earned from invites (ms timestamp)
  agreements: Record<string, Agreement>; // match id or group key -> roommate agreement
  group: Group | null;
  joinRequests: string[]; // open groups I asked to join
  // Live mode (real users through Supabase, see backend.ts):
  liveDeck: Profile[]; // people in my pool I haven't swiped on
  liveMatched: Profile[]; // people I matched with
  matchIds: Record<string, string>; // their profile id -> match id
  newMatch: string | null; // profile id of a match to celebrate on the swipe screen
};

export type Sublease = { id: string; area: string; price: number; from: string; note: string; mine: boolean };

const EMPTY: State = {
  me: null,
  swipes: {},
  matches: [],
  messages: {},
  premium: false,
  swipeDay: '',
  swipeCount: 0,
  boostedUntil: 0,
  modeOverride: null,
  verification: { phone: false, schoolEmail: '', school: false, id: 'none' },
  blocked: [],
  reports: [],
  checklists: {},
  remindersOn: false,
  leads: [],
  subleases: [
    { id: 's1', area: 'Baton Rouge', price: 600, from: '2028-01', note: 'Spring semester, 1 bed in a 4-bed, furnished (sample)', mine: false },
    { id: 's2', area: 'Hammond', price: 500, from: '2028-05', note: 'Summer sublease near campus (sample)', mine: false },
  ],
  ambassador: false,
  referrals: [],
  freePlusUntil: 0,
  agreements: {},
  group: null,
  joinRequests: [],
  liveDeck: [],
  liveMatched: [],
  matchIds: {},
  newMatch: null,
};

const KEY = 'roomie-state-v3';
const today = () => new Date().toISOString().slice(0, 10);

type Store = Omit<State, 'premium'> & {
  /** Roomie+ is on: paid (Stripe) or earned from invites. */
  premium: boolean;
  /** Paid Roomie+ only (what Stripe says). */
  paidPremium: boolean;
  /** Months of Roomie+ earned so far from invites. */
  freeMonthsEarned: number;
  addReferral: (name: string) => void;
  setBoardPrefs: (p: { decided?: boolean; hideFromBoard?: boolean }) => void;
  setAgreementPick: (key: string, itemId: string, option: number) => void;
  setAgreementNotes: (key: string, notes: string) => void;
  signAgreement: (key: string, who: string) => void;
  createGroup: (g: { name: string; size: number; members: string[] }) => void;
  inviteToGroup: (profileId: string) => 'joined' | 'invited';
  requestJoin: (openId: string) => void;
  acceptJoinDemo: (og: OpenGroup) => void;
  leaveGroup: () => void;
  setGroupOpen: (open: boolean) => void;
  loaded: boolean;
  profiles: Profile[];
  swipesLeft: number;
  myBadges: Badges;
  isVerified: boolean;
  verifyPhone: () => void;
  verifySchoolEmail: (email: string) => void;
  submitId: () => void;
  approveIdDemo: () => void;
  blockAndReport: (id: string, reason: string | null) => void;
  setClaim: (matchId: string, itemId: string, claim: Claim) => void;
  setRemindersOn: (v: boolean) => void;
  addLead: (listingId: string) => void;
  addSublease: (s: Omit<Sublease, 'id' | 'mine'>) => void;
  setAmbassador: (v: boolean) => void;
  planNextYear: (area: string) => void;
  saveProfile: (p: MyProfile) => void;
  swipe: (id: string, dir: 'like' | 'pass') => boolean; // returns true on a new match
  sendMessage: (id: string, text: string) => void;
  sharePhone: (id: string) => void;
  setPremium: (v: boolean) => void;
  boost: () => void;
  setModeOverride: (m: Mode | null) => void;
  resetAll: () => void;
  /** True when real users are connected (Supabase). */
  live: boolean;
  /** Live mode: couldn't reach the server on the last try. */
  offline: boolean;
  clearNewMatch: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(state));
  }, [state, loaded]);

  // Live mode: upload my profile, then keep the deck, matches and chats fresh.
  const meJson = state.me ? JSON.stringify(state.me) : '';
  useEffect(() => {
    if (!live.LIVE || !loaded || !meJson) return;
    let stopped = false;
    const ok = () => setOffline(false);
    const fail = (e: unknown) => {
      console.warn('ROOMIE server:', e);
      setOffline(true);
    };
    const syncChats = () =>
      live.fetchMatchesAndMessages().then(({ matches, messages }) => {
        if (stopped) return;
        ok();
        setState((s) => {
          const matchIds = Object.fromEntries(matches.map((m) => [m.profile.id, m.matchId]));
          const known = new Set(s.matches);
          const fresh = matches.map((m) => m.profile.id).filter((id) => !known.has(id));
          return {
            ...s,
            liveMatched: matches.map((m) => m.profile),
            matchIds,
            matches: matches.map((m) => m.profile.id),
            messages: { ...s.messages, ...messages },
            // Someone liked me back since the last check.
            newMatch: s.newMatch ?? fresh[0] ?? null,
          };
        });
      }, fail);
    const syncDeck = () =>
      live.fetchCandidates().then((deck) => {
        if (!stopped) setState((s) => ({ ...s, liveDeck: deck }));
      }, fail);
    live
      .saveMyProfile(JSON.parse(meJson))
      .then(() => Promise.all([syncDeck(), syncChats()]), fail);
    const chats = setInterval(syncChats, 8_000);
    const deck = setInterval(syncDeck, 60_000);
    return () => {
      stopped = true;
      clearInterval(chats);
      clearInterval(deck);
    };
  }, [loaded, meJson]);

  const store = useMemo<Store>(() => {
    const count = state.swipeDay === today() ? state.swipeCount : 0;
    const premium = state.premium || state.freePlusUntil > Date.now();
    const swipesLeft = premium ? Infinity : Math.max(0, FREE_SWIPES_PER_DAY - count);
    // Live: real people only. Demo: made-up sample profiles.
    const allProfiles = live.LIVE ? [...state.liveMatched, ...state.liveDeck.filter((p) => !state.matchIds[p.id])] : [...DEMO_PROFILES, ...samplesFor(state.me)];
    const addMsg = (s: State, id: string, m: Message): State => ({
      ...s,
      messages: { ...s.messages, [id]: [...(s.messages[id] ?? []), m] },
    });

    const v = state.verification;
    const myBadges: Badges = { phone: v.phone, school: v.school, id: v.id === 'approved' };
    const setV = (patch: Partial<Verification>) =>
      setState((s) => ({ ...s, verification: { ...s.verification, ...patch } }));

    return {
      ...state,
      premium,
      paidPremium: state.premium,
      freeMonthsEarned: Math.min(MAX_FREE_MONTHS, Math.floor(state.referrals.length / INVITES_PER_REWARD)),
      // Every 3rd friend who joins with your code adds a free month of Roomie+.
      // With a real backend this runs on the server when the friend signs up.
      addReferral: (name) =>
        setState((s) => {
          const referrals = [...s.referrals, { name, at: Date.now() }];
          const earnedBefore = Math.min(MAX_FREE_MONTHS, Math.floor(s.referrals.length / INVITES_PER_REWARD));
          const earnedNow = Math.min(MAX_FREE_MONTHS, Math.floor(referrals.length / INVITES_PER_REWARD));
          const freePlusUntil = earnedNow > earnedBefore ? Math.max(Date.now(), s.freePlusUntil) + MONTH_MS : s.freePlusUntil;
          return { ...s, referrals, freePlusUntil };
        }),
      setBoardPrefs: (p) => setState((s) => (s.me ? { ...s, me: { ...s.me, ...p } } : s)),

      // Roommate agreement. Any change clears signatures, so nobody is held
      // to something they didn't sign.
      setAgreementPick: (key, itemId, option) =>
        setState((s) => {
          const a = s.agreements[key] ?? { picks: {}, notes: '', signed: {}, updatedAt: 0 };
          return { ...s, agreements: { ...s.agreements, [key]: { ...a, picks: { ...a.picks, [itemId]: option }, signed: {}, updatedAt: Date.now() } } };
        }),
      setAgreementNotes: (key, notes) =>
        setState((s) => {
          const a = s.agreements[key] ?? { picks: {}, notes: '', signed: {}, updatedAt: 0 };
          return { ...s, agreements: { ...s.agreements, [key]: { ...a, notes, signed: {}, updatedAt: Date.now() } } };
        }),
      signAgreement: (key, who) =>
        setState((s) => {
          const a = s.agreements[key];
          if (!a) return s;
          let next: State = { ...s, agreements: { ...s.agreements, [key]: { ...a, signed: { ...a.signed, [who]: Date.now() } } } };
          if (who === 'me') next = addMsg(next, key, { from: 'me', text: 'I signed our roommate agreement ✍️', at: Date.now(), kind: 'system' });
          return next;
        }),

      // Groups (suites and shared apartments).
      createGroup: ({ name, size, members }) =>
        setState((s) => {
          if (!s.me) return s;
          const g: Group = {
            id: `grp${Date.now()}`, name, size, members, housing: s.me.housing, open: members.length + 1 < size, invited: [], createdAt: Date.now(),
          };
          const first = [...DEMO_PROFILES, ...samplesFor(s.me)].find((p) => p.id === members[0]);
          let next: State = { ...s, group: g };
          next = addMsg(next, groupKey(g), { from: 'them', who: 'ROOMIE', text: `${name} is set up. Plan the room, split the list and make your agreement here.`, at: Date.now(), kind: 'system' });
          if (first) next = addMsg(next, groupKey(g), { from: 'them', who: first.name, text: 'Hey everyone 👋 so hyped for this', at: Date.now() + 1 });
          return next;
        }),
      // Demo: people who already like you (or matched you) accept right away.
      inviteToGroup: (profileId) => {
        const p = allProfiles.find((x) => x.id === profileId);
        const accepts = !!p && (p.likesYou || state.matches.includes(profileId));
        setState((s) => {
          if (!s.group || s.group.members.includes(profileId)) return s;
          if (!accepts) return { ...s, group: { ...s.group, invited: [...s.group.invited, profileId] } };
          const members = [...s.group.members, profileId];
          const g = { ...s.group, members, open: s.group.open && members.length + 1 < s.group.size, invited: s.group.invited.filter((x) => x !== profileId) };
          return addMsg({ ...s, group: g }, groupKey(g), { from: 'them', who: p!.name, text: `Thanks for the invite! I’m in 🙌`, at: Date.now(), kind: 'system' });
        });
        return accepts ? 'joined' : 'invited';
      },
      requestJoin: (openId) => setState((s) => (s.joinRequests.includes(openId) ? s : { ...s, joinRequests: [...s.joinRequests, openId] })),
      acceptJoinDemo: (og) =>
        setState((s) => {
          const g: Group = {
            id: og.id, name: og.name.replace(' (sample)', ''), size: og.size, members: og.members, housing: og.housing,
            open: og.members.length + 1 < og.size, invited: [], createdAt: Date.now(),
          };
          const host = DEMO_PROFILES.find((p) => p.id === og.members[0]);
          return addMsg(
            { ...s, group: g, joinRequests: s.joinRequests.filter((x) => x !== og.id) },
            groupKey(g),
            { from: 'them', who: host?.name ?? 'ROOMIE', text: `Welcome to the group! 🎉`, at: Date.now(), kind: 'system' },
          );
        }),
      leaveGroup: () => setState((s) => ({ ...s, group: null })),
      setGroupOpen: (open) => setState((s) => (s.group ? { ...s, group: { ...s.group, open } } : s)),
      loaded,
      profiles: allProfiles.filter((p) => !state.blocked.includes(p.id)),
      swipesLeft,
      myBadges,
      isVerified: myBadges.phone && (myBadges.school || myBadges.id),
      verifyPhone: () => setV({ phone: true }),
      verifySchoolEmail: (email) => setV({ schoolEmail: email, school: true }),
      submitId: () => setV({ id: 'pending' }),
      approveIdDemo: () => setV({ id: 'approved' }),
      setClaim: (matchId, itemId, claim) =>
        setState((s) => ({
          ...s,
          checklists: { ...s.checklists, [matchId]: { ...(s.checklists[matchId] ?? {}), [itemId]: claim } },
        })),
      setRemindersOn: (v) => setState((s) => ({ ...s, remindersOn: v })),
      addLead: (listingId) => setState((s) => ({ ...s, leads: [...s.leads, { listingId, at: Date.now() }] })),
      addSublease: (x) =>
        setState((s) => ({ ...s, subleases: [{ ...x, id: `s${Date.now()}`, mine: true }, ...s.subleases] })),
      setAmbassador: (v) => setState((s) => ({ ...s, ambassador: v })),
      // Sophomore-year housing season: look for apartment roommates for next fall.
      planNextYear: (area) =>
        setState((s) => {
          if (!s.me) return s;
          const y = new Date().getFullYear() + (new Date().getMonth() >= 7 ? 1 : 0);
          return {
            ...s,
            me: { ...s.me, housing: 'apartment', area, budget: s.me.budget ?? 700, moveIn: `${y}-08`, term: undefined, dorms: [] },
            modeOverride: 'housing',
          };
        }),
      blockAndReport: (id, reason) => {
        if (live.LIVE) live.blockLive(id, reason).catch((e) => console.warn('ROOMIE block:', e));
        setState((s) => ({
          ...s,
          blocked: [...s.blocked, id],
          matches: s.matches.filter((m) => m !== id),
          reports: reason ? [...s.reports, { id, reason, at: Date.now() }] : s.reports,
        }));
      },
      saveProfile: (p) => setState((s) => ({ ...s, me: p })),
      swipe: (id, dir) => {
        if (live.LIVE) {
          // The server says whether it's a match; the swipe screen shows it when it does.
          setState((s) => {
            const c = s.swipeDay === today() ? s.swipeCount : 0;
            return { ...s, swipes: { ...s.swipes, [id]: dir }, swipeDay: today(), swipeCount: c + 1 };
          });
          live.sendSwipe(id, dir === 'like').then((matchId) => {
            if (!matchId) return;
            setState((s) => {
              const p = s.liveDeck.find((x) => x.id === id);
              return {
                ...s,
                matches: s.matches.includes(id) ? s.matches : [...s.matches, id],
                matchIds: { ...s.matchIds, [id]: matchId },
                liveMatched: p && !s.liveMatched.some((x) => x.id === id) ? [...s.liveMatched, p] : s.liveMatched,
                newMatch: id,
              };
            });
          }, (e) => console.warn('ROOMIE swipe:', e));
          return false;
        }
        const target = allProfiles.find((p) => p.id === id);
        const isMatch = dir === 'like' && !!target?.likesYou && !state.matches.includes(id);
        setState((s) => {
          const c = s.swipeDay === today() ? s.swipeCount : 0;
          let next: State = { ...s, swipes: { ...s.swipes, [id]: dir }, swipeDay: today(), swipeCount: c + 1 };
          if (isMatch) {
            next = { ...next, matches: [...s.matches, id] };
            next = addMsg(next, id, { from: 'them', text: `Hey! Saw we’re both looking at the same dorms 👀`, at: Date.now() });
          }
          return next;
        });
        return isMatch;
      },
      sendMessage: (id, text) => {
        const matchId = live.LIVE ? state.matchIds[id] : undefined;
        if (matchId) live.sendLiveMessage(matchId, text).catch((e) => console.warn('ROOMIE message:', e));
        setState((s) => addMsg(s, id, { from: 'me', text, at: Date.now() }));
      },
      sharePhone: (id) => {
        if (!state.me) return;
        const text = `My number: ${state.me.phone}`;
        const matchId = live.LIVE ? state.matchIds[id] : undefined;
        if (matchId) live.sendLiveMessage(matchId, text, 'phone').catch((e) => console.warn('ROOMIE message:', e));
        setState((s) => addMsg(s, id, { from: 'me', text, at: Date.now(), kind: 'phone' }));
      },
      setPremium: (v) => setState((s) => ({ ...s, premium: v })),
      boost: () => setState((s) => ({ ...s, boostedUntil: Date.now() + 24 * 3_600_000 })),
      setModeOverride: (m) => setState((s) => ({ ...s, modeOverride: m })),
      resetAll: () => {
        if (live.LIVE) live.signOutLive().catch((e) => console.warn('ROOMIE sign out:', e));
        setState(EMPTY);
      },
      live: live.LIVE,
      offline,
      clearNewMatch: () => setState((s) => ({ ...s, newMatch: null })),
    };
  }, [state, loaded, offline]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

// Personal invite code printed on share cards, e.g. "BRADY27".
export function inviteCode(me: { name: string; classYear: number }): string {
  const letters = me.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) || 'ROOMIE';
  return `${letters}${String(me.classYear).slice(-2)}`;
}
