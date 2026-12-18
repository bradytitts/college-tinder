// Roommate agreement topics. Many dorms have roommates fill one out with
// their RA in the first weeks; doing it before move-in heads off the usual
// fights (sleep, guests, cleaning, sharing, money).
//
// `quiz` links a topic to a lifestyle-quiz question so the app can suggest
// an answer from both roommates' quiz answers.

export type AgreementItem = {
  id: string;
  section: string;
  prompt: string;
  options: string[];
  quiz?: string;
  only?: 'dorm' | 'apartment';
};

export const AGREEMENT: AgreementItem[] = [
  { id: 'quietWeek', section: 'Sleep & quiet', prompt: 'Quiet hours on school nights start at', options: ['10pm', '11pm', 'Midnight', '1am'], quiz: 'sleep' },
  { id: 'quietWeekend', section: 'Sleep & quiet', prompt: 'Quiet hours on weekends start at', options: ['Midnight', '1am', '2am', 'No set time'], quiz: 'social' },
  { id: 'sleeping', section: 'Sleep & quiet', prompt: 'When one of us is sleeping', options: ['Lights off, lamp only', 'Lamp or screen is fine', 'Anything goes'] },
  { id: 'alarms', section: 'Sleep & quiet', prompt: 'Alarms', options: ['One alarm, no snoozing', 'Vibrate or headphones', 'Snooze is fine'], quiz: 'wake' },
  { id: 'studying', section: 'Sleep & quiet', prompt: 'When someone is studying in the room', options: ['Headphones for music/TV', 'Keep it down', 'Normal noise is fine'], quiz: 'noise' },

  { id: 'dayGuests', section: 'Guests', prompt: 'Friends over during the day', options: ['Ask first every time', 'Text a heads-up', 'Anytime'], quiz: 'guests' },
  { id: 'overnight', section: 'Guests', prompt: 'Overnight guests', options: ['Never', 'With 24 hours notice, max 2 nights a month', 'With notice', 'Anytime'], quiz: 'overnight' },

  { id: 'trash', section: 'Cleaning', prompt: 'Taking out the trash', options: ['Take turns every week', 'Split by days', 'Whoever notices it’s full'] },
  { id: 'dishes', section: 'Cleaning', prompt: 'Dirty dishes', options: ['Same day', 'Within 24 hours', 'By the weekend'], quiz: 'clean' },
  { id: 'deepClean', section: 'Cleaning', prompt: 'Deep clean (floors, bathroom, fridge)', options: ['Every week, take turns', 'Every 2 weeks', 'Once a month'], quiz: 'clean' },

  { id: 'food', section: 'Sharing', prompt: 'Food', options: ['Ask first', 'Snacks are fine, meals ask', 'Share everything'], quiz: 'share' },
  { id: 'stuff', section: 'Sharing', prompt: 'Borrowing clothes, chargers and other stuff', options: ['Always ask', 'Small stuff is fine', 'What’s mine is yours'], quiz: 'share' },
  { id: 'temp', section: 'Sharing', prompt: 'Thermostat', options: ['Cold (68–70°)', 'Middle (71–73°)', 'Warm (74°+)', 'Take turns'], quiz: 'temp' },

  { id: 'rent', section: 'Money', prompt: 'Rent split', options: ['Even split', 'By room size', 'Other (written in notes)'], only: 'apartment' },
  { id: 'bills', section: 'Money', prompt: 'Utilities and Wi-Fi', options: ['Split evenly every month', 'One pays, others pay them back by the 5th', 'Each person covers one bill'], only: 'apartment' },
  { id: 'late', section: 'Money', prompt: 'If someone pays late', options: ['They cover any late fee', 'Reminder text, then talk in person', 'Talk it out together'], only: 'apartment' },

  { id: 'conflict', section: 'When something bugs us', prompt: 'First step', options: ['Talk face to face within a day or two', 'Text first, then talk', 'Ask the RA or a parent to help'] },
  { id: 'checkin', section: 'When something bugs us', prompt: 'Roommate check-in', options: ['Every 2 weeks', 'Once a month', 'Only when needed'] },
];

export const itemsFor = (housing: 'dorm' | 'apartment') => AGREEMENT.filter((i) => !i.only || i.only === housing);

/** Suggest an option from quiz answers (0..span) of everyone in the room. */
export function suggest(item: AgreementItem, quizAnswers: (number | undefined)[], quizSpan: number): number | undefined {
  const vals = quizAnswers.filter((v): v is number => v !== undefined);
  if (!item.quiz || vals.length === 0 || quizSpan <= 0) return undefined;
  // Agree on the stricter end when people differ: it's easier to relax a rule than tighten one.
  const strict = Math.min(...vals);
  const last = item.options[item.options.length - 1].startsWith('Take turns') ? item.options.length - 2 : item.options.length - 1;
  return Math.round((strict / quizSpan) * last);
}

export type Agreement = {
  picks: Record<string, number>;
  notes: string;
  signed: Record<string, number>; // 'me' or profile id -> when they signed
  updatedAt: number;
};
