// Made-up sample profiles so the app can be tried before a backend exists.
// Replace with real users from the database once Supabase is connected.
import { Answers } from './quiz';
import { HighSchool } from './schools';
import { Term } from '../lib/season';

export type Profile = {
  id: string;
  name: string;
  age: number;
  highSchool: HighSchool;
  collegeId: string;
  term: Term;
  major: string;
  dorms: string[];
  bio: string;
  answers: Answers;
  instagram?: string;
  verified: boolean;
  likesYou: boolean; // demo only: whether this person already swiped right on you
};

const F27: Term = { season: 'Fall', year: 2027 };

export const DEMO_PROFILES: Profile[] = [
  {
    id: 'd1', name: 'Avery', age: 18, highSchool: 'Mandeville High School', collegeId: 'lsu', term: F27,
    major: 'Kinesiology', dorms: ['Cypress Hall', 'Spruce Hall', 'Cedar Hall'],
    bio: 'Gym in the morning, Tiger Stadium on Saturdays. Looking for a clean roommate who’s down for game days.',
    answers: { sleep: 1, wake: 0, clean: 1, guests: 1, overnight: 1, noise: 1, study: 2, temp: 0, social: 1, share: 1 },
    instagram: 'avery.demo', verified: true, likesYou: true,
  },
  {
    id: 'd2', name: 'Jordan', age: 17, highSchool: 'Fontainebleau High School', collegeId: 'lsu', term: F27,
    major: 'Mass Communication', dorms: ['Herget Hall', 'Evangeline Hall'],
    bio: 'Night owl, always editing videos. Chill, respectful, will share snacks.',
    answers: { sleep: 2, wake: 2, clean: 2, guests: 2, overnight: 2, noise: 1, study: 0, temp: 1, social: 2, share: 2 },
    verified: true, likesYou: false,
  },
  {
    id: 'd3', name: 'Riley', age: 18, highSchool: 'Lakeshore High School', collegeId: 'lsu', term: F27,
    major: 'Biological Sciences (pre-med)', dorms: ['Laville Honors House', 'Cypress Hall'],
    bio: 'Pre-med, so I’ll be at the library a lot. Early sleeper, very tidy. Love coffee runs.',
    answers: { sleep: 0, wake: 0, clean: 0, guests: 0, overnight: 0, noise: 0, study: 2, temp: 0, social: 0, share: 0 },
    instagram: 'riley.demo', verified: true, likesYou: true,
  },
  {
    id: 'd4', name: 'Taylor', age: 18, highSchool: 'Mandeville High School', collegeId: 'lsu', term: F27,
    major: 'Business', dorms: ['Spruce Hall', 'Cedar Hall', 'Highland Hall'],
    bio: 'Easygoing, love fishing and Saints games. Clean-ish, never loud past midnight.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 1, study: 1, temp: 0, social: 1, share: 1 },
    verified: false, likesYou: true,
  },
  {
    id: 'd5', name: 'Morgan', age: 18, highSchool: 'Lakeshore High School', collegeId: 'olemiss', term: F27,
    major: 'Accounting', dorms: ['Pittman Hall', 'Burns Hall'],
    bio: 'Grove on Saturdays, studying on Sundays. Want a roommate who’s also a friend.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 2, overnight: 1, noise: 1, study: 1, temp: 1, social: 2, share: 1 },
    verified: true, likesYou: true,
  },
  {
    id: 'd6', name: 'Casey', age: 18, highSchool: 'Fontainebleau High School', collegeId: 'alabama', term: F27,
    major: 'Nursing', dorms: ['Presidential Village', 'Tutwiler Hall'],
    bio: 'Nursing major, early classes, very organized. Roll Tide!',
    answers: { sleep: 0, wake: 0, clean: 0, guests: 1, overnight: 0, noise: 0, study: 0, temp: 0, social: 1, share: 0 },
    verified: true, likesYou: false,
  },
  {
    id: 'd7', name: 'Drew', age: 18, highSchool: 'Mandeville High School', collegeId: 'selu', term: F27,
    major: 'Computer Science', dorms: ['St. Tammany Hall', 'Taylor Hall'],
    bio: 'Gamer and coder, staying close to home. Pretty quiet, headphones always on.',
    answers: { sleep: 2, wake: 2, clean: 2, guests: 0, overnight: 1, noise: 0, study: 0, temp: 0, social: 0, share: 1 },
    verified: true, likesYou: true,
  },
  {
    id: 'd8', name: 'Sam', age: 18, highSchool: 'Lakeshore High School', collegeId: 'ull', term: F27,
    major: 'Architecture', dorms: ['Baker Hall', 'Legacy Park'],
    bio: 'Up late in studio a lot. Neat, friendly, love live music in Lafayette.',
    answers: { sleep: 2, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 1, study: 2, temp: 1, social: 1, share: 1 },
    verified: false, likesYou: true,
  },
  {
    id: 'd9', name: 'Parker', age: 18, highSchool: 'Fontainebleau High School', collegeId: 'auburn', term: F27,
    major: 'Engineering', dorms: ['The Village', 'The Quad'],
    bio: 'Engineering, intramurals, War Eagle. Looking for a suite group too.',
    answers: { sleep: 1, wake: 0, clean: 1, guests: 1, overnight: 1, noise: 1, study: 2, temp: 0, social: 1, share: 1 },
    verified: true, likesYou: true,
  },
  {
    id: 'd10', name: 'Quinn', age: 18, highSchool: 'Mandeville High School', collegeId: 'msstate', term: F27,
    major: 'Agricultural Business', dorms: ['Oak Hall', 'Magnolia Hall'],
    bio: 'Country music, cowbells, early mornings. Tidy and laid back.',
    answers: { sleep: 0, wake: 0, clean: 1, guests: 1, overnight: 0, noise: 1, study: 1, temp: 0, social: 1, share: 1 },
    verified: true, likesYou: false,
  },
  {
    id: 'd11', name: 'Reese', age: 18, highSchool: 'Lakeshore High School', collegeId: 'latech', term: F27,
    major: 'Cyber Engineering', dorms: ['Legacy Park (freshmen)', 'Potts Suites (freshmen)'],
    bio: 'Into tech and hiking. Quiet during the week, fun on weekends.',
    answers: { sleep: 1, wake: 1, clean: 1, guests: 1, overnight: 1, noise: 0, study: 0, temp: 0, social: 1, share: 0 },
    verified: false, likesYou: true,
  },
];
