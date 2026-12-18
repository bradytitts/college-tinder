// Invite links: every shared story carries a personal link like
// https://your-site/i/BRADY27. ROOMIE is a web app, so tapping it opens the
// app itself in the browser (vercel.json sends /i/* to the app) with the code
// filled in, and the app then offers "Add to Home Screen".
//
// On the web the links use whatever domain the app is served from, so they are
// right automatically once you deploy. FALLBACK_URL is only used in a native
// build; set it to your real domain if you ever make one.
import { Linking, Platform } from 'react-native';

const FALLBACK_URL = 'https://roomie.app';
export const INVITE_BASE_URL =
  Platform.OS === 'web' && typeof window !== 'undefined' && /^https?:/.test(window.location.origin)
    ? window.location.origin
    : FALLBACK_URL;

export const inviteLink = (code: string) => `${INVITE_BASE_URL}/i/${code}`;
export const inviteLinkShort = (code: string) => inviteLink(code).replace(/^https?:\/\//, '');

// Pulls a code out of https://…/i/CODE, …?code=CODE or roomie://invite/CODE.
export function codeFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:\/i\/|invite\/|[?&]code=)([A-Za-z0-9]{3,12})/);
  return m ? m[1].toUpperCase() : null;
}

export async function initialInviteCode(): Promise<string | null> {
  try {
    return codeFromUrl(await Linking.getInitialURL());
  } catch {
    return null;
  }
}
