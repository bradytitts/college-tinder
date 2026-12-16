// Invite links: every shared story carries a personal link. Tapping it opens
// the landing page (landing/index.html), which sends people to the app store
// and remembers the code. If the app is already installed, roomie://invite/CODE
// opens it directly with the code filled in.
//
// TODO before launch: buy a short domain and host landing/ there, then set
// INVITE_BASE_URL to it. The domain below is a placeholder.
import { Linking } from 'react-native';

export const INVITE_BASE_URL = 'https://roomie.app';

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
