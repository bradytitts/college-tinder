import { Platform } from 'react-native';

// How ROOMIE takes money from students: Stripe Checkout, on the web.
//
// Tapping "Get Roomie+" or "Boost me" opens Stripe's secure checkout page,
// which shows Apple Pay on iPhone/Safari, Google Pay on Android/Chrome, and
// card entry for everyone. Stripe deposits the money in your bank account.
// No App Store or Google Play account needed.
//
// The server side is in /api (runs on Vercel). Until the Stripe keys are set
// there, /api/config says live: false and the app stays in demo mode (buttons
// work, nobody is charged). Setup: docs/GETTING_PAID.md

export type Item = 'plus' | 'boost' | 'parent';
const ITEMS: Item[] = ['plus', 'boost', 'parent'];

const CUSTOMER_KEY = 'roomie-stripe-customer';
const USED_KEY = 'roomie-stripe-sessions';

const web = Platform.OS === 'web' && typeof window !== 'undefined';

function get(key: string): string | null {
  try { return web ? localStorage.getItem(key) : null; } catch { return null; }
}
function set(key: string, value: string) {
  try { if (web) localStorage.setItem(key, value); } catch {}
}

export const stripeCustomer = () => get(CUSTOMER_KEY);

type Config = { live: boolean; parent: boolean; ai: boolean };
let configCache: Promise<Config> | null = null;
function config(): Promise<Config> {
  if (!web) return Promise.resolve({ live: false, parent: false, ai: false });
  if (!configCache) {
    configCache = fetch('/api/config')
      .then((r): Promise<Partial<Config>> => (r.ok ? r.json() : Promise.resolve({})))
      .then((j) => ({ live: !!j.live, parent: !!j.parent, ai: !!j.ai }))
      .catch(() => ({ live: false, parent: false, ai: false }));
  }
  return configCache;
}

/** Are real payments switched on? (false on a phone build or local dev) */
export const paymentsLive = (): Promise<boolean> => config().then((c) => c.live);
/** Is the Parent Pass for sale (its Stripe price is set)? */
export const parentPassLive = (): Promise<boolean> => config().then((c) => c.parent);
/** Is AI school matching on (ANTHROPIC_API_KEY set on the server)? */
export const aiMatchLive = (): Promise<boolean> => config().then((c) => c.ai);

export type BuyResult = { demo: true } | { redirecting: true } | { error: string };

/** Starts checkout. In demo mode returns { demo: true } and the caller grants the item. */
export async function startCheckout(item: Item): Promise<BuyResult> {
  const live = item === 'parent' ? await parentPassLive() : await paymentsLive();
  if (!live) return { demo: true };
  try {
    const r = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item, customer: item === 'parent' ? null : stripeCustomer() }),
    });
    const j = await r.json();
    if (!r.ok || !j.url) return { error: j.error ?? 'Checkout is not available right now. You were not charged.' };
    window.location.assign(j.url);
    return { redirecting: true };
  } catch {
    return { error: 'No connection. You were not charged.' };
  }
}

/**
 * Run once when the app opens. If Stripe just sent the student back
 * (?paid=cs_...), confirms the payment with the server and returns what was
 * bought. Each payment is only counted once.
 */
export async function handleCheckoutReturn(): Promise<{ item: Item } | { cancelled: true } | null> {
  if (!web) return null;
  const url = new URL(window.location.href);
  const paid = url.searchParams.get('paid');
  if (!paid) return null;
  url.searchParams.delete('paid');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  if (paid === 'cancel') return { cancelled: true };

  const used: string[] = JSON.parse(get(USED_KEY) ?? '[]');
  if (used.includes(paid)) return null;
  try {
    const r = await fetch(`/api/verify?session_id=${encodeURIComponent(paid)}`);
    const j = await r.json();
    if (!r.ok || !j.paid) return null;
    if (j.customer && j.item !== 'parent') set(CUSTOMER_KEY, j.customer);
    set(USED_KEY, JSON.stringify([...used, paid].slice(-50)));
    return ITEMS.includes(j.item) ? { item: j.item } : null;
  } catch {
    return null;
  }
}

/** Does this person have an active Roomie+ subscription? null = unknown (demo, offline). */
export async function hasPlus(): Promise<boolean | null> {
  const customer = stripeCustomer();
  if (!customer || !(await paymentsLive())) return null;
  try {
    const r = await fetch(`/api/status?customer=${encodeURIComponent(customer)}`);
    if (!r.ok) return null;
    return !!(await r.json()).plus;
  } catch {
    return null;
  }
}

/** Opens Stripe's page to update the card or cancel. */
export async function manageSubscription(): Promise<string | null> {
  const customer = stripeCustomer();
  if (!customer) return 'No subscription found on this device.';
  try {
    const r = await fetch('/api/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer }),
    });
    const j = await r.json();
    if (!r.ok || !j.url) return j.error ?? 'Could not open billing. Try again.';
    window.location.assign(j.url);
    return null;
  } catch {
    return 'No connection.';
  }
}
