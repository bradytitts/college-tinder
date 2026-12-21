import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Agreement } from '../data/agreement';
import { Claim } from '../data/checklist';
import { OPEN_GROUPS, OpenGroup } from '../data/groups';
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
  myId: string; // my user id on the server
  classBoard: live.BoardRow[] | null; // my class year: where everyone's going, invites
  liveOpenGroups: live.LiveOpenGroup[];
  groupInvites: live.GroupInvite[]; // groups that invited me
  groupRequests: Profile[]; // people asking to join my group
  groupPeople: Profile[]; // everyone in groups I can see, so their names and answers show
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
  myId: '',
  classBoard: null,
  liveOpenGroups: [],
  groupInvites: [],
  groupRequests: [],
  groupPeople: [],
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
  /** Who shows up in the swipe deck (before the pool filter). */
  deckProfiles: Profile[];
  /** Groups looking for people that I could join. */
  openGroups: OpenGroup[];
  answerGroupInvite: (groupId: string, accept: boolean) => void;
  answerGroupRequest: (profileId: string, accept: boolean) => void;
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

  // ---------- Live mode (real users, see backend.ts) ----------
  // Upload my profile, then keep everything fresh: chats, groups and agreements
  // every 8 seconds; the deck, class board, open groups and subleases every minute.
  const ref = useRef(state);
  ref.current = state;
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const fail = (e: unknown) => {
    console.warn('ROOMIE server:', e);
    setOffline(true);
  };

  const syncFast = async () => {
    const myId = ref.current.myId || (await live.myUserId());
    const { matches, messages } = await live.fetchMatchesAndMessages();
    const matchIds = Object.fromEntries(matches.map((m) => [m.profile.id, m.matchId]));
    // Matches and chats come first; the extras below never stop them from showing.
    const { group, invites } = await soft(live.fetchMyGroup(), { group: null, invites: [] });
    const agreementIds = [...matches.map((m) => `m:${m.matchId}`), ...(group ? [`g:${group.id}`] : [])];
    const [checklists, agreements] = await Promise.all([soft(live.fetchChecklists(matchIds, myId), {}), soft(live.fetchAgreements(agreementIds, myId), {})]);
    const names = Object.fromEntries((group?.members ?? []).map((p) => [p.id, p.name]));
    const groupMsgs = group ? await soft(live.fetchGroupMessages(group.id, myId, names), null) : null;
    setOffline(false);
    setState((s) => {
      const known = new Set(s.matches);
      const fresh = matches.map((m) => m.profile.id).filter((id) => !known.has(id));
      // Agreements: keep my local copy while I'm editing (it's newer than the server's).
      const nextAgreements = { ...s.agreements };
      for (const m of matches) {
        const srv = agreements[`m:${m.matchId}`];
        if (srv && saveTimers.current[m.profile.id] === undefined) nextAgreements[m.profile.id] = srv;
      }
      if (group) {
        const key = `g:${group.id}`;
        const srv = agreements[key];
        if (srv && saveTimers.current[key] === undefined) nextAgreements[key] = srv;
      }
      return {
        ...s,
        myId,
        liveMatched: matches.map((m) => m.profile),
        matchIds,
        matches: matches.map((m) => m.profile.id),
        messages: { ...s.messages, ...messages, ...(group && groupMsgs ? { [`g:${group.id}`]: groupMsgs } : {}) },
        // Someone liked me back since the last check.
        newMatch: s.newMatch ?? fresh[0] ?? null,
        checklists: { ...s.checklists, ...checklists },
        agreements: nextAgreements,
        group: group
          ? {
              id: group.id, name: group.name, size: group.size, housing: group.housing, open: group.open, createdAt: group.createdAt,
              members: group.members.map((p) => p.id), invited: group.invited.map((p) => p.id),
            }
          : null,
        groupInvites: invites,
        groupRequests: group?.requests ?? [],
        groupPeople: dedupe([
          ...(group ? [...group.members, ...group.invited, ...group.requests] : []),
          ...invites.flatMap((i) => i.members),
          ...s.liveOpenGroups.flatMap((g) => g.members),
        ]),
      };
    });
  };

  const syncSlow = async () => {
    const myId = ref.current.myId || (await live.myUserId());
    const [deck, board, referrals, open, subs] = await Promise.all([
      live.fetchCandidates(),
      soft(live.fetchClassBoard(), ref.current.classBoard),
      soft(live.fetchReferrals(), ref.current.referrals),
      soft(live.fetchOpenGroups(), ref.current.liveOpenGroups),
      soft(live.fetchSubleases(myId), ref.current.subleases),
    ]);
    setOffline(false);
    setState((s) => {
      // Every 3 friends who join with my code = 1 free month of Roomie+, starting when the 3rd joined.
      const months = Math.min(MAX_FREE_MONTHS, Math.floor(referrals.length / INVITES_PER_REWARD));
      const freePlusUntil = months > 0 ? referrals[INVITES_PER_REWARD - 1].at + months * MONTH_MS : 0;
      return {
        ...s,
        liveDeck: deck,
        classBoard: board,
        referrals,
        freePlusUntil,
        liveOpenGroups: open,
        joinRequests: open.filter((g) => g.requested).map((g) => g.id),
        subleases: subs,
        groupPeople: dedupe([...s.groupPeople, ...open.flatMap((g) => g.members)]),
      };
    });
  };

  const meJson = state.me ? JSON.stringify(state.me) : '';
  useEffect(() => {
    if (!live.LIVE || !loaded || !meJson) return;
    let stopped = false;
    const run = (f: () => Promise<void>) => () => {
      if (!stopped) f().catch(fail);
    };
    const me: MyProfile = JSON.parse(meJson);
    live
      .saveMyProfile(me, inviteCode(me))
      .then(() => Promise.all([syncSlow(), syncFast()]))
      .catch(fail);
    const fast = setInterval(run(syncFast), 8_000);
    const slow = setInterval(run(syncSlow), 60_000);
    return () => {
      stopped = true;
      clearInterval(fast);
      clearInterval(slow);
    };
  }, [loaded, meJson]);

  /** Runs a server change, then refreshes. */
  const act = (f: () => Promise<unknown>, after: 'fast' | 'slow' | 'both' = 'fast') =>
    f()
      .then(async () => {
        if (after !== 'slow') await syncFast();
        if (after !== 'fast') await syncSlow();
      })
      .catch(fail);

  /** Server id of an agreement: match chats use the other person's id as the key, groups 'g:<id>'. */
  const agreementServerId = (key: string) => (key.startsWith('g:') ? key : ref.current.matchIds[key] ? `m:${ref.current.matchIds[key]}` : null);
  const saveAgreementSoon = (key: string) => {
    const id = agreementServerId(key);
    if (!live.LIVE || !id) return;
    clearTimeout(saveTimers.current[key]);
    saveTimers.current[key] = setTimeout(() => {
      const a = ref.current.agreements[key];
      if (a) live.saveAgreement(id, a).catch(fail).finally(() => delete saveTimers.current[key]);
      else delete saveTimers.current[key];
    }, 700);
  };

  const store = useMemo<Store>(() => {
    const count = state.swipeDay === today() ? state.swipeCount : 0;
    const premium = state.premium || state.freePlusUntil > Date.now();
    const swipesLeft = premium ? Infinity : Math.max(0, FREE_SWIPES_PER_DAY - count);
    // Live: real people only. Demo: made-up sample profiles.
    const allProfiles = live.LIVE
      ? dedupe([...state.liveMatched, ...state.groupPeople, ...state.liveDeck.filter((p) => !state.matchIds[p.id])])
      : [...DEMO_PROFILES, ...samplesFor(state.me)];
    const deckProfiles = live.LIVE ? state.liveDeck.filter((p) => !state.matchIds[p.id]) : allProfiles;
    const openGroups: OpenGroup[] = live.LIVE
      ? state.liveOpenGroups.map((g) => ({ id: g.id, name: g.name, size: g.size, members: g.members.map((p) => p.id), housing: g.housing, blurb: '' }))
      : OPEN_GROUPS;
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
        // Live: referrals come from the server when friends sign up with my code.
        void (!live.LIVE &&
        setState((s) => {
          const referrals = [...s.referrals, { name, at: Date.now() }];
          const earnedBefore = Math.min(MAX_FREE_MONTHS, Math.floor(s.referrals.length / INVITES_PER_REWARD));
          const earnedNow = Math.min(MAX_FREE_MONTHS, Math.floor(referrals.length / INVITES_PER_REWARD));
          const freePlusUntil = earnedNow > earnedBefore ? Math.max(Date.now(), s.freePlusUntil) + MONTH_MS : s.freePlusUntil;
          return { ...s, referrals, freePlusUntil };
        })),
      setBoardPrefs: (p) => setState((s) => (s.me ? { ...s, me: { ...s.me, ...p } } : s)),

      // Roommate agreement. Any change clears signatures, so nobody is held
      // to something they didn't sign.
      setAgreementPick: (key, itemId, option) => {
        setState((s) => {
          const a = s.agreements[key] ?? { picks: {}, notes: '', signed: {}, updatedAt: 0 };
          return { ...s, agreements: { ...s.agreements, [key]: { ...a, picks: { ...a.picks, [itemId]: option }, signed: {}, updatedAt: Date.now() } } };
        });
        saveAgreementSoon(key);
      },
      setAgreementNotes: (key, notes) => {
        setState((s) => {
          const a = s.agreements[key] ?? { picks: {}, notes: '', signed: {}, updatedAt: 0 };
          return { ...s, agreements: { ...s.agreements, [key]: { ...a, notes, signed: {}, updatedAt: Date.now() } } };
        });
        saveAgreementSoon(key);
      },
      signAgreement: (key, who) => {
        if (live.LIVE) {
          // Only I can sign for me. Save any pending change first, so I sign the latest version.
          const id = agreementServerId(key);
          if (who !== 'me' || !id) return;
          clearTimeout(saveTimers.current[key]);
          delete saveTimers.current[key];
          const a = ref.current.agreements[key];
          act(() => (a ? live.saveAgreement(id, a) : Promise.resolve()).then(() => live.signAgreement(id)));
          setState((s) => (s.agreements[key] ? { ...s, agreements: { ...s.agreements, [key]: { ...s.agreements[key], signed: { ...s.agreements[key].signed, me: Date.now() } } } } : s));
          return;
        }
        setState((s) => {
          const a = s.agreements[key];
          if (!a) return s;
          let next: State = { ...s, agreements: { ...s.agreements, [key]: { ...a, signed: { ...a.signed, [who]: Date.now() } } } };
          if (who === 'me') next = addMsg(next, key, { from: 'me', text: 'I signed our roommate agreement ✍️', at: Date.now(), kind: 'system' });
          return next;
        });
      },

      // Groups (suites and shared apartments).
      createGroup: ({ name, size, members }) => {
        if (live.LIVE) {
          act(async () => {
            await live.createGroup(name, size);
            for (const id of members) await live.inviteToGroup(id);
          }, 'both');
          return;
        }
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
        });
      },
      // Demo: people who already like you (or matched you) accept right away.
      inviteToGroup: (profileId) => {
        if (live.LIVE) {
          act(() => live.inviteToGroup(profileId));
          setState((s) => (s.group && !s.group.invited.includes(profileId) ? { ...s, group: { ...s.group, invited: [...s.group.invited, profileId] } } : s));
          return 'invited';
        }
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
      requestJoin: (openId) => {
        if (live.LIVE) act(() => live.requestJoin(openId), 'slow');
        setState((s) => (s.joinRequests.includes(openId) ? s : { ...s, joinRequests: [...s.joinRequests, openId] }));
      },
      answerGroupInvite: (groupId, accept) => {
        setState((s) => ({ ...s, groupInvites: s.groupInvites.filter((i) => i.id !== groupId) }));
        act(() => live.answerInvite(groupId, accept), 'both');
      },
      answerGroupRequest: (profileId, accept) => {
        setState((s) => ({ ...s, groupRequests: s.groupRequests.filter((p) => p.id !== profileId) }));
        act(() => live.answerRequest(profileId, accept));
      },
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
      leaveGroup: () => {
        if (live.LIVE) act(() => live.leaveGroup(), 'both');
        setState((s) => ({ ...s, group: null }));
      },
      setGroupOpen: (open) => {
        if (live.LIVE) act(() => live.setGroupOpen(open));
        setState((s) => (s.group ? { ...s, group: { ...s.group, open } } : s));
      },
      loaded,
      profiles: allProfiles.filter((p) => !state.blocked.includes(p.id)),
      swipesLeft,
      myBadges,
      isVerified: myBadges.phone && (myBadges.school || myBadges.id),
      verifyPhone: () => setV({ phone: true }),
      verifySchoolEmail: (email) => setV({ schoolEmail: email, school: true }),
      submitId: () => setV({ id: 'pending' }),
      approveIdDemo: () => setV({ id: 'approved' }),
      setClaim: (matchId, itemId, claim) => {
        const serverMatch = live.LIVE ? state.matchIds[matchId] : undefined;
        if (serverMatch && state.myId) live.saveClaim(serverMatch, itemId, claim, state.myId, matchId).catch(fail);
        setState((s) => ({
          ...s,
          checklists: { ...s.checklists, [matchId]: { ...(s.checklists[matchId] ?? {}), [itemId]: claim } },
        }));
      },
      setRemindersOn: (v) => setState((s) => ({ ...s, remindersOn: v })),
      addLead: (listingId) => setState((s) => ({ ...s, leads: [...s.leads, { listingId, at: Date.now() }] })),
      addSublease: (x) => {
        if (live.LIVE) act(() => live.addSublease(x), 'slow');
        setState((s) => ({ ...s, subleases: [{ ...x, id: `s${Date.now()}`, mine: true }, ...s.subleases] }));
      },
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
        if (matchId) live.sendLiveMessage(matchId, text).catch(fail);
        else if (live.LIVE && id.startsWith('g:')) live.sendGroupMessage(id.slice(2), text).catch(fail);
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
      deckProfiles: deckProfiles.filter((p) => !state.blocked.includes(p.id)),
      openGroups,
    };
  }, [state, loaded, offline]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** Waits for a server call; on failure logs it and uses the fallback. */
function soft<T>(p: Promise<T>, fallback: T): Promise<T> {
  return p.catch((e) => {
    console.warn('ROOMIE server (partial):', e);
    return fallback;
  });
}

function dedupe(list: Profile[]): Profile[] {
  const seen = new Set<string>();
  return list.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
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
