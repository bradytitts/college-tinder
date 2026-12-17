// Made-up classmates for "Where's everyone going?" and the invite
// leaderboard, so the screens can be tried before a backend exists. With
// Supabase these come from real profiles (people who hid themselves are left
// out). Names are first name + last initial only.
import { DEMO_PROFILES } from './demoProfiles';
import { HIGH_SCHOOLS, HighSchool } from './schools';

export type Classmate = {
  id: string;
  name: string; // "Avery M."
  highSchool: HighSchool;
  classYear: number;
  schoolId: string | null; // null = still deciding
  working?: boolean; // working / gap year
  invites: number; // friends who joined with their code
  sample: true;
};

const FIRST = [
  'Ava', 'Liam', 'Emma', 'Noah', 'Mia', 'Eli', 'Chloe', 'Luke', 'Ella', 'Jack', 'Lily', 'Owen', 'Grace', 'Caleb',
  'Zoe', 'Wyatt', 'Nora', 'Cole', 'Ruby', 'Jude', 'Claire', 'Beau', 'Anna', 'Reid', 'Kate', 'Gage', 'Lucy', 'Max',
  'Sadie', 'Brooks', 'Hannah', 'Tate', 'Lila', 'Grant', 'Molly', 'Hayes', 'Josie', 'Shane', 'Faith', 'Ty',
];
const INITIALS = 'ABCDEFGHJKLMNPRSTW';

// Rough split of where St. Tammany seniors head (sample only).
const PLANS: [string | null, number][] = [
  ['lsu', 30], ['selu', 18], ['ull', 7], ['olemiss', 7], ['alabama', 6], ['auburn', 4], ['msstate', 4],
  ['latech', 3], ['ntcc', 6], ['delgado', 3], ['working', 3], [null, 9],
  // Out of state
  ['us-228778', 3], ['us-228723', 3], ['us-134130', 2], ['us-221759', 2], ['us-106397', 2], ['us-139959', 1],
];

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(r: () => number): string | null {
  const total = PLANS.reduce((a, [, w]) => a + w, 0);
  let x = r() * total;
  for (const [id, w] of PLANS) { x -= w; if (x < 0) return id; }
  return null;
}

function build(): Classmate[] {
  const out: Classmate[] = [];
  HIGH_SCHOOLS.forEach((hs, h) => {
    const r = rng(2027 + h * 101);
    for (let i = 0; i < 28; i++) {
      const plan = pick(r);
      const inv = r();
      out.push({
        id: `c${h}-${i}`,
        name: `${FIRST[(i * 7 + h * 3) % FIRST.length]} ${INITIALS[Math.floor(r() * INITIALS.length)]}.`,
        highSchool: hs,
        classYear: 2027,
        schoolId: plan === 'working' ? null : plan,
        working: plan === 'working' || undefined,
        invites: inv > 0.93 ? 6 + Math.floor(r() * 7) : inv > 0.7 ? 1 + Math.floor(r() * 4) : 0,
        sample: true,
      });
    }
  });
  // The swipeable demo profiles are classmates too.
  DEMO_PROFILES.forEach((p, i) =>
    out.push({
      id: p.id,
      name: `${p.name} ${INITIALS[(i * 5) % INITIALS.length]}.`,
      highSchool: p.highSchool,
      classYear: p.classYear,
      schoolId: p.path === 'working' ? null : p.schoolId ?? null,
      working: p.path === 'working' || undefined,
      invites: (i * 3) % 5,
      sample: true,
    }),
  );
  return out;
}

export const CLASSMATES: Classmate[] = build();

/** This month's prize for the top inviter at each high school (sample until a sponsor signs up). */
export const INVITE_PRIZE = '$25 gift card from a local sponsor (sample)';
