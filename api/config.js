// GET /api/config → { live, parent } : whether real payments are switched on
// (Roomie+ and boosts), and whether the Parent Pass price is set too.
import { isLive, itemLive, send } from './_stripe.js';

export default function handler(req, res) {
  send(res, 200, { live: isLive(), parent: itemLive('parent') });
}
