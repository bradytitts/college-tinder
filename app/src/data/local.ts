// Campus-mode money makers. Everything here is SAMPLE content so the screens
// can be tried: replace with real paying businesses and properties.
//  - Sponsored deals: local businesses pay ~$50–300/month to be listed.
//  - Featured apartments: property managers pay per lead (~$25–100) when a
//    student taps "I'm interested" and agrees to be contacted.

export type Deal = { id: string; area: string; emoji: string; business: string; offer: string; code: string };
export type Listing = { id: string; area: string; name: string; beds: string; price: string; perks: string };

// `area` is matched against the user's college area or apartment area; '*' shows everywhere.
export const DEALS: Deal[] = [
  { id: 'deal1', area: '*', emoji: '🍕', business: 'Sample Pizza Co.', offer: '20% off your first order', code: 'ROOMIE20' },
  { id: 'deal2', area: '*', emoji: '🏋️', business: 'Sample Gym', offer: 'First month free for students', code: 'ROOMIEFIT' },
  { id: 'deal3', area: '*', emoji: '☕', business: 'Sample Coffee House', offer: 'Free drink with student ID', code: 'SHOW-ID' },
  { id: 'deal4', area: '*', emoji: '✂️', business: 'Sample Barber & Salon', offer: '$5 off any cut', code: 'ROOMIE5' },
];

export const LISTINGS: Listing[] = [
  { id: 'apt1', area: '*', name: 'Sample Commons', beds: '2–4 bedrooms', price: 'From $650/person', perks: 'Furnished · Shuttle to campus · Pool' },
  { id: 'apt2', area: '*', name: 'Sample Lofts', beds: '1–3 bedrooms', price: 'From $725/person', perks: 'Individual leases · Study rooms' },
];

export const BUSINESS_PAGE = 'partners.html'; // app/public/partners.html, for businesses, property managers and schools
