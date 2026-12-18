import { Answers, QUIZ } from '../data/quiz';

// Returns 0–100. Each question scores 1.0 for the same answer and falls
// off linearly with distance; missing answers are skipped.
export function compatibility(a: Answers, b: Answers): number {
  let total = 0;
  let max = 0;
  for (const q of QUIZ) {
    const x = a[q.id];
    const y = b[q.id];
    if (x === undefined || y === undefined) continue;
    const span = q.options.length - 1;
    const closeness = 1 - Math.abs(x - y) / span;
    total += closeness * q.weight;
    max += q.weight;
  }
  if (max === 0) return 0;
  return Math.round((total / max) * 100);
}

// Shared dorm picks, in the first user's order of preference.
export function sharedDorms(a: string[], b: string[]): string[] {
  return a.filter((d) => b.includes(d));
}
