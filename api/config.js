// GET /api/config → { live } : whether real payments are switched on.
import { isLive, send } from './_stripe.js';

export default function handler(req, res) {
  send(res, 200, { live: isLive() });
}
