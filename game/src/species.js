// species.js — the fish that live off the jetty: shape, colour, weight, worth.
// Each species is drawn from its own silhouette recipe in fish-art.js, so a
// catch card and a shape under the water read as the same animal.

export const RARITY_NAMES = ['common', 'uncommon', 'rare', 'legendary'];
export const RARITY_COLORS = ['#b8c7d9', '#7fd08c', '#6db3f2', '#ffc857'];

// body: how deep the flank is; tail: fork | round | crescent; snout: blunt |
// pointed | beak; pattern: stripes | spots | plain | glow; fin: dorsal style.
export const SPECIES = [
  { id: 'minnow',   name: 'Silver Minnow',  rarity: 0, spots: ['jetty', 'cove'],           phases: [0, 1, 2], minKg: 0.08, maxKg: 0.35, coinsPerKg: 14, fight: 0.25,
    body: 0.34, tail: 'fork',     snout: 'pointed', pattern: 'plain',   fin: 'small',
    flank: '#c9d6e2', back: '#7e97ad', belly: '#eef4f8', accent: '#5d7d99' },
  { id: 'perch',    name: 'Amber Perch',    rarity: 0, spots: ['jetty', 'cove'],           phases: [0, 1],    minKg: 0.25, maxKg: 1.10, coinsPerKg: 18, fight: 0.45,
    body: 0.52, tail: 'round',    snout: 'blunt',   pattern: 'stripes', fin: 'spiny',
    flank: '#e8a33d', back: '#9c6420', belly: '#f7dcb0', accent: '#6e4514' },
  { id: 'bream',    name: 'Lantern Bream',  rarity: 0, spots: ['jetty', 'channel'],        phases: [1, 2],    minKg: 0.40, maxKg: 1.60, coinsPerKg: 16, fight: 0.40,
    body: 0.62, tail: 'fork',     snout: 'blunt',   pattern: 'spots',   fin: 'tall',
    flank: '#d9c27a', back: '#8a7434', belly: '#f4ead0', accent: '#5e4f22' },
  { id: 'pike',     name: 'Reed Pike',      rarity: 1, spots: ['cove'],                    phases: [0, 1],    minKg: 0.90, maxKg: 3.40, coinsPerKg: 26, fight: 0.75,
    body: 0.30, tail: 'round',    snout: 'beak',    pattern: 'spots',   fin: 'back',
    flank: '#6f9a52', back: '#3f6030', belly: '#d8e6c4', accent: '#2c4620' },
  { id: 'trout',    name: 'Dusk Trout',     rarity: 1, spots: ['jetty', 'channel'],        phases: [0, 1],    minKg: 0.50, maxKg: 2.20, coinsPerKg: 30, fight: 0.80,
    body: 0.40, tail: 'fork',     snout: 'pointed', pattern: 'spots',   fin: 'small',
    flank: '#c98a6b', back: '#6d5a4a', belly: '#f2e2d4', accent: '#a44a3a' },
  { id: 'catfish',  name: 'Mud Catfish',    rarity: 1, spots: ['cove', 'channel'],         phases: [1, 2],    minKg: 1.20, maxKg: 4.80, coinsPerKg: 24, fight: 0.70,
    body: 0.42, tail: 'round',    snout: 'blunt',   pattern: 'plain',   fin: 'whiskers',
    flank: '#7a7f8c', back: '#454a57', belly: '#c9ccd4', accent: '#2e323c' },
  { id: 'koi',      name: 'Ember Koi',      rarity: 2, spots: ['cove'],                    phases: [0, 2],    minKg: 0.80, maxKg: 2.60, coinsPerKg: 70, fight: 0.65,
    body: 0.48, tail: 'crescent', snout: 'blunt',   pattern: 'spots',   fin: 'flowing',
    flank: '#f2ede2', back: '#e8e0cc', belly: '#ffffff', accent: '#d94f30' },
  { id: 'eel',      name: 'Glass Eel',      rarity: 2, spots: ['channel'],                 phases: [2],       minKg: 0.30, maxKg: 1.10, coinsPerKg: 85, fight: 0.90,
    body: 0.18, tail: 'crescent', snout: 'pointed', pattern: 'glow',    fin: 'ribbon',
    flank: '#9fd8d2', back: '#4a8a8f', belly: '#e2f6f2', accent: '#b8fff2' },
  { id: 'sturgeon', name: 'Old Sturgeon',   rarity: 2, spots: ['channel'],                 phases: [1, 2],    minKg: 3.00, maxKg: 9.50, coinsPerKg: 55, fight: 1.00,
    body: 0.38, tail: 'crescent', snout: 'beak',    pattern: 'plain',   fin: 'armored',
    flank: '#8b93a3', back: '#4c5464', belly: '#d5d9e0', accent: '#39404e' },
  { id: 'moonfish', name: 'Moonfish',       rarity: 3, spots: ['channel', 'jetty'],        phases: [2],       minKg: 1.50, maxKg: 4.20, coinsPerKg: 160, fight: 1.10,
    body: 0.72, tail: 'crescent', snout: 'blunt',   pattern: 'glow',    fin: 'tall',
    flank: '#dfe8f5', back: '#93a8c8', belly: '#ffffff', accent: '#ffd97a' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Which fish is curious about the bobber: spot and time of day gate the pool,
// lure quality shifts the odds toward rarer fish, and a long cast into deep
// water favours the heavy species.
export function pickSpeciesForBite(spotId, phaseIndex, lureTier, castDepth, rand) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId) && s.phases.includes(phaseIndex));
  const usable = pool.length ? pool : SPECIES.filter((s) => s.spots.includes(spotId));
  let total = 0;
  const weights = usable.map((s) => {
    let w = [100, 42, 14, 4][s.rarity];
    w *= 1 + lureTier * 0.55 * s.rarity;          // better lures tempt rarer fish
    w *= 1 + castDepth * 0.35 * Math.min(2, s.maxKg / 3); // deep casts, heavy fish
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < usable.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return usable[i];
  }
  return usable[usable.length - 1];
}

// Weight skews small; the top of the range is a story you tell at the shop.
export function rollWeightKg(species, rand) {
  const t = Math.pow(rand(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  return Math.round(kg * 100) / 100;
}

export function valueInCoins(species, kg) {
  const rarityBonus = [0, 4, 18, 60][species.rarity];
  return Math.max(1, Math.round(kg * species.coinsPerKg + rarityBonus));
}

export function describeCatch(species, kg) {
  const sizeWord = kg > species.maxKg * 0.8 ? 'a whopper of a' : kg < species.minKg * 1.6 ? 'a little' : 'a fine';
  return `${sizeWord} ${species.name}`;
}
