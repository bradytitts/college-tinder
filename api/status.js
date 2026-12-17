// GET /api/status?customer=cus_... → { plus }
// Checked every time the app opens, so a cancelled or failed subscription
// turns Roomie+ off.
import { fail, isCustomerId, isLive, send, stripe } from './_stripe.js';

export default async function handler(req, res) {
  if (!isLive()) return send(res, 503, { error: 'Payments are not set up yet.' });
  const customer = new URL(req.url, 'http://x').searchParams.get('customer');
  if (!isCustomerId(customer)) return send(res, 400, { error: 'Bad customer id' });
  try {
    const subs = await stripe().subscriptions.list({ customer, status: 'all', limit: 10 });
    const plus = subs.data.some((s) => s.status === 'active' || s.status === 'trialing');
    send(res, 200, { plus });
  } catch (e) {
    fail(res, e);
  }
}
