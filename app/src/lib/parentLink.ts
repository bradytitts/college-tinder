// Parent Pass link. A student sends their parents a link to a page with
// their deadlines, their roommate's verified badges and compatibility, and
// the dorm shopping list. The info rides in the link after "#", so it never
// reaches a server. It's a snapshot: the student resends the link for
// updates. With a real backend this becomes a live parent login.
//
// Shared: first names, schools, plans, verified badges, compatibility, the
// shopping list. Never: phone numbers, Instagram, chats.
import { Claim } from '../data/checklist';
import { Badges, Profile } from '../data/demoProfiles';
import { QUIZ } from '../data/quiz';
import { Path } from '../data/schools';
import { compatibility } from './compat';
import { INVITE_BASE_URL } from './invite';
import { MyProfile } from './store';
import { Term } from './season';

export type ParentRoommate = {
  name: string;
  schoolId?: string;
  badges: Badges;
  score: number;
  same: string[]; // quiz topics they answered the same
  differ: string[]; // topics worth talking about
};

export type ParentSnapshot = {
  v: 1;
  name: string;
  highSchool: string;
  classYear: number;
  path: Path;
  schoolId?: string;
  schoolName?: string;
  housing: 'dorm' | 'apartment';
  term?: Term;
  dorms: string[];
  area?: string;
  budget?: number;
  moveIn?: string;
  badges: Badges;
  roommates: ParentRoommate[];
  list?: { roommate: string; claims: Record<string, Claim> };
  at: number;
};

const TOPIC: Record<string, string> = {
  sleep: 'Bedtime', wake: 'Wake-up time', clean: 'Cleanliness', guests: 'Friends over', overnight: 'Overnight guests',
  noise: 'Noise', study: 'Where they study', temp: 'Room temperature', social: 'Weekends', share: 'Sharing stuff',
};

export function buildSnapshot(
  me: MyProfile,
  badges: Badges,
  matches: Profile[],
  checklists: Record<string, Record<string, Claim>>,
): ParentSnapshot {
  const roommates = matches.slice(0, 3).map((p) => {
    const same: string[] = [];
    const differ: string[] = [];
    for (const q of QUIZ) {
      const a = me.answers[q.id];
      const b = p.answers[q.id];
      if (a === undefined || b === undefined) continue;
      if (a === b) same.push(TOPIC[q.id]);
      else if (Math.abs(a - b) >= 2) differ.push(TOPIC[q.id]);
    }
    return { name: p.name, schoolId: p.schoolId, badges: p.badges, score: compatibility(me.answers, p.answers), same, differ };
  });
  const withList = matches.find((p) => checklists[p.id] && Object.keys(checklists[p.id]).length > 0);
  return {
    v: 1,
    name: me.name,
    highSchool: me.highSchool,
    classYear: me.classYear,
    path: me.path,
    schoolId: me.schoolId,
    schoolName: me.schoolName,
    housing: me.housing,
    term: me.term,
    dorms: me.dorms,
    area: me.area,
    budget: me.budget,
    moveIn: me.moveIn,
    badges,
    roommates,
    list: withList ? { roommate: withList.name, claims: checklists[withList.id] } : undefined,
    at: Date.now(),
  };
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function parentLink(snap: ParentSnapshot): string {
  return `${INVITE_BASE_URL}/parent#d=${toBase64Url(JSON.stringify(snap))}`;
}

export function readSnapshot(hash: string): ParentSnapshot | null {
  const m = hash.match(/[#&]d=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const s = JSON.parse(fromBase64Url(m[1]));
    return s && s.v === 1 && typeof s.name === 'string' ? (s as ParentSnapshot) : null;
  } catch {
    return null;
  }
}
