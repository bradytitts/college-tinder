// GET /api/verify?session_id=cs_... → { paid, item, customer }
// Called when Stripe sends the student back to the app after paying.
import { fail, isLive, isSessionId, send, stripe } from './_stripe.js';

export default async function handler(req, res) {
  if (!isLive()) return send(res, 503, { error: 'Payments are not set up yet.' });
  const id = new URL(req.url, 'http://x').searchParams.get('session_id');
  if (!isSessionId(id)) return send(res, 400, { error: 'Bad session id' });
  try {
    const s = await stripe().checkout.sessions.retrieve(id);
    const paid = s.status === 'complete' && (s.payment_status === 'paid' || s.payment_status === 'no_payment_required');
    const customer = typeof s.customer === 'string' ? s.customer : s.customer?.id ?? null;
    send(res, 200, { paid, item: s.metadata?.item ?? null, customer });
  } catch (e) {
    fail(res, e);
  }
}
