// POST /api/portal { customer: 'cus_...' } → { url }
// Stripe's page where students update their card or cancel Roomie+.
import { fail, isCustomerId, isLive, readJson, send, siteUrl, stripe } from './_stripe.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!isLive()) return send(res, 503, { error: 'Payments are not set up yet.' });
  const { customer } = await readJson(req);
  if (!isCustomerId(customer)) return send(res, 400, { error: 'Bad customer id' });
  try {
    const s = await stripe().billingPortal.sessions.create({ customer, return_url: `${siteUrl(req)}/` });
    send(res, 200, { url: s.url });
  } catch (e) {
    fail(res, e);
  }
}
