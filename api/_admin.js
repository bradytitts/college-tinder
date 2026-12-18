// Admin login for the owner of ROOMIE.
//
// There is one admin: whoever knows ADMIN_PASSWORD (set in Vercel). Logging
// in sets a signed, HttpOnly cookie that lasts 30 days. Changing
// ADMIN_PASSWORD logs every admin session out.
import crypto from 'node:crypto';
import { send } from './_stripe.js';

const COOKIE = 'roomie_admin';
const DAYS = 30;

const key = () => crypto.createHash('sha256').update(`roomie-admin:${process.env.ADMIN_PASSWORD}`).digest();
const sign = (v) => crypto.createHmac('sha256', key()).update(v).digest('base64url');

export const adminEnabled = () => (process.env.ADMIN_PASSWORD ?? '').length >= 12;

export function passwordOk(input) {
  if (!adminEnabled() || typeof input !== 'string') return false;
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

export function sessionCookie() {
  const exp = String(Date.now() + DAYS * 864e5);
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DAYS * 86400}`;
}

export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export function isAdmin(req) {
  if (!adminEnabled()) return false;
  const raw = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw) return false;
  const [exp, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const good = Buffer.from(sign(exp));
  const got = Buffer.from(mac);
  return good.length === got.length && crypto.timingSafeEqual(good, got);
}

// Sends 401 and returns false when the request isn't from a logged-in admin.
export function requireAdmin(req, res) {
  if (isAdmin(req)) return true;
  send(res, 401, { error: 'Log in as admin first' });
  return false;
}
