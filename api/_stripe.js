// Shared helpers for the payment functions. Files starting with _ are not
// endpoints on Vercel.
//
// Set these in Vercel → Project → Settings → Environment Variables:
//   STRIPE_SECRET_KEY    sk_live_... (or sk_test_... while testing)
//   STRIPE_PRICE_PLUS    price_... for Roomie+ ($1.99/month, recurring)
//   STRIPE_PRICE_BOOST   price_... for a Boost ($0.99, one time)
//   STRIPE_PRICE_PARENT  price_... for the Parent Pass ($4.99, one time). Optional:
//                        without it, parents see the Parent Pass in demo mode.
// The secret key stays on the server. Never put it in the app's code.
import Stripe from 'stripe';

export const ITEMS = {
  plus: { env: 'STRIPE_PRICE_PLUS', mode: 'subscription' },
  boost: { env: 'STRIPE_PRICE_BOOST', mode: 'payment' },
  parent: { env: 'STRIPE_PRICE_PARENT', mode: 'payment', returnPath: '/parent' },
};

export function isLive() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PLUS && process.env.STRIPE_PRICE_BOOST);
}

export function itemLive(item) {
  return isLive() && Boolean(ITEMS[item] && process.env[ITEMS[item].env]);
}

let client = null;
export function stripe() {
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

// Redirects only ever go back to this same site.
export function siteUrl(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (String(host).startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export const isCustomerId = (v) => typeof v === 'string' && /^cus_[A-Za-z0-9]+$/.test(v);
export const isSessionId = (v) => typeof v === 'string' && /^cs_(test|live)_[A-Za-z0-9]+$/.test(v);

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { return {}; }
}

export function fail(res, e) {
  console.error(e);
  send(res, 500, { error: 'Payment service error. Nobody was charged.' });
}
