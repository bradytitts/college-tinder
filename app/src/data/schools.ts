// College housing data for launch. Researched December 2026.
// `verified: true` means the date was published by the school for the
// Fall 2027 cycle. `verified: false` means it is estimated from last year's
// calendar: re-check these before relying on them.
// Dorm lists marked `dormsVerified: false` are from general knowledge and
// must be confirmed against each school's housing site before launch.

export type Deadline = {
  label: string;
  date: string; // YYYY-MM-DD
  verified: boolean;
};

export type College = {
  id: string;
  name: string;
  shortName: string;
  city: string;
  color: string; // primary school color; full pair is in schoolColors.ts
  portalUrl: string;
  roommateInfoUrl?: string;
  contact: string;
  howItWorks: string;
  dorms: string[];
  dormsVerified: boolean;
  deadlines: Deadline[];
};

export const HIGH_SCHOOLS = [
  'Mandeville High School',
  'Lakeshore High School',
  'Fontainebleau High School',
] as const;

export type HighSchool = (typeof HIGH_SCHOOLS)[number];

export const CLASS_YEARS = [2026, 2027, 2028] as const;

// Email domains accepted for high school email verification.
// TODO: confirm the student email domain with St. Tammany Parish Public
// Schools (STPSB) before launch. Students log in with STPSB credentials on
// district Chromebooks, but the exact student email domain is unconfirmed.
export const HIGH_SCHOOL_EMAIL_DOMAINS = ['stpsb.org'];

export function isSchoolEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  return HIGH_SCHOOL_EMAIL_DOMAINS.some((d) => domain === d || domain.endsWith('.' + d));
}

// What the student is doing after high school.
export type Path = 'college' | 'community' | 'trade' | 'working';

export const PATHS: { id: Path; label: string; emoji: string; hint: string }[] = [
  { id: 'college', label: '4-year college', emoji: '🎓', hint: 'Dorms or off-campus apartments' },
  { id: 'community', label: 'Community college', emoji: '📘', hint: 'Find people to split an apartment' },
  { id: 'trade', label: 'Trade / technical school', emoji: '🔧', hint: 'Welding, nursing, electrician, cosmetology and more' },
  { id: 'working', label: 'Working / gap year', emoji: '💼', hint: 'Find roommates to share a place' },
];

// Community and trade schools near the launch area. Most have no dorms, so
// these students match for shared apartments. Add more as the app grows.
export const OTHER_SCHOOLS: { id: string; name: string; path: Path; area: string; url: string }[] = [
  { id: 'ntcc', name: 'Northshore Technical Community College', path: 'trade', area: 'Mandeville / Covington', url: 'https://www.northshorecollege.edu' },
  { id: 'delgado', name: 'Delgado Community College', path: 'community', area: 'New Orleans', url: 'https://www.dcc.edu' },
  { id: 'brcc', name: 'Baton Rouge Community College', path: 'community', area: 'Baton Rouge', url: 'https://www.mybrcc.edu' },
];

// Areas for apartment matching.
export const AREAS = [
  'Mandeville / Covington',
  'Slidell',
  'Hammond',
  'New Orleans',
  'Baton Rouge',
  'Lafayette',
  'Ruston',
  'Oxford, MS',
  'Starkville, MS',
  'Tuscaloosa, AL',
  'Auburn, AL',
] as const;

export const BUDGETS = [500, 700, 900, 1200]; // max monthly rent per person

export const APARTMENT_SEARCH_LINKS = [
  { label: 'Apartments.com', url: 'https://www.apartments.com' },
  { label: 'Zillow rentals', url: 'https://www.zillow.com/rentals/' },
];

export const COLLEGES: College[] = [
  {
    id: 'lsu',
    name: 'Louisiana State University',
    shortName: 'LSU',
    city: 'Baton Rouge, LA',
    color: '#461D7C',
    portalUrl: 'https://www.lsu.edu/housing/apply/admitted.php',
    contact: 'housing@lsu.edu',
    howItWorks:
      'Apply in the housing portal (no roommate needed to apply). Roommate matching opens in March. Add your roommate to a Preferred Roommate Group, then pick your room during your time slot. Apply by May 1 to get to pick your own room.',
    dorms: [
      'Acadian Hall',
      'Blake Hall',
      'Broussard Hall',
      'Cedar Hall',
      'Cypress Hall',
      'Evangeline Hall',
      'Herget Hall',
      'Highland Hall',
      'Laville Honors House',
      'McVoy Hall',
      'Miller Hall',
      'Spruce Hall',
    ],
    dormsVerified: false,
    deadlines: [
      { label: 'Housing application opened', date: '2026-12-01', verified: true },
      { label: 'Roommate matching opens', date: '2027-03-08', verified: true },
      { label: 'Priority application deadline', date: '2027-05-01', verified: true },
      { label: 'Room selection time slots posted', date: '2027-05-07', verified: true },
      { label: 'Roommate group deadline (residential colleges)', date: '2027-05-09', verified: true },
      { label: 'Roommate group deadline (traditional halls)', date: '2027-05-16', verified: true },
      { label: 'Room selection begins', date: '2027-05-17', verified: true },
      { label: 'Room selection ends', date: '2027-05-28', verified: true },
    ],
  },
  {
    id: 'selu',
    name: 'Southeastern Louisiana University',
    shortName: 'Southeastern',
    city: 'Hammond, LA',
    color: '#1A5632',
    portalUrl: 'https://www.southeastern.edu/admin/housing/apply/',
    roommateInfoUrl: 'https://www.southeastern.edu/admin/housing/faq/',
    contact: 'universityhousing@southeastern.edu · (985) 549-2118',
    howItWorks:
      'Get fully admitted, then apply for housing online. Apply in early spring for the best choice of hall and roommate. The roommate step opens later, and the school emails you when it does. Both roommates must have paid housing fees.',
    dorms: [
      'Pride Hall (women)',
      'Livingston Hall (honors)',
      'Louisiana Hall (honors)',
      'Ascension Hall',
      'Hammond Hall',
      'St. Tammany Hall',
      'Tangipahoa Hall',
      'Taylor Hall',
      'Washington Hall',
    ],
    dormsVerified: false,
    deadlines: [
      { label: 'Recommended: apply for housing (early spring)', date: '2027-02-15', verified: false },
    ],
  },
  {
    id: 'ull',
    name: 'University of Louisiana at Lafayette',
    shortName: 'UL Lafayette',
    city: 'Lafayette, LA',
    color: '#CE181E',
    portalUrl: 'https://louisiana.edu/housing/get-started/first-year-students',
    contact: 'oncampusliving@louisiana.edu · (337) 482-6471',
    howItWorks:
      'Apply as soon as you are admitted (pay the fee and sign the contract). Create a roommate group in the housing portal before the deadline. Earlier applicants get more halls to choose from.',
    dorms: [
      'Agnes Edwards Hall',
      'Baker Hall',
      'Bonin Hall',
      'Coronna Hall',
      'Huger Hall',
      'Legacy Park',
    ],
    dormsVerified: false,
    deadlines: [
      { label: 'Deadline to create roommate groups', date: '2027-05-01', verified: false },
    ],
  },
  {
    id: 'olemiss',
    name: 'University of Mississippi',
    shortName: 'Ole Miss',
    city: 'Oxford, MS',
    color: '#14213D',
    portalUrl: 'https://olemiss.edu/housing/application-information/',
    roommateInfoUrl: 'https://olemiss.edu/housing/roommates/',
    contact: 'housing@olemiss.edu',
    howItWorks:
      'Request roommates inside your housing application. Your roommate must confirm before the deadline to be linked for room selection. You also need to finish your Orientation Profile.',
    dorms: [
      'Brown Hall',
      'Burns Hall',
      'Crosby Hall',
      'Deaton Hall',
      'Hefley Hall',
      'Kincannon Hall',
      'Martin Hall',
      'Pittman Hall',
      'Residential College South',
      'Ridge Hall',
      'Stewart Hall',
    ],
    dormsVerified: false,
    deadlines: [
      { label: 'Roommate requests opened', date: '2026-12-01', verified: true },
      { label: 'Pay application fee to get a room selection time', date: '2027-04-09', verified: true },
      { label: 'Room selection times emailed', date: '2027-04-19', verified: true },
      { label: 'Roommate must confirm by 4pm CT', date: '2027-04-29', verified: true },
    ],
  },
  {
    id: 'alabama',
    name: 'University of Alabama',
    shortName: 'Alabama',
    city: 'Tuscaloosa, AL',
    color: '#9E1B32',
    portalUrl: 'https://housing.sl.ua.edu/incoming-students/',
    roommateInfoUrl: 'https://housing.sl.ua.edu/incoming-students/freshman-room-assignment/',
    contact: 'housing.sl.ua.edu',
    howItWorks:
      'Alabama uses RoomSync. Find your roommate here, then both of you confirm each other in RoomSync before the deadline. Roommate requests are honored when possible but not guaranteed.',
    dorms: [
      'Blount Hall',
      'Burke Hall',
      'Harris Hall',
      'Lakeside',
      'Paty Hall',
      'Presidential Village',
      'Ridgecrest',
      'Riverside',
      'Tutwiler Hall',
    ],
    dormsVerified: false,
    deadlines: [
      { label: 'Room selection participation deadline', date: '2027-02-02', verified: false },
      { label: 'Confirm your roommate in RoomSync', date: '2027-05-04', verified: false },
    ],
  },
  {
    id: 'auburn',
    name: 'Auburn University',
    shortName: 'Auburn',
    city: 'Auburn, AL',
    color: '#0B2341',
    portalUrl: 'https://universityhousing.auburn.edu',
    contact: 'universityhousing.auburn.edu',
    howItWorks:
      'Housing is not guaranteed, so apply early. Both roommates must confirm the pair in the housing portal BEFORE room selection starts. You cannot add a roommate once selection begins.',
    dorms: ['The Village', 'The Quad', 'The Hill', 'South Donahue Hall', 'Cambridge Hall'],
    dormsVerified: false,
    deadlines: [
      { label: 'Room selection time slots emailed (confirm roommate before)', date: '2027-03-04', verified: false },
    ],
  },
  {
    id: 'msstate',
    name: 'Mississippi State University',
    shortName: 'Miss State',
    city: 'Starkville, MS',
    color: '#5D1725',
    portalUrl: 'https://www.housing.msstate.edu/apply',
    contact: 'housing.msstate.edu',
    howItWorks:
      'Freshmen must live on campus. Roommate search is in the housing portal. You and your roommate must mutually confirm each other to pick a room together.',
    dorms: [
      'Cedar Hall',
      'Cresswell Hall',
      'Deavenport Hall',
      'Dogwood Hall',
      'Griffis Hall',
      'Hathorn Hall',
      'Magnolia Hall',
      'Oak Hall',
      'Ruby Hall',
    ],
    dormsVerified: false,
    deadlines: [
      { label: 'Roommate search opened', date: '2026-12-01', verified: true },
      { label: 'Mutually confirm your roommate', date: '2027-05-10', verified: true },
    ],
  },
  {
    id: 'latech',
    name: 'Louisiana Tech University',
    shortName: 'La Tech',
    city: 'Ruston, LA',
    color: '#003087',
    portalUrl: 'https://www.latech.edu/student-life/housing-and-dining/housing/applications-assignments.php',
    contact: 'Housing@LATech.edu · (318) 257-4917',
    howItWorks:
      'Get admitted, then log in to the housing portal with your Tech email. Room selection time slots are based on when you applied. Do not cancel your application, or you lose your time slot.',
    dorms: ['Legacy Park (freshmen)', 'Potts Suites (freshmen)', 'Robinson Suites (freshmen)'],
    dormsVerified: true,
    deadlines: [
      { label: 'Room selection window opens', date: '2027-03-23', verified: false },
      { label: 'Room selection window closes', date: '2027-04-24', verified: false },
    ],
  },
];

export function getCollege(id: string): College | undefined {
  return COLLEGES.find((c) => c.id === id);
}

// Apartment area for students at each listed college who want off-campus housing.
export const COLLEGE_AREA: Record<string, string> = {
  lsu: 'Baton Rouge',
  selu: 'Hammond',
  ull: 'Lafayette',
  olemiss: 'Oxford, MS',
  alabama: 'Tuscaloosa, AL',
  auburn: 'Auburn, AL',
  msstate: 'Starkville, MS',
  latech: 'Ruston',
};

// Out-of-state schools many Louisiana seniors pick. Any US school can be
// chosen with the search; these just have short names for boards and cards.
export const OUT_OF_STATE: Record<string, { short: string; name: string; place: string }> = {
  'us-228778': { short: 'UT Austin', name: 'The University of Texas at Austin', place: 'Austin, TX' },
  'us-228723': { short: 'Texas A&M', name: 'Texas A & M University-College Station', place: 'College Station, TX' },
  'us-134130': { short: 'Florida', name: 'University of Florida', place: 'Gainesville, FL' },
  'us-221759': { short: 'Tennessee', name: 'The University of Tennessee-Knoxville', place: 'Knoxville, TN' },
  'us-106397': { short: 'Arkansas', name: 'University of Arkansas', place: 'Fayetteville, AR' },
  'us-139959': { short: 'Georgia', name: 'University of Georgia', place: 'Athens, GA' },
};

export function schoolDisplayName(p: { path: Path; schoolId?: string; schoolName?: string }): string {
  if (p.path === 'working') return 'Working / gap year';
  if (p.schoolId) {
    const c = getCollege(p.schoolId);
    if (c) return c.shortName;
    const o = OTHER_SCHOOLS.find((x) => x.id === p.schoolId);
    if (o) return o.name;
    const oos = OUT_OF_STATE[p.schoolId];
    if (oos) return oos.short;
  }
  return p.schoolName ? p.schoolName.replace(/-Main Campus$/, '') : 'Undecided';
}
