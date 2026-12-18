// Sample groups looking for more people, so group mode can be tried before
// a backend exists. Members are demo profiles. Replace with real groups from
// the database once Supabase is connected.
import { Term } from '../lib/season';

export type OpenGroup = {
  id: string;
  name: string;
  size: number; // total people the group wants
  members: string[]; // demo profile ids
  housing: 'dorm' | 'apartment';
  schoolId?: string; // dorm groups: same school and term
  term?: Term;
  area?: string; // apartment groups: same area
  blurb: string;
};

const F27: Term = { season: 'Fall', year: 2027 };

export const OPEN_GROUPS: OpenGroup[] = [
  {
    id: 'og1', name: 'Suite squad (sample)', size: 4, members: ['d2'], housing: 'dorm', schoolId: 'lsu', term: F27,
    blurb: 'Guys’ suite. Looking for 3 more for a 4-person suite. Quiet on school nights, fun on weekends.',
  },
  {
    id: 'og4', name: 'Girls’ suite (sample)', size: 4, members: ['d3', 'd4'], housing: 'dorm', schoolId: 'lsu', term: F27,
    blurb: 'Looking for 2 more for a 4-person suite. Clean, chill, game days together.',
  },
  {
    id: 'og2', name: 'Baton Rouge house (sample)', size: 3, members: ['a4'], housing: 'apartment', area: 'Baton Rouge',
    blurb: '3-bedroom near campus, about $850 each. Need 2 people who keep the kitchen clean.',
  },
  {
    id: 'og3', name: 'Northshore apartment (sample)', size: 3, members: ['a2'], housing: 'apartment', area: 'Mandeville / Covington',
    blurb: '3-bed in Covington, moving in August. Working or in school, both fine.',
  },
];

export const GROUP_SIZES = [3, 4, 5, 6];
