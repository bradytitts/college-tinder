// Made-up sample profiles so the app can be tried before a backend exists.
// Replace with real users from the database once Supabase is connected.
import { Answers } from './quiz';
import { HighSchool, Path } from './schools';
import { Term } from '../lib/season';

export type HousingType = 'dorm' | 'apartment';

export type Badges = {
  phone: boolean; // phone number confirmed by text code
  school: boolean; // high school email confirmed
  id: boolean; // student ID / acceptance letter + selfie checked by a person
};

export type Profile = {
  id: string;
  name: string;
  age: number;
  highSchool: HighSchool;
  classYear: number;
  path: Path;
  schoolId?: string; // a listed college or trade/community school
  schoolName?: string; // name of a school from the nationwide search, or one a student added
  schoolPlace?: string; // "Austin, TX" for schools from the nationwide search
  schoolWeb?: string; // school website domain, e.g. utexas.edu
  focus: string; // major, program or job
  housing: HousingType;
  term?: Term; // dorm seekers: semester they start
  dorms: string[];
  area?: string; // apartment seekers: where they want to live
  budget?: number; // apartment seekers: max monthly rent per person
  moveIn?: string; // apartment seekers: YYYY-MM
  bio: string;
  answers: Answers;
  instagram?: string;
  badges: Badges;
  likesYou: boolean; // demo only: whether this person already swiped right on you
};

const F27: Term = { season: 'Fall', year: 2027 };
const ALL: Badges = { phone: true, school: true, id: true };
const PHONE_SCHOOL: Badges = { phone: true, school: true, id: false };
const PHONE: Badges = { phone: true, school: false, id: false };

const base = { classYear: 2027, path: 'college' as Path, housing: 'dorm' as HousingType, term: F27 };

export const DEMO_PROFILES: Profile[] = [
  {
    ...base, id: 'd1', name: 'Avery', age: 18, highSchool: 'Mandeville High School', schoolId: 'lsu',
    focus: 'Kinesiology', dorms: ['Cypress Hall', 'Spruce Hall', 'Cedar Hall'],
    bio: 'Gym in the morning, Tiger Stadium on Saturdays. Looking for a clean roommate who’s down for game days.',
    answers: { sleep: 1, wake: 0, clean: 1, guests: 1, overnight: 1, noise: 1, study: 2, temp: 0, social: 1, share: 1 },
    instagram: 'avery.demo', badges: ALL, likesYou: true,
  },
  {
    ...base, id: 'd2', name: 'Jordan', age: 17, highSchool: 'Fontainebleau High School', schoolId: 'lsu',
    focus: 'Mass Communication', dorms: ['Herget Hall', 'Evangeline Hall'],
    bio: 'Night owl, always editing videos. Chill, respectful, will share snacks.',
    answers: { sleep: 2, wake: 2, clean: 2, guests: 2, overnight: 2, noise: 1, study: 0, temp: 1, social: 2, share: 2 },
    badges: PHONE_SCHOOL, likesYou: false,
  },
  {
    ...base, id: 'd3', name: 'Riley', age: 18, highSchool: 'Lakeshore High School', schoolId: 'lsu',
    focus: 'Biological Sciences (pre-med)', dorms: ['Laville Honors House', 'Cypress Hall'],
    bio: 'Pre-med, so I’ll be at the library a lot. Early sleeper, very tidy. Love coffee runs.',
    answers: { sleep: 0, wake: 0, clean: 0, guests: 0, overnight: 0, noise: 0, study: 2, temp: 0, social: 0, share: 0 },
    instagram: 'riley.demo', badges: ALL, likesYou: true,
  },
  {
    ...base, id: 'd4', name: 'Taylor', age: 18, highSchool: 'Mandeville High School', schoolId: 'lsu',
    focus: 'Business', dorms: ['Spruce Hall', 'Cedar Hall', 'Highland Hall'],
    bio: 'Easygoing, love fishing and Saints games. Clean-ish, never loud past midnight.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 1, study: 1, temp: 0, social: 1, share: 1 },
    badges: PHONE, likesYou: true,
  },
  {
    ...base, id: 'd5', name: 'Morgan', age: 18, highSchool: 'Lakeshore High School', schoolId: 'olemiss',
    focus: 'Accounting', dorms: ['Pittman Hall', 'Burns Hall'],
    bio: 'Grove on Saturdays, studying on Sundays. Want a roommate who’s also a friend.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 2, overnight: 1, noise: 1, study: 1, temp: 1, social: 2, share: 1 },
    badges: ALL, likesYou: true,
  },
  {
    ...base, id: 'd6', name: 'Casey', age: 18, highSchool: 'Fontainebleau High School', schoolId: 'alabama',
    focus: 'Nursing', dorms: ['Presidential Village', 'Tutwiler Hall'],
    bio: 'Nursing major, early classes, very organized. Roll Tide!',
    answers: { sleep: 0, wake: 0, clean: 0, guests: 1, overnight: 0, noise: 0, study: 0, temp: 0, social: 1, share: 0 },
    badges: PHONE_SCHOOL, likesYou: true,
  },
  {
    ...base, id: 'd7', name: 'Drew', age: 18, highSchool: 'Mandeville High School', schoolId: 'selu',
    focus: 'Computer Science', dorms: ['St. Tammany Hall', 'Taylor Hall'],
    bio: 'Gamer and coder, staying close to home. Pretty quiet, headphones always on.',
    answers: { sleep: 2, wake: 2, clean: 2, guests: 0, overnight: 1, noise: 0, study: 0, temp: 0, social: 0, share: 1 },
    badges: ALL, likesYou: true,
  },
  {
    ...base, id: 'd8', name: 'Sam', age: 18, highSchool: 'Lakeshore High School', schoolId: 'ull',
    focus: 'Architecture', dorms: ['Baker Hall', 'Legacy Park'],
    bio: 'Up late in studio a lot. Neat, friendly, love live music in Lafayette.',
    answers: { sleep: 2, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 1, study: 2, temp: 1, social: 1, share: 1 },
    badges: PHONE, likesYou: true,
  },
  {
    ...base, id: 'd9', name: 'Parker', age: 18, highSchool: 'Fontainebleau High School', schoolId: 'auburn',
    focus: 'Engineering', dorms: ['The Village', 'The Quad'],
    bio: 'Engineering, intramurals, War Eagle. Looking for a suite group too.',
    answers: { sleep: 1, wake: 0, clean: 1, guests: 1, overnight: 1, noise: 1, study: 2, temp: 0, social: 1, share: 1 },
    badges: ALL, likesYou: true,
  },
  {
    ...base, id: 'd10', name: 'Quinn', age: 18, highSchool: 'Mandeville High School', schoolId: 'msstate',
    focus: 'Agricultural Business', dorms: ['Oak Hall', 'Magnolia Hall'],
    bio: 'Country music, cowbells, early mornings. Tidy and laid back.',
    answers: { sleep: 0, wake: 0, clean: 1, guests: 1, overnight: 0, noise: 1, study: 1, temp: 0, social: 1, share: 1 },
    badges: PHONE_SCHOOL, likesYou: true,
  },
  {
    ...base, id: 'd11', name: 'Reese', age: 18, highSchool: 'Lakeshore High School', schoolId: 'latech',
    focus: 'Cyber Engineering', dorms: ['Legacy Park (freshmen)', 'Potts Suites (freshmen)'],
    bio: 'Into tech and hiking. Quiet during the week, fun on weekends.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 0, study: 0, temp: 0, social: 1, share: 0 },
    badges: PHONE, likesYou: true,
  },
  // Apartment seekers: trade school, community college, working, and off-campus college students.
  {
    id: 'a1', name: 'Blake', age: 18, highSchool: 'Fontainebleau High School', classYear: 2027, path: 'trade', schoolId: 'ntcc',
    focus: 'Welding', housing: 'apartment', dorms: [], area: 'Mandeville / Covington', budget: 700, moveIn: '2027-07',
    bio: 'Starting welding at Northshore Tech. Early riser, clean, looking to split a 2-bed.',
    answers: { sleep: 0, wake: 0, clean: 1, guests: 1, overnight: 1, noise: 1, study: 1, temp: 0, social: 1, share: 1 },
    badges: ALL, likesYou: true,
  },
  {
    id: 'a2', name: 'Kendall', age: 18, highSchool: 'Mandeville High School', classYear: 2027, path: 'working',
    focus: 'Working at a dental office', housing: 'apartment', dorms: [], area: 'Mandeville / Covington', budget: 900, moveIn: '2027-08',
    bio: 'Taking a gap year and working full time. Quiet, tidy, love cooking.',
    answers: { sleep: 1, wake: 0, clean: 0, guests: 1, overnight: 1, noise: 0, study: 1, temp: 1, social: 1, share: 1 },
    badges: PHONE_SCHOOL, likesYou: true,
  },
  {
    id: 'a3', name: 'Jamie', age: 18, highSchool: 'Lakeshore High School', classYear: 2027, path: 'community', schoolId: 'delgado',
    focus: 'Nursing prerequisites', housing: 'apartment', dorms: [], area: 'New Orleans', budget: 900, moveIn: '2027-08',
    bio: 'Delgado for nursing pre-reqs. Looking for 1–2 roommates near Mid-City.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 1, study: 0, temp: 0, social: 1, share: 1 },
    badges: ALL, likesYou: true,
  },
  {
    id: 'a4', name: 'Hayden', age: 18, highSchool: 'Mandeville High School', classYear: 2027, path: 'college', schoolId: 'lsu',
    focus: 'Construction Management', housing: 'apartment', dorms: [], area: 'Baton Rouge', budget: 900, moveIn: '2027-08',
    bio: 'Going to LSU but want an apartment instead of a dorm. Need 2–3 roommates for a 4-bed.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 2, overnight: 1, noise: 1, study: 1, temp: 0, social: 2, share: 1 },
    badges: PHONE, likesYou: true,
  },
];

// Sample people for schools that have no sample profiles above (any school
// from the nationwide search, or one a student added). They make the app
// tryable for out-of-state picks; real users replace them once Supabase is on.
const SAMPLE_PEOPLE: Pick<Profile, 'name' | 'focus' | 'bio' | 'answers' | 'badges' | 'likesYou' | 'highSchool'>[] = [
  {
    name: 'Kennedy', highSchool: 'Lakeshore High School', focus: 'Nursing', badges: ALL, likesYou: true,
    bio: 'Only one from my class going here so far, so I’m hyped to find someone from home. Tidy, early riser, love coffee.',
    answers: { sleep: 0, wake: 0, clean: 0, guests: 1, overnight: 0, noise: 0, study: 2, temp: 0, social: 1, share: 1 },
  },
  {
    name: 'Brody', highSchool: 'Mandeville High School', focus: 'Engineering', badges: PHONE_SCHOOL, likesYou: false,
    bio: 'Moving out of state and want a roommate who gets Louisiana food. Chill, games at night, headphones on.',
    answers: { sleep: 2, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 1, study: 1, temp: 1, social: 1, share: 2 },
  },
  {
    name: 'Mia', highSchool: 'Fontainebleau High School', focus: 'Undecided', badges: PHONE, likesYou: true,
    bio: 'Big on game days and making friends fast. Clean-ish, respectful, will drive us home for breaks.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 2, overnight: 1, noise: 1, study: 1, temp: 0, social: 2, share: 1 },
  },
];

type SampleFor = Pick<Profile, 'path' | 'housing' | 'schoolId' | 'schoolName' | 'schoolPlace' | 'term' | 'area' | 'budget' | 'moveIn' | 'classYear'>;

export function samplesFor(me: SampleFor | null | undefined): Profile[] {
  if (!me) return [];
  const key = me.housing === 'dorm' ? me.schoolId : me.area;
  if (!key) return [];
  // Only when the sample profiles above have nobody there.
  const covered = DEMO_PROFILES.some((p) => (me.housing === 'dorm' ? p.housing === 'dorm' && p.schoolId === me.schoolId : p.housing === 'apartment' && p.area === me.area));
  if (covered) return [];
  return SAMPLE_PEOPLE.map((s, i) => ({
    ...s,
    id: `x${i + 1}-${key.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
    age: 18,
    classYear: me.classYear,
    path: me.path,
    housing: me.housing,
    schoolId: me.schoolId,
    schoolName: me.schoolName,
    schoolPlace: me.schoolPlace,
    term: me.term,
    dorms: [],
    area: me.area,
    budget: me.budget,
    moveIn: me.moveIn,
  }));
}
