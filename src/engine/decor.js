// Sady vybavení místností 9 × 7 dlaždic. y = 0 je zadní stěna, dveře jsou uprostřed na straně y = 7
// (dlaždice x 3–6 u dveří musí zůstat volné). Postavy stojí kolem y = 3.
// solid: true = překážka, kterou hráč obchází.
export const DECOR_SETS = {
  lockers: [
    { kind: 'lockers', x: 0, y: 0, w: 9, h: 0.95, solid: true },
    { kind: 'hooks', x: 0, y: 1.3, w: 0.45, h: 4.2 },
    { kind: 'bench', x: 0.7, y: 3.6, w: 2.2, h: 0.55, solid: true },
    { kind: 'bench', x: 6.4, y: 3.6, w: 2.2, h: 0.55, solid: true },
    { kind: 'towel', x: 7, y: 3.65, w: 0.8, h: 0.45 },
    { kind: 'bag', x: 1.2, y: 4.4, w: 0.8, h: 0.6 },
    { kind: 'shoes', x: 6.6, y: 5.9, w: 2.2, h: 0.7, solid: true },
    { kind: 'mirror', x: 8.6, y: 1.3, w: 0.4, h: 1.8 },
    { kind: 'ball', x: 2.3, y: 5.8, w: 0.6, h: 0.6 },
  ],
  vending: [
    { kind: 'vending', x: 0.3, y: 0, w: 1.4, h: 1.1, solid: true, tone: '#c74a3f' },
    { kind: 'vending', x: 1.9, y: 0, w: 1.4, h: 1.1, solid: true, tone: '#2f6fb0' },
    { kind: 'coffee', x: 5.5, y: 0, w: 1.1, h: 1, solid: true },
    { kind: 'vending', x: 6.8, y: 0, w: 1.4, h: 1.1, solid: true, tone: '#3b8f5a' },
    { kind: 'bin', x: 8.3, y: 0.15, w: 0.6, h: 0.6, solid: true },
    { kind: 'marks', x: 0.5, y: 1.5, w: 2.6, h: 0.5 },
    { kind: 'table', x: 6.8, y: 3.4, w: 1.5, h: 1.5, solid: true },
    { kind: 'table', x: 0.6, y: 3.9, w: 1.3, h: 1.3, solid: true },
    { kind: 'plant', x: 8.1, y: 5.9, w: 0.8, h: 0.8, solid: true },
  ],
  toilets: [
    { kind: 'stalls', x: 0, y: 0, w: 9, h: 2.1, solid: true, count: 4 },
    { kind: 'sinks', x: 0, y: 3, w: 0.8, h: 3.2, solid: true },
    { kind: 'dryer', x: 8.5, y: 3.1, w: 0.5, h: 0.8, solid: true },
    { kind: 'towels', x: 8.55, y: 4.2, w: 0.45, h: 0.7, solid: true },
    { kind: 'bin', x: 8.15, y: 5.4, w: 0.7, h: 0.7, solid: true },
    { kind: 'puddle', x: 5.8, y: 4.6, w: 1.2, h: 0.7 },
    { kind: 'sign', x: 3.7, y: 6.3, w: 1.6, h: 0.5 },
  ],
  // seat: 'bench' | 'corner' = lavička, na kterou si sedne postava s pózou „sit“ (jedna postava na lavičku).
  hallway: [
    { kind: 'windows', x: 0.3, y: 0, w: 8.4, h: 0.35 },
    { kind: 'board', x: 3.9, y: 0.05, w: 2.6, h: 0.45 },
    { kind: 'bench', x: 0.5, y: 0.5, w: 2.6, h: 0.6, solid: true, seat: 'bench' },
    { kind: 'bench', x: 8.15, y: 0.5, w: 0.7, h: 3.2, solid: true, vertical: true, seat: 'corner' },
    { kind: 'plant', x: 7.1, y: 0.3, w: 0.8, h: 0.8, solid: true },
    { kind: 'plant', x: 0.2, y: 5.9, w: 0.8, h: 0.8, solid: true },
    { kind: 'rug', x: 3.2, y: 4.8, w: 2.6, h: 1.2 },
  ],
  commons: [
    { kind: 'shelf', x: 0.15, y: 0, w: 2.6, h: 0.55, solid: true },
    { kind: 'rug', x: 0.2, y: 0.8, w: 3.3, h: 1.9 },
    { kind: 'beanbag', x: 0.4, y: 1.05, w: 1.05, h: 0.95, solid: true, tone: '#d0634f' },
    { kind: 'beanbag', x: 1.75, y: 1.3, w: 1.05, h: 0.95, solid: true, tone: '#4f8fd0' },
    { kind: 'lamp', x: 3, y: 0.1, w: 0.6, h: 0.6, solid: true },
    { kind: 'plant', x: 4.4, y: 0.1, w: 0.8, h: 0.8, solid: true },
    { kind: 'counter', x: 5.6, y: 0, w: 3.4, h: 0.8, solid: true },
    { kind: 'canteen', x: 6.2, y: 1.35, w: 2.4, h: 0.85, solid: true },
    { kind: 'canteen', x: 6.2, y: 4.7, w: 2.4, h: 0.85, solid: true },
    { kind: 'plant', x: 0.2, y: 6, w: 0.8, h: 0.8, solid: true },
  ],
  canteen: [
    { kind: 'counter', x: 0, y: 0, w: 9, h: 0.8, solid: true },
    { kind: 'canteen', x: 0.6, y: 4.2, w: 2.4, h: 0.9, solid: true },
    { kind: 'canteen', x: 6, y: 4.2, w: 2.4, h: 0.9, solid: true },
  ],
  lounge: [
    { kind: 'shelf', x: 3.2, y: 0, w: 2.6, h: 0.55, solid: true },
    { kind: 'rug', x: 2.5, y: 0.8, w: 4, h: 1.8 },
    { kind: 'beanbag', x: 0.4, y: 0.4, w: 1.1, h: 1, solid: true, tone: '#d0634f' },
    { kind: 'beanbag', x: 7.4, y: 0.4, w: 1.1, h: 1, solid: true, tone: '#4f8fd0' },
    { kind: 'plant', x: 0.3, y: 5.9, w: 0.8, h: 0.8, solid: true },
  ],
  gym: [
    { kind: 'court', x: 0.3, y: 0.3, w: 8.4, h: 6.4 },
    { kind: 'bars', x: 0, y: 0, w: 9, h: 0.5, solid: true },
    { kind: 'hoop', x: 3.6, y: 0.5, w: 1.8, h: 0.9 },
    { kind: 'mat', x: 0.4, y: 4.4, w: 2.4, h: 1.4 },
    { kind: 'ball', x: 7.4, y: 4.8, w: 0.6, h: 0.6 },
    { kind: 'ball', x: 6.6, y: 5.5, w: 0.55, h: 0.55 },
  ],
  classroom: [
    { kind: 'blackboard', x: 2, y: 0, w: 5, h: 0.4 },
    { kind: 'desk', x: 6.8, y: 0.8, w: 1.6, h: 0.8, solid: true, tone: '#8a6a48' },
    { kind: 'cupboard', x: 0.15, y: 0.1, w: 1.5, h: 0.6, solid: true },
    ...[0, 1].flatMap((row) => [0.6, 6.2].map((x) => ({ kind: 'desk', x, y: 3 + row * 1.6, w: 2.2, h: 0.6, solid: true, chairs: true }))),
    { kind: 'plant', x: 8.2, y: 6, w: 0.7, h: 0.7, solid: true },
  ],
  plants: [
    { kind: 'plant', x: 0.3, y: 0.3, w: 0.8, h: 0.8, solid: true },
    { kind: 'plant', x: 7.9, y: 0.3, w: 0.8, h: 0.8, solid: true },
  ],
}

// Podlaha podle typu místnosti.
export const FLOORS = { lockers: 'rubber', vending: 'lino', toilets: 'tiles', hallway: 'lino', commons: 'wood', canteen: 'tiles', lounge: 'wood', gym: 'parquet', classroom: 'wood', plants: 'lino' }

const BY_ICON = { shirt: 'lockers', 'cup-soda': 'vending', coffee: 'vending', droplets: 'toilets', 'door-open': 'hallway', armchair: 'lounge', utensils: 'canteen', school: 'classroom', book: 'classroom', dumbbell: 'gym' }
export const decorFor = (l) => (DECOR_SETS[l.decor] ? l.decor : BY_ICON[l.icon] || 'plants')
