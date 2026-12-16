// Deadline reminders as local notifications: scheduled on the phone itself,
// so no server is needed. Each upcoming school deadline gets reminders 7, 3
// and 1 day(s) before at 10am. Apartment seekers get lease-hunting reminders.
// Not available on web.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getCollege } from '../data/schools';
import { MyProfile } from './store';

const DAYS_BEFORE = [7, 3, 1];

export type Reminder = { title: string; body: string; at: Date };

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Every reminder this profile should get, soonest first (also shown in the app).
export function remindersFor(me: MyProfile, now: Date = new Date()): Reminder[] {
  const out: Reminder[] = [];
  const at10 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10, 0, 0);

  const college = me.housing === 'dorm' && me.schoolId ? getCollege(me.schoolId) : undefined;
  if (college) {
    for (const dl of college.deadlines) {
      const [y, m, d] = dl.date.split('-').map(Number);
      const due = new Date(y, m - 1, d);
      for (const days of DAYS_BEFORE) {
        const at = at10(new Date(due.getTime() - days * 86_400_000));
        if (at <= now) continue;
        out.push({
          title: `${college.shortName}: ${days === 1 ? 'tomorrow' : `${days} days left`}`,
          body: `${dl.label}${dl.verified ? '' : ' (estimated date)'}. Make sure you and your roommate are set. Boost your profile for $0.99 to get seen first.`,
          at,
        });
      }
    }
  }

  if (me.housing === 'apartment' && me.moveIn) {
    const [y, m] = me.moveIn.split('-').map(Number);
    const moveIn = new Date(y, m - 1, 1);
    const steps: [number, string][] = [
      [90, 'Start looking: find roommates and agree on a budget.'],
      [60, 'Most leases get signed about now. Tour places with your roommates.'],
      [30, 'One month to move-in. Sign the lease and set up utilities and internet.'],
    ];
    for (const [days, body] of steps) {
      const at = at10(new Date(moveIn.getTime() - days * 86_400_000));
      if (at > now) out.push({ title: `Apartment in ${me.area}`, body, at });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

// Replaces all scheduled reminders. Returns how many were scheduled, or an
// explanation when reminders aren't possible.
export async function scheduleReminders(me: MyProfile): Promise<{ count: number; error?: string }> {
  if (Platform.OS === 'web') return { count: 0, error: 'Reminders work in the phone app, not on the web.' };
  try {
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return { count: 0, error: 'Notifications are turned off. Turn them on in your phone settings.' };
    await Notifications.cancelAllScheduledNotificationsAsync();
    const list = remindersFor(me).slice(0, 60); // iOS allows 64 pending
    for (const r of list) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
      });
    }
    return { count: list.length };
  } catch {
    return { count: 0, error: 'Couldn’t set reminders on this device.' };
  }
}

export async function cancelReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // nothing scheduled
  }
}
