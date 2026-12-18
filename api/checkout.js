// POST /api/checkout { item: 'plus' | 'boost' | 'parent', customer?: 'cus_...' } → { url }
// Opens Stripe's secure checkout page. Apple Pay (Safari / iPhone), Google Pay
// (Chrome / Android), Link and cards show up automatically based on the
// payment methods turned on in the Stripe dashboard.
import { ITEMS, fail, isCustomerId, itemLive, readJson, send, siteUrl, stripe } from './_stripe.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const { item, customer } = await readJson(req);
  const conf = ITEMS[item];
  if (!conf) return send(res, 400, { error: 'Unknown item' });
  if (!itemLive(item)) return send(res, 503, { error: 'Payments are not set up yet.' });
  // Where Stripe sends them afterwards: the app, or the parent page.
  const back = `${siteUrl(req)}${conf.returnPath ?? '/'}`;
  try {
    const params = {
      mode: conf.mode,
      line_items: [{ price: process.env[conf.env], quantity: 1 }],
      success_url: `${back}?paid={CHECKOUT_SESSION_ID}`,
      cancel_url: `${back}?paid=cancel`,
      allow_promotion_codes: true,
      metadata: { item },
    };
    if (isCustomerId(customer)) params.customer = customer;
    else if (conf.mode === 'payment') params.customer_creation = 'always';
    if (conf.mode === 'subscription') params.subscription_data = { metadata: { item } };
    const session = await stripe().checkout.sessions.create(params);
    send(res, 200, { url: session.url });
  } catch (e) {
    fail(res, e);
  }
}
