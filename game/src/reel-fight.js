// reel-fight.js — the part you read, not mash.
// A hooked fish cycles between running (line screams out, let it go),
// thrashing (hold steady), and tiring (reel hard). Tension is the contract:
// reel against a run and the line snaps; never reel and it shakes free.

export const LINE_TIERS = [
  { name: 'Twine line',    tensionCap: 1.0,  reelSpeed: 1.0 },
  { name: 'Braided line',  tensionCap: 1.35, reelSpeed: 1.18 },
  { name: 'Moonthread',    tensionCap: 1.8,  reelSpeed: 1.4 },
];

export function createFight(species, kg, startDistance, rand) {
  const strength = species.fight * (0.55 + kg / species.maxKg * 0.75);
  return {
    species, kg,
    distance: startDistance,       // metres of line out; land at <= 1.2
    startDistance,
    tension: 0.25,                 // 0 slack .. 1 snapping (scaled by line tier)
    stamina: 1,                    // drains while you play it right
    mood: 'run',                   // run | thrash | tire
    moodLeft: 0.9 + rand() * 0.8,
    moodTotal: 1.4,
    leap: 0,                       // 0..1 leap arc progress, 0 = in the water
    leapCooldown: 1.6 + rand() * 2,
    shakeFree: 0,                  // builds when you ignore a tiring fish
    strength,
    rand,
  };
}

const MOOD_NEXT = { run: ['thrash', 'tire'], thrash: ['run', 'tire'], tire: ['run', 'thrash'] };

function nextMood(fight) {
  const options = MOOD_NEXT[fight.mood];
  // A worn-out fish tires more often; a fresh one loves to run.
  const tireBias = 1 - fight.stamina;
  let mood = options[0];
  if (options.includes('tire') && fight.rand() < 0.35 + tireBias * 0.5) mood = 'tire';
  else if (fight.rand() < 0.5) mood = options[1];
  fight.mood = mood;
  const base = mood === 'run' ? 1.15 : mood === 'thrash' ? 1.5 : 1.9;
  fight.moodTotal = base * (0.75 + fight.rand() * 0.6) * (mood === 'run' ? 0.7 + fight.stamina * 0.6 : 1);
  fight.moodLeft = fight.moodTotal;
}

// Advance the fight one tick. reeling = player holding. Returns an event
// string when something decisive happens: 'landed' | 'snapped' | 'escaped'
// | 'leap' | null.
export function stepFight(fight, reeling, lineTier, dt) {
  const cap = LINE_TIERS[lineTier].tensionCap;
  const reel = LINE_TIERS[lineTier].reelSpeed;
  fight.moodLeft -= dt;
  if (fight.moodLeft <= 0) nextMood(fight);

  let event = null;
  if (fight.leap > 0) {
    fight.leap = Math.min(1, fight.leap + dt / 0.85);
    if (fight.leap >= 1) { fight.leap = 0; event = 'splashdown'; }
  } else {
    fight.leapCooldown -= dt;
    if (fight.leapCooldown <= 0 && fight.mood !== 'tire') {
      fight.leap = 0.001;
      fight.leapCooldown = 2.2 + fight.rand() * 2.6;
      event = 'leap';
    }
  }

  const s = fight.strength;
  if (fight.mood === 'run') {
    fight.distance += dt * (2.6 + s * 3.4) * (reeling ? 0.55 : 1);
    fight.tension += dt * (reeling ? 0.85 * s : -0.55);
    if (!reeling) fight.stamina -= dt * 0.055; // letting it run wears it out
  } else if (fight.mood === 'thrash') {
    fight.distance += dt * (reeling ? -2.1 * reel : 0.7 * s);
    fight.tension += dt * (reeling ? 0.34 * s : -0.8);
    if (reeling) fight.stamina -= dt * 0.05;
  } else { // tire: the window you were waiting for
    fight.distance += dt * (reeling ? -4.3 * reel : 0.25);
    fight.tension += dt * (reeling ? 0.1 : -0.9);
    if (reeling) { fight.stamina -= dt * 0.09; fight.shakeFree = Math.max(0, fight.shakeFree - dt * 0.6); }
    else fight.shakeFree += dt * 0.13; // ignore it and it works the hook loose
  }

  fight.tension = Math.max(0.04, fight.tension);
  fight.stamina = Math.max(0, fight.stamina);
  fight.distance = Math.min(34, fight.distance);

  if (fight.tension >= cap) return 'snapped';
  if (fight.shakeFree >= 1) return 'escaped';
  if (fight.distance <= 1.2) return 'landed';
  return event;
}

export function moodLabel(fight) {
  return {
    run: 'IT RUNS — let the line go!',
    thrash: 'Thrashing — hold steady…',
    tire: 'It tires — REEL NOW!',
  }[fight.mood];
}

// Line colour tells the tension story before the meter does.
export function tensionColor(tension, cap) {
  const t = Math.min(1, tension / cap);
  if (t < 0.45) return 'rgba(240,244,248,0.9)';
  if (t < 0.7) return '#ffd97a';
  if (t < 0.88) return '#ff9a4d';
  return '#ff5340';
}

export function tensionWord(tension, cap) {
  const t = tension / cap;
  if (t < 0.4) return 'easy';
  if (t < 0.65) return 'taut';
  if (t < 0.85) return 'singing';
  return 'ABOUT TO SNAP';
}
