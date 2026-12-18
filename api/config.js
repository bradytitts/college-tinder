// GET /api/config → { live, parent, ai } : whether real payments are switched on
// (Roomie+ and boosts), whether the Parent Pass price is set too, and whether
// AI school matching is on (ANTHROPIC_API_KEY set).
import { isLive, itemLive, send } from './_stripe.js';

export default function handler(req, res) {
  send(res, 200, { live: isLive(), parent: itemLive('parent'), ai: !!process.env.ANTHROPIC_API_KEY });
}
