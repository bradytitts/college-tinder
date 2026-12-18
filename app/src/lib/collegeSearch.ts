// Search every US college, community college and trade school.
//
// The list (app/public/colleges.json, ~5,700 schools) comes from the US
// Department of Education's IPEDS directory and is loaded only when someone
// opens the school search. Matching is done on the phone: nicknames ("bama",
// "ole miss"), abbreviations ("UT Austin", "UCF"), typos and city/state all
// work. When nothing fits well, the app can ask the AI helper
// (/api/match-school) to figure out which school was meant.
//
// If a school really isn't in the list (for example a school outside the US),
// the student adds it as a new school. New schools get an id made from the
// name, so the next student who adds the same school lands in the same pool.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { Path } from '../data/schools';
import { INVITE_BASE_URL } from './invite';

export type DirSchool = {
  id: string; // 'lsu' for schools with full dorm info, 'us-<IPEDS id>' for the rest, 'new-<slug>' for added schools
  name: string;
  city: string;
  state: string; // 2-letter code, or a country for added schools
  web: string; // domain, e.g. utexas.edu
  aliases: string;
  level: 1 | 2 | 3; // 1 = 4-year, 2 = 2-year, 3 = trade (under 2 years)
  added?: boolean; // added by a student, not in the government list
};

export type SchoolMatch = DirSchool & { score: number; why?: string };

// IPEDS ids of the schools that already have full dorm and deadline info in
// the app. Picking one of these from search uses the detailed entry.
export const DETAILED_IDS: Record<number, string> = {
  159391: 'lsu',
  160612: 'selu',
  160658: 'ull',
  176017: 'olemiss',
  100751: 'alabama',
  100858: 'auburn',
  176080: 'msstate',
  159647: 'latech',
  160667: 'ntcc',
  158662: 'delgado',
  437103: 'brcc',
};

// Nicknames and short names people actually type -> exact name in the list.
// Add more any time; a name that doesn't match the list is simply ignored.
export const NICKNAMES: Record<string, string> = {
  bama: 'The University of Alabama',
  'roll tide': 'The University of Alabama',
  ua: 'The University of Alabama',
  'ole miss': 'University of Mississippi',
  'miss state': 'Mississippi State University',
  usm: 'University of Southern Mississippi',
  'southern miss': 'University of Southern Mississippi',
  uab: 'University of Alabama at Birmingham',
  'ut austin': 'The University of Texas at Austin',
  ut: 'The University of Texas at Austin',
  'texas a&m': 'Texas A & M University-College Station',
  tamu: 'Texas A & M University-College Station',
  'a&m': 'Texas A & M University-College Station',
  tcu: 'Texas Christian University',
  smu: 'Southern Methodist University',
  baylor: 'Baylor University',
  'texas tech': 'Texas Tech University',
  ttu: 'Texas Tech University',
  uh: 'University of Houston',
  utk: 'The University of Tennessee-Knoxville',
  tennessee: 'The University of Tennessee-Knoxville',
  vandy: 'Vanderbilt University',
  uga: 'University of Georgia',
  'georgia tech': 'Georgia Institute of Technology-Main Campus',
  gt: 'Georgia Institute of Technology-Main Campus',
  uf: 'University of Florida',
  fsu: 'Florida State University',
  ucf: 'University of Central Florida',
  usf: 'University of South Florida',
  fiu: 'Florida International University',
  uark: 'University of Arkansas',
  arkansas: 'University of Arkansas',
  mizzou: 'University of Missouri-Columbia',
  'south carolina': 'University of South Carolina-Columbia',
  usc: 'University of Southern California',
  clemson: 'Clemson University',
  unc: 'University of North Carolina at Chapel Hill',
  'chapel hill': 'University of North Carolina at Chapel Hill',
  ncsu: 'North Carolina State University at Raleigh',
  'nc state': 'North Carolina State University at Raleigh',
  uk: 'University of Kentucky',
  ou: 'University of Oklahoma-Norman Campus',
  osu: 'Ohio State University-Main Campus',
  'ohio state': 'Ohio State University-Main Campus',
  'oklahoma state': 'Oklahoma State University-Main Campus',
  umich: 'University of Michigan-Ann Arbor',
  michigan: 'University of Michigan-Ann Arbor',
  ucla: 'University of California-Los Angeles',
  'uc berkeley': 'University of California-Berkeley',
  berkeley: 'University of California-Berkeley',
  nyu: 'New York University',
  mit: 'Massachusetts Institute of Technology',
  byu: 'Brigham Young University',
  asu: 'Arizona State University Campus Immersion',
  'arizona state': 'Arizona State University Campus Immersion',
  uva: 'University of Virginia-Main Campus',
  'virginia tech': 'Virginia Polytechnic Institute and State University',
  vt: 'Virginia Polytechnic Institute and State University',
  'penn state': 'Pennsylvania State University-Main Campus',
  psu: 'Pennsylvania State University-Main Campus',
  upenn: 'University of Pennsylvania',
  'notre dame': 'University of Notre Dame',
  lsu: 'Louisiana State University and Agricultural & Mechanical College',
  selu: 'Southeastern Louisiana University',
  southeastern: 'Southeastern Louisiana University',
  ull: 'University of Louisiana at Lafayette',
  'ul lafayette': 'University of Louisiana at Lafayette',
  ulm: 'University of Louisiana at Monroe',
  uno: 'University of New Orleans',
  tulane: 'Tulane University of Louisiana',
  loyola: 'Loyola University New Orleans',
  'la tech': 'Louisiana Tech University',
  nsu: 'Northwestern State University of Louisiana',
  mcneese: 'McNeese State University',
  nicholls: 'Nicholls State University',
  'southern university': 'Southern University and A & M College',
  'su baton rouge': 'Southern University and A & M College',
  xavier: 'Xavier University of Louisiana',
  dillard: 'Dillard University',
  delgado: 'Delgado Community College',
  ntcc: 'Northshore Technical Community College',
  northshore: 'Northshore Technical Community College',
  brcc: 'Baton Rouge Community College',
  'auburn university': 'Auburn University',
};

const STATES: Record<string, string> = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT',
  delaware: 'DE', florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA',
  kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI',
  minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH',
  'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH',
  oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC', 'south dakota': 'SD',
  tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT', virginia: 'VA', washington: 'WA', 'west virginia': 'WV',
  wisconsin: 'WI', wyoming: 'WY', 'puerto rico': 'PR', dc: 'DC',
};
const STATE_CODES = new Set(Object.values(STATES));

// Nicknames with their keys cleaned the same way as typed text.
let nickIndex: Record<string, string> | null = null;
function nickFor(q: string): string | undefined {
  nickIndex ??= Object.fromEntries(Object.entries(NICKNAMES).map(([a, b]) => [normalize(a), b]));
  return nickIndex[q];
}

const STOP = new Set(['the', 'of', 'at', 'and', 'in', 'for', 'a']);

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/\buniv\.?\b|\buni\b/g, 'university')
    .replace(/\bu of\b/g, 'university of')
    .replace(/\bcc\b/g, 'community college')
    .replace(/\bcomm\.? college\b/g, 'community college')
    .replace(/\bmt\.?\b/g, 'mount')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const words = (s: string) => normalize(s).split(' ').filter((w) => w && !STOP.has(w));
const acronym = (s: string) => words(s.replace(/-.*$/, '')).map((w) => w[0]).join('');

function trigrams(s: string): Set<string> {
  const t = `  ${s} `;
  const out = new Set<string>();
  for (let i = 0; i < t.length - 2; i++) out.add(t.slice(i, i + 3));
  return out;
}
function dice(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let n = 0;
  a.forEach((x) => { if (b.has(x)) n++; });
  return (2 * n) / (a.size + b.size);
}

type Indexed = DirSchool & { norm: string; normAliases: string[]; acr: string; grams: Set<string>; tokens: string[] };

let directory: Indexed[] | null = null;
let loading: Promise<Indexed[]> | null = null;

function index(s: DirSchool): Indexed {
  const norm = normalize(s.name).replace(/^the /, '');
  const normAliases = s.aliases ? s.aliases.split('|').map((a) => normalize(a)).filter(Boolean) : [];
  return { ...s, norm, normAliases, acr: acronym(s.name), grams: trigrams(norm), tokens: words(`${s.name} ${s.aliases} ${s.city}`) };
}

const CUSTOM_KEY = 'roomie-custom-schools';

export async function loadDirectory(): Promise<Indexed[]> {
  if (directory) return directory;
  if (!loading) {
    loading = (async () => {
      const url = Platform.OS === 'web' ? '/colleges.json' : `${INVITE_BASE_URL}/colleges.json`;
      const res = await fetch(url);
      const data = (await res.json()) as { rows: [number, string, string, string, string, string, number][] };
      const list: Indexed[] = data.rows.map(([id, name, city, state, web, aliases, level]) =>
        index({ id: DETAILED_IDS[id] ?? `us-${id}`, name, city, state, web, aliases, level: level as 1 | 2 | 3 }),
      );
      const custom = await customSchools();
      directory = [...custom.map(index), ...list];
      return directory;
    })().catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

export async function customSchools(): Promise<DirSchool[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(CUSTOM_KEY)) ?? '[]');
  } catch {
    return [];
  }
}

export function slug(s: string): string {
  return words(s).join('-').slice(0, 60);
}

// Makes a school that isn't in the government list. The id comes from the
// cleaned-up name, so two students adding "Univ. of Oxford" and "University
// of Oxford" end up in the same pool.
export async function addCustomSchool(name: string, place = '', level: 1 | 2 | 3 = 1): Promise<DirSchool> {
  const clean = name.trim().replace(/\s+/g, ' ');
  const [city = '', state = ''] = place.split(',').map((x) => x.trim());
  const school: DirSchool = { id: `new-${slug(clean)}`, name: clean, city, state, web: '', aliases: '', level, added: true };
  const list = await customSchools();
  if (!list.some((s) => s.id === school.id)) {
    await AsyncStorage.setItem(CUSTOM_KEY, JSON.stringify([school, ...list]));
    if (directory) directory = [index(school), ...directory];
  }
  return school;
}

export function findById(id: string): DirSchool | undefined {
  return directory?.find((s) => s.id === id);
}

export function findByName(name: string): DirSchool | undefined {
  const n = normalize(name).replace(/^the /, '');
  return directory?.find((s) => s.norm === n) ?? directory?.find((s) => s.normAliases.includes(n));
}

// Ranks schools for what the student typed. Higher score = better match.
export function searchSchools(list: Indexed[], query: string, opts: { path?: Path; limit?: number } = {}): SchoolMatch[] {
  let q = normalize(query);
  if (q.length < 2) return [];
  const limit = opts.limit ?? 8;

  // A state code at the end ("columbia sc") narrows results. A full state
  // name ("university of florida") is often part of the school's name, so it
  // only nudges schools in that state up.
  let state: string | undefined;
  let stateHint: string | undefined;
  const parts = q.split(' ');
  const last = parts[parts.length - 1].toUpperCase();
  if (parts.length > 1 && last.length === 2 && STATE_CODES.has(last)) {
    state = last;
    q = parts.slice(0, -1).join(' ');
  } else {
    for (const [full, code] of Object.entries(STATES)) {
      if (q === full || q.endsWith(` ${full}`)) stateHint = code;
    }
  }

  const nick = nickFor(q);
  const nickNorm = nick ? normalize(nick).replace(/^the /, '') : undefined;
  const qWords = q.split(' ').filter((w) => !STOP.has(w));
  const qGrams = trigrams(q);
  const compact = q.replace(/ /g, '');

  const out: SchoolMatch[] = [];
  for (const s of list) {
    let score = 0;
    let why: string | undefined;
    if (nickNorm && s.norm === nickNorm) {
      score = 120;
      why = `“${query.trim()}”`;
    } else if (s.norm === q) score = 110;
    else if (s.normAliases.includes(q)) {
      score = 100;
      why = 'also called this';
    } else if (compact.length >= 2 && compact.length <= 6 && s.acr === compact) score = 70;
    else {
      // Every typed word matches the start of a word in the name, aliases or city.
      const hits = qWords.filter((w) => s.tokens.some((t) => t.startsWith(w))).length;
      if (qWords.length && hits === qWords.length) {
        score = 55 + Math.min(20, q.length) + (s.norm.startsWith(q) ? 15 : s.norm.includes(q) ? 8 : 0);
        // The flagship: "georgia" -> University of Georgia, "kansas state" -> Kansas State University.
        if (s.norm === `university of ${q}` || s.norm === `${q} university`) score += 30;
        else if (s.norm === `${q} state university`) score += 20;
      } else {
        const d = dice(qGrams, s.grams);
        const ad = s.normAliases.length ? Math.max(...s.normAliases.map((a) => dice(qGrams, trigrams(a)))) : 0;
        score = Math.max(d, ad) * 75 + (hits / Math.max(1, qWords.length)) * 15;
      }
    }
    if (score < 30) continue;
    if (state) score += s.state === state ? 15 : -40;
    if (stateHint && s.state === stateHint) score += 6;
    // Small nudges: main campuses and the student's kind of school first.
    if (/-main campus|^the university of [a-z ]+$/i.test(s.name)) score += 3;
    score -= s.name.length / 40;
    if (opts.path === 'college') score += s.level === 1 ? 4 : s.level === 3 ? -6 : 0;
    if (opts.path === 'community' || opts.path === 'trade') score += s.level === 1 ? -3 : 4;
    if (s.added) score += 2;
    out.push({ ...s, score, why });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit).map(({ norm, normAliases, acr, grams, tokens, ...rest }: any) => rest);
}

// A strong local match means no need to ask the AI.
export const CONFIDENT = 80;

export type AiAnswer = {
  match?: DirSchool; // a school from the list
  newName?: string; // cleaned-up name for a school that isn't in the list
  place?: string; // "City, State" or "City, Country"
  note?: string;
};

// Asks the AI helper which school the student meant. Returns null when the
// AI isn't set up (no ANTHROPIC_API_KEY on the server) or can't be reached.
export async function askAi(query: string, candidates: SchoolMatch[]): Promise<AiAnswer | null> {
  try {
    const base = Platform.OS === 'web' ? '' : INVITE_BASE_URL;
    const res = await fetch(`${base}/api/match-school`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: query.slice(0, 100),
        candidates: candidates.slice(0, 12).map((c) => ({ id: c.id, name: c.name, city: c.city, state: c.state })),
      }),
    });
    if (!res.ok) return null;
    const r = (await res.json()) as { matchId?: string | null; officialName?: string; place?: string; inUS?: boolean; note?: string };
    const list = await loadDirectory();
    if (r.matchId) {
      const m = list.find((s) => s.id === r.matchId);
      if (m) return { match: m, note: r.note };
    }
    if (r.officialName) {
      const byName = findByName(r.officialName) ?? searchSchools(list, r.officialName, { limit: 1 }).find((s) => s.score >= 100);
      if (byName) return { match: byName, note: r.note };
      return { newName: r.officialName, place: r.place, note: r.note };
    }
    return { note: r.note };
  } catch {
    return null;
  }
}

export function placeOf(s: Pick<DirSchool, 'city' | 'state'>): string {
  return [s.city, s.state].filter(Boolean).join(', ');
}
