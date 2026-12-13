// spots.js — where you can stand, and how the evening moves.
// Three spots trade depth against cover; three phases of dusk change which
// fish are awake and how the whole scene is lit.

export const SPOTS = [
  {
    id: 'jetty', name: 'The Jetty', key: '1',
    blurb: 'Open water off the planks. Honest fish, honest fights.',
    depth: 0.45, biteSpeed: 1.0, spookiness: 0.35,
    signX: 352, fisherX: 252,
  },
  {
    id: 'cove', name: 'Reed Cove', key: '2',
    blurb: 'Shallow and weedy. Pike and koi hide in the reeds.',
    depth: 0.22, biteSpeed: 1.25, spookiness: 0.6,
    signX: 572, fisherX: 470,
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    blurb: 'The dark water past the buoy. Slow bites, heavy fish.',
    depth: 0.9, biteSpeed: 0.7, spookiness: 0.25,
    signX: 800, fisherX: 700,
  },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// The evening advances one phase every few landed fish, then holds at night.
export const PHASES = [
  { id: 'golden',  name: 'Golden hour',   catchesToNext: 3 },
  { id: 'dusk',    name: 'Dusk',          catchesToNext: 3 },
  { id: 'lantern', name: 'Lantern night', catchesToNext: Infinity },
];

export function phaseForCatchCount(landed) {
  if (landed < PHASES[0].catchesToNext) return 0;
  if (landed < PHASES[0].catchesToNext + PHASES[1].catchesToNext) return 1;
  return 2;
}

export function phaseHint(phaseIndex) {
  return [
    'Perch and trout are feeding in the last light.',
    'Bream rise, catfish stir. The lantern comes out soon.',
    'Glass eels and the Moonfish only show after dark.',
  ][phaseIndex];
}
