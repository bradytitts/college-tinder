// Decides whether the app shows Housing mode or Campus mode, based on the
// term the student starts college.

export type Term = { season: 'Fall' | 'Spring'; year: number };
export type Mode = 'housing' | 'campus';

const CAMPUS_LEAD_DAYS = 14; // switch to Campus mode two weeks before move-in

export function moveInDate(term: Term): Date {
  // Typical move-in: mid-August for Fall, early-to-mid January for Spring.
  return term.season === 'Fall' ? new Date(term.year, 7, 15) : new Date(term.year, 0, 10);
}

export function switchDate(moveIn: Date): Date {
  return new Date(moveIn.getTime() - CAMPUS_LEAD_DAYS * 86_400_000);
}

export function modeFor(moveIn: Date | null, now: Date = new Date()): Mode {
  if (!moveIn) return 'housing';
  return now >= switchDate(moveIn) ? 'campus' : 'housing';
}

export function daysUntil(dateIso: string, now: Date = new Date()): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function termOptions(now: Date = new Date()): Term[] {
  const y = now.getFullYear();
  const all: Term[] = [];
  for (const year of [y, y + 1, y + 2]) {
    all.push({ season: 'Spring', year }, { season: 'Fall', year });
  }
  return all.filter((t) => moveInDate(t) > now).slice(0, 4);
}

export const termLabel = (t: Term) => `${t.season} ${t.year}`;
