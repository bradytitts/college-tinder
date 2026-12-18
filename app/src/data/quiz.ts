// Lifestyle quiz. Each answer is an index into `options`; options are
// ordered so that nearby answers are more compatible than far-apart ones.

export type Question = {
  id: string;
  prompt: string;
  options: string[];
  weight: number; // how much this question matters to the overall score
};

export const QUIZ: Question[] = [
  { id: 'sleep', prompt: 'When do you usually go to sleep?', options: ['Before 11pm', '11pm–1am', 'After 1am'], weight: 3 },
  { id: 'wake', prompt: 'When do you usually wake up?', options: ['Before 8am', '8–10am', 'After 10am'], weight: 2 },
  { id: 'clean', prompt: 'How clean do you keep your space?', options: ['Spotless', 'Pretty tidy', 'Lived-in', 'Messy'], weight: 3 },
  { id: 'guests', prompt: 'How often will you have friends over?', options: ['Rarely', 'Sometimes', 'All the time'], weight: 2 },
  { id: 'overnight', prompt: 'Overnight guests are…', options: ['Not okay', 'Okay with notice', 'Totally fine'], weight: 3 },
  { id: 'noise', prompt: 'Noise level you like in the room', options: ['Quiet', 'Some music/TV', 'Loud is fine'], weight: 2 },
  { id: 'study', prompt: 'Where do you study?', options: ['In the room', 'Mix of both', 'Library/elsewhere'], weight: 1 },
  { id: 'temp', prompt: 'Room temperature', options: ['Cold', 'In the middle', 'Warm'], weight: 1 },
  { id: 'social', prompt: 'Weekend plans', options: ['Chill in', 'Depends', 'Always going out'], weight: 2 },
  { id: 'share', prompt: 'Sharing food and stuff', options: ['Ask first', 'Some things are fine', 'What’s mine is yours'], weight: 1 },
];

export type Answers = Record<string, number>;
