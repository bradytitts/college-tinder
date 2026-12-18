// /api/admin/session
//   GET    → { enabled, admin, instagram, storage, ai }  what's set up
//   POST   { password } → logs in (sets the admin cookie)
//   DELETE → logs out
import { send, readJson } from '../_stripe.js';
import { adminEnabled, clearCookie, isAdmin, passwordOk, sessionCookie } from '../_admin.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const admin = isAdmin(req);
    return send(res, 200, {
      enabled: adminEnabled(),
      admin,
      // Only tell a logged-in admin which keys are set.
      ...(admin && {
        instagram: !!(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_USER_ID),
        storage: !!process.env.BLOB_READ_WRITE_TOKEN,
        ai: !!process.env.ANTHROPIC_API_KEY,
      }),
    });
  }
  if (req.method === 'POST') {
    if (!adminEnabled()) return send(res, 503, { error: 'Set ADMIN_PASSWORD (12+ characters) in Vercel first' });
    const { password } = await readJson(req);
    if (!passwordOk(password)) {
      await new Promise((r) => setTimeout(r, 1000)); // slows down password guessing
      return send(res, 401, { error: 'Wrong password' });
    }
    res.setHeader('Set-Cookie', sessionCookie());
    return send(res, 200, { admin: true });
  }
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', clearCookie());
    return send(res, 200, { admin: false });
  }
  return send(res, 405, { error: 'Method not allowed' });
}
