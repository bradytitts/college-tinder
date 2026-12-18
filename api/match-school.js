// POST /api/match-school  { query, candidates: [{ id, name, city, state }] }
//
// Figures out which school a student meant when the on-phone search isn't
// sure ("bama", "the U in Miami", "oxford uni"). Claude picks one of the
// candidates the app already found, or names the real school so the app can
// look it up, or cleans up the name of a school that isn't in the US list so
// it can be added.
//
// Turned on by setting ANTHROPIC_API_KEY in Vercel. Without it this returns
// 503 and the app just offers "Add it as a new school".
import Anthropic from '@anthropic-ai/sdk';
import { fail, readJson, send } from './_stripe.js';

const MODEL = process.env.ROOMIE_AI_MODEL || 'claude-opus-5-5';

const SYSTEM = `You help high school seniors find their college in a roommate app.
A student typed the name of the school they plan to attend. It may be a nickname, abbreviation, misspelling, or partial name.
You also get up to 12 candidate schools from the US Department of Education list, each with an id.

Decide which school the student meant:
- If one of the candidates is clearly it, return its id in matchId.
- If none of the candidates is it but you know the real school, leave matchId null and give its full official name in officialName (for US schools, the name as the Department of Education lists it, e.g. "The University of Alabama"), and its "City, State" or "City, Country" in place.
- If the text isn't a real school, or you can't tell which school it is, return matchId null, officialName empty, and a short note asking for more detail (for example the city).
Keep notes under 15 words, friendly, written to the student. Never invent a school.`;

const SCHEMA = {
  type: 'object',
  properties: {
    matchId: { type: ['string', 'null'] },
    officialName: { type: 'string' },
    place: { type: 'string' },
    inUS: { type: 'boolean' },
    note: { type: 'string' },
  },
  required: ['matchId', 'officialName', 'place', 'inUS', 'note'],
  additionalProperties: false,
};

const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return send(res, 503, { error: 'AI matching is not set up' });

  try {
    const body = await readJson(req);
    const query = clip(body.query, 100).trim();
    if (query.length < 2) return send(res, 400, { error: 'Type a school name' });
    const candidates = (Array.isArray(body.candidates) ? body.candidates : []).slice(0, 12).map((c) => ({
      id: clip(c.id, 40),
      name: clip(c.name, 120),
      place: `${clip(c.city, 60)}, ${clip(c.state, 30)}`,
    }));
    const ids = new Set(candidates.map((c) => c.id));

    const client = new Anthropic();
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 1024,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Student typed: ${JSON.stringify(query)}\n\nCandidates:\n${
            candidates.map((c) => `${c.id} | ${c.name} | ${c.place}`).join('\n') || '(none)'
          }`,
        },
      ],
    });

    if (msg.stop_reason === 'refusal') return send(res, 200, { matchId: null, officialName: '', note: 'Try typing the full school name.' });
    const text = msg.content.find((b) => b.type === 'text')?.text ?? '{}';
    const out = JSON.parse(text);
    return send(res, 200, {
      matchId: out.matchId && ids.has(out.matchId) ? out.matchId : null,
      officialName: clip(out.officialName, 120),
      place: clip(out.place, 80),
      inUS: !!out.inUS,
      note: clip(out.note, 120),
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'Busy, try again in a minute' });
    return fail(res, e);
  }
}
