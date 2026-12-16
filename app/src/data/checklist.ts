// Dorm shopping checklist. Matched roommates split who brings what.
// `shared: true` items only need one per room (fridge, TV, rug...).

export type ChecklistItem = { id: string; name: string; category: string; shared: boolean; search: string };

export const CHECKLIST: ChecklistItem[] = [
  // Shared: one per room
  { id: 'fridge', name: 'Mini fridge', category: 'Shared room stuff', shared: true, search: 'dorm mini fridge with freezer' },
  { id: 'microwave', name: 'Microwave', category: 'Shared room stuff', shared: true, search: 'small microwave dorm' },
  { id: 'tv', name: 'TV', category: 'Shared room stuff', shared: true, search: '32 inch smart tv' },
  { id: 'rug', name: 'Rug', category: 'Shared room stuff', shared: true, search: '5x7 area rug' },
  { id: 'trash', name: 'Trash can', category: 'Shared room stuff', shared: true, search: 'trash can with lid small' },
  { id: 'fan', name: 'Fan', category: 'Shared room stuff', shared: true, search: 'tower fan quiet' },
  { id: 'vacuum', name: 'Small vacuum', category: 'Shared room stuff', shared: true, search: 'cordless stick vacuum' },
  { id: 'coffee', name: 'Coffee maker', category: 'Shared room stuff', shared: true, search: 'single serve coffee maker' },
  { id: 'storage', name: 'Under-bed storage', category: 'Shared room stuff', shared: true, search: 'under bed storage bins' },
  // Each person
  { id: 'sheets', name: 'Twin XL sheets', category: 'Bedding (each)', shared: false, search: 'twin xl sheets' },
  { id: 'topper', name: 'Mattress topper (Twin XL)', category: 'Bedding (each)', shared: false, search: 'twin xl mattress topper' },
  { id: 'comforter', name: 'Comforter (Twin XL)', category: 'Bedding (each)', shared: false, search: 'twin xl comforter' },
  { id: 'pillows', name: 'Pillows', category: 'Bedding (each)', shared: false, search: 'bed pillows 2 pack' },
  { id: 'towels', name: 'Towels', category: 'Bath (each)', shared: false, search: 'bath towel set' },
  { id: 'caddy', name: 'Shower caddy', category: 'Bath (each)', shared: false, search: 'shower caddy portable' },
  { id: 'shoes', name: 'Shower shoes', category: 'Bath (each)', shared: false, search: 'shower sandals' },
  { id: 'lamp', name: 'Desk lamp', category: 'Desk & tech (each)', shared: false, search: 'led desk lamp' },
  { id: 'surge', name: 'Surge protector', category: 'Desk & tech (each)', shared: false, search: 'surge protector power strip' },
  { id: 'hangers', name: 'Hangers', category: 'Desk & tech (each)', shared: false, search: 'slim velvet hangers' },
  { id: 'hamper', name: 'Laundry hamper', category: 'Desk & tech (each)', shared: false, search: 'laundry hamper collapsible' },
];

// Commonly banned in dorms. Every school's list is different, so the app
// tells students to check their own school's rules.
export const OFTEN_BANNED = ['Candles', 'Space heaters', 'Extension cords (use a surge protector)', 'Hot plates and toasters', 'String lights that plug into the wall (some schools)'];

export type Claim = 'me' | 'them' | 'both' | 'skip';
