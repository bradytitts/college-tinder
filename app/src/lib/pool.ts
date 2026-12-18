// Who shows up in your swipe deck.
import { Profile, genderOk } from '../data/demoProfiles';
import { moveInDate, termLabel } from './season';

type Matchable = Pick<Profile, 'gender' | 'roomWith' | 'housing' | 'schoolId' | 'schoolName' | 'term' | 'area' | 'budget' | 'moveIn'>;

const schoolKey = (p: Matchable) => p.schoolId ?? (p.schoolName ?? '').trim().toLowerCase();

const monthIndex = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return y * 12 + (m - 1);
};

export function inPool(me: Matchable, other: Matchable): boolean {
  if (me.housing !== other.housing) return false;
  if (!genderOk(me, other)) return false;
  if (me.housing === 'dorm') {
    return !!me.term && !!other.term && schoolKey(me) !== '' && schoolKey(me) === schoolKey(other) && termLabel(me.term) === termLabel(other.term);
  }
  // Apartments: same area, budgets within $300, move-in within 2 months.
  if (!me.area || me.area !== other.area) return false;
  if (me.budget && other.budget && Math.abs(me.budget - other.budget) > 300) return false;
  if (me.moveIn && other.moveIn && Math.abs(monthIndex(me.moveIn) - monthIndex(other.moveIn)) > 2) return false;
  return true;
}

// The date the app switches from Housing mode to Campus mode is based on this.
export function moveInFor(p: Matchable): Date | null {
  if (p.housing === 'dorm' && p.term) return moveInDate(p.term);
  if (p.moveIn) {
    const [y, m] = p.moveIn.split('-').map(Number);
    return new Date(y, m - 1, 1);
  }
  return null;
}

export function monthOptions(now: Date = new Date(), count = 12): string[] {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

export const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};
