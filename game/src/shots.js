// shots.js — deterministic screenshot states (?shot=cover|bite|catch|shop).
// Each one arranges the real game state mid-action and freezes it, so the
// screenshots are honest renders of the game's own code: a fish leaping on
// a taut line, a bite telegraphed, a catch counted, a day worth counting.

import { speciesById, valueInCoins } from './species.js';
import { spotById } from './spots.js';
import { createFight } from './reel-fight.js';
import { WATER_Y } from './sky-water.js';

function seededRand(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function catchRecord(id, kg, spotName, phaseName) {
  const species = speciesById(id);
  return { species, kg, coins: valueInCoins(species, kg), spotName, phaseName };
}

// A believable evening so far: seven fish in the log, four still in the creel.
function seedEvening(state) {
  state.log = [
    catchRecord('minnow', 0.24, 'The Jetty', 'Golden hour'),
    catchRecord('perch', 0.86, 'The Jetty', 'Golden hour'),
    catchRecord('perch', 1.02, 'Reed Cove', 'Golden hour'),
    catchRecord('pike', 2.35, 'Reed Cove', 'Dusk'),
    catchRecord('bream', 1.18, 'The Jetty', 'Dusk'),
    catchRecord('trout', 1.64, 'Deep Channel', 'Dusk'),
    catchRecord('catfish', 3.10, 'Reed Cove', 'Lantern night'),
  ];
  state.creel = state.log.slice(3);
  state.caught = state.log.length;
  state.coins = 148;
  state.gear = { rod: 1, line: 1, lure: 1 };
}

export function applyShotState(state, name, helpers) {
  state.time = 12.34;
  state.rand = seededRand(4242);
  if (name === 'cover') shotCover(state, helpers);
  else if (name === 'bite') shotBite(state, helpers);
  else if (name === 'catch') shotCatch(state, helpers);
  else if (name === 'shop') shotShop(state, helpers);
}

// Cover: mid-fight at dusk, a Dusk Trout leaping on a singing line,
// catch count and coins in the top bar, tension meter hot.
function shotCover(state, helpers) {
  seedEvening(state);
  state.spotId = 'jetty';
  state.fisherX = spotById('jetty').fisherX;
  state.phaseOverride = 1;
  state.mode = 'fighting';
  state.holding = false;
  state.lean = -0.35;
  const trout = speciesById('trout');
  const fight = createFight(trout, 1.92, 14, seededRand(99));
  fight.mood = 'run';
  fight.tension = 1.02;      // of a 1.35 cap: singing, orange
  fight.stamina = 0.46;
  fight.leap = 0.38;         // airborne, still rising head-first
  fight.startDistance = 17;
  state.fight = fight;
  state.bend = 0.76;
  helpers.splashAt(820, true);
  state.ripples.push({ x: 820, r: 46, alpha: 0.7, speed: 0 });
  state.ripples.push({ x: 820, r: 78, alpha: 0.45, speed: 0 });
  helpers.showBanner('HOOKED!', 'Dusk Trout — read the fish, mind the tension.', '#ffc857', 2);
  state.banner.age = 0.5;
}

// Bite: golden hour at Reed Cove, bobber plunging, rings spreading, the
// Reed Pike visible under the surface, spot signs along the jetty.
function shotBite(state, helpers) {
  seedEvening(state);
  state.caught = 2;
  state.log = state.log.slice(0, 2);
  state.creel = state.log.slice();
  state.coins = 41;
  state.gear = { rod: 0, line: 0, lure: 1 };
  state.spotId = 'cove';
  state.fisherX = spotById('cove').fisherX;
  state.phaseOverride = 0;
  state.mode = 'bite';
  state.lean = 0;
  state.bend = 0.22;
  state.bobber = { x: 905, dip: 16, targetDip: 17 };
  state.pending = {
    species: speciesById('pike'), kg: 2.35, stage: 'bite', timer: 0.7,
    nibblesLeft: 0, quality: 0.9, approachX: 880,
  };
  state.ripples.push({ x: 905, r: 30, alpha: 0.85, speed: 0 });
  state.ripples.push({ x: 905, r: 58, alpha: 0.6, speed: 0 });
  state.ripples.push({ x: 905, r: 92, alpha: 0.38, speed: 0 });
  helpers.splashAt(905);
  state.droplets.forEach((d) => { d.age = d.life * 0.35; d.y = WATER_Y - 12 - Math.abs(d.vy) * 0.08; });
}

// Catch: the card lands big — Ember Koi, weight, worth, rarity, catch #8 —
// over the lantern-lit cove, with the count in the top bar.
function shotCatch(state, helpers) {
  seedEvening(state);
  const koi = catchRecord('koi', 2.18, 'Reed Cove', 'Lantern night');
  state.log.push(koi);
  state.creel.push(koi);
  state.caught = state.log.length;
  state.spotId = 'cove';
  state.fisherX = spotById('cove').fisherX;
  state.phaseOverride = 2;
  state.mode = 'caught';
  state.lastCatch = koi;
  state.lean = 0.1;
  helpers.splashAt(state.fisherX + 150, true);
  state.ripples.push({ x: state.fisherX + 150, r: 52, alpha: 0.6, speed: 0 });
}

// Shop: lantern night, gear ladder with prices and effects, creel to sell,
// and the day log totalling what the evening was worth.
function shotShop(state) {
  seedEvening(state);
  const koi = catchRecord('koi', 2.18, 'Reed Cove', 'Lantern night');
  const eel = catchRecord('eel', 0.74, 'Deep Channel', 'Lantern night');
  state.log.push(koi, eel);
  state.creel = [state.log[5], state.log[6], koi, eel];
  state.caught = state.log.length;
  state.coins = 320;
  state.spotId = 'channel';
  state.fisherX = spotById('channel').fisherX;
  state.phaseOverride = 2;
  state.mode = 'shop';
  state.shopReturn = 'idle';
}
