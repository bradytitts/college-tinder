// School colors, used for match cards and school screens.
// Researched December 2026. `source`:
//   'official'    = from the school's own brand guide
//   'third-party' = official color names, hex from team-color sites (check
//                   the school's brand guide before printing anything)
//   'not-found'   = no published colors found; ROOMIE colors are used
// To add a school: add its id here with a primary and secondary color.

export type SchoolColors = {
  primary: string; // main color (card background)
  secondary: string; // second color (border, badge, highlights)
  names: string; // how people say it, e.g. "Purple & Gold"
  source: 'official' | 'third-party' | 'not-found';
};

export const ROOMIE_COLORS: SchoolColors = {
  primary: '#2A0A5E',
  secondary: '#F2C230',
  names: 'ROOMIE purple & gold',
  source: 'official',
};

export const SCHOOL_COLORS: Record<string, SchoolColors> = {
  // 4-year colleges
  lsu: { primary: '#461D7C', secondary: '#FDD023', names: 'Purple & Gold', source: 'third-party' },
  selu: { primary: '#1A5632', secondary: '#FFC629', names: 'Green & Gold', source: 'official' },
  ull: { primary: '#CE181E', secondary: '#FFFFFF', names: 'Vermilion & White', source: 'third-party' },
  olemiss: { primary: '#14213D', secondary: '#CE1126', names: 'Navy & Red', source: 'third-party' },
  alabama: { primary: '#9E1B32', secondary: '#FFFFFF', names: 'Crimson & White', source: 'official' },
  auburn: { primary: '#0B2341', secondary: '#E87722', names: 'Navy & Orange', source: 'third-party' }, // navy official, orange third-party
  msstate: { primary: '#5D1725', secondary: '#FFFFFF', names: 'Maroon & White', source: 'official' },
  latech: { primary: '#003087', secondary: '#CB333B', names: 'Blue & Red', source: 'official' },
  // Popular out-of-state picks (ids from the nationwide school list)
  'us-228778': { primary: '#BF5700', secondary: '#FFFFFF', names: 'Burnt Orange & White', source: 'official' }, // UT Austin
  'us-228723': { primary: '#500000', secondary: '#FFFFFF', names: 'Maroon & White', source: 'official' }, // Texas A&M
  'us-134130': { primary: '#0021A5', secondary: '#FA4616', names: 'Orange & Blue', source: 'official' }, // Florida
  'us-221759': { primary: '#FF8200', secondary: '#FFFFFF', names: 'Orange & White', source: 'official' }, // Tennessee
  'us-106397': { primary: '#9D2235', secondary: '#FFFFFF', names: 'Cardinal & White', source: 'official' }, // Arkansas
  'us-139959': { primary: '#BA0C2F', secondary: '#000000', names: 'Red & Black', source: 'official' }, // Georgia
  // Community and trade schools
  delgado: { primary: '#006854', secondary: '#F9D616', names: 'Green & Yellow', source: 'official' },
  brcc: { primary: '#012169', secondary: '#FFFFFF', names: 'Blue & White', source: 'official' }, // PMS 280
  ntcc: { ...ROOMIE_COLORS, source: 'not-found' }, // Northshore Technical: no published colors found
};

export function colorsFor(schoolId?: string): SchoolColors | undefined {
  if (!schoolId) return undefined;
  const c = SCHOOL_COLORS[schoolId];
  return c && c.source !== 'not-found' ? c : undefined;
}

// Picks black or white text, whichever is easier to read on `bg`.
export function readableOn(bg: string): string {
  return contrast(bg, '#FFFFFF') >= contrast(bg, '#111111') ? '#FFFFFF' : '#111111';
}

// WCAG contrast ratio between two colors (1 to 21).
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
