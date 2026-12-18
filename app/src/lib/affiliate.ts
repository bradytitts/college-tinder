// Shopping links for the dorm checklist. ROOMIE earns a commission when
// people buy through these links; users pay nothing extra.
//
// TODO before launch:
//  - Amazon: join Amazon Associates and put your tracking ID in AMAZON_TAG.
//  - Target: join Target Partners (through Impact) and swap targetLink for
//    the tracking link format they give you.
// Both programs require the disclosure below to be shown near the links.

export const AMAZON_TAG = 'roomie-20'; // placeholder tracking ID

export const amazonLink = (query: string) =>
  `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AMAZON_TAG}`;

export const targetLink = (query: string) => `https://www.target.com/s?searchTerm=${encodeURIComponent(query)}`;

export const DISCLOSURE = 'ROOMIE may earn a commission when you buy through these links, at no extra cost to you.';
