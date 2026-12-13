// main.js — Dusk Jetty: the game loop and state machine.
// One verb (hold) carries the whole game: hold to charge the cast, release
// to throw, press on the dip to set the hook, hold and release to play the
// fish. Spots, dusk phases, gear and the day log give the evening its shape.

import { SPOTS, spotById, PHASES, phaseForCatchCount, phaseHint } from './spots.js';
import { pickSpeciesForBite, rollWeightKg, valueInCoins } from './species.js';
import { VIEW_W, VIEW_H, WATER_Y, JETTY_Y, drawSky, drawWater, drawJetty, drawSpotSigns, drawReedsAndRocks } from './sky-water.js';
import { drawFish, drawFishUnderWater } from './fish-art.js';
import { drawFisher, rodTipFor } from './fisher.js';
import { chargeState, launchVelocity, stepProjectile, predictLanding, castQuality } from './cast.js';
import { createFight, stepFight, moodLabel, tensionColor, LINE_TIERS } from './reel-fight.js';
import { drawTopBar, drawPrompt, drawPowerMeter, drawFightMeters, drawBanner, drawCatchCard } from './hud.js';
import { GEAR_SHOP, LURE_TIERS, creelValue, drawShopAndLog, shopLayout } from './shop-log.js';
import { attachInput, pointInRect } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { applyShotState } from './shots.js';

const canvas = document.getElementById('pond');
const ctx = canvas.getContext('2d');

// Small seeded RNG so screenshot states and ambient life are reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const state = {
  mode: 'idle',            // idle | charging | casting | waiting | bite | fighting | caught | shop
  shopReturn: 'idle',
  spotId: 'jetty',
  phaseOverride: null,     // screenshot states pin the phase
  coins: 25,
  caught: 0,
  creel: [],
  log: [],
  gear: { rod: 0, line: 0, lure: 0 },
  fisherX: spotById('jetty').fisherX,
  lean: 0,
  bend: 0,
  holdSeconds: 0,
  holding: false,
  ball: null,              // flying bobber {x,y,vx,vy,spin}
  bobber: null,            // floating bobber {x, dip, targetDip}
  pending: null,           // the curious fish {species, kg, stage, timer, nibblesLeft, approachX}
  fight: null,
  lastCatch: null,
  banner: null,            // {text, sub, color, age, life}
  ripples: [],
  droplets: [],
  ambient: [],
  time: 0,
  frozen: false,
  reelClickTimer: 0,
  rand: mulberry32(20261213),
};

function phase() {
  return state.phaseOverride !== null ? state.phaseOverride : phaseForCatchCount(state.caught);
}
function spot() { return spotById(state.spotId); }
function pose() {
  if (state.mode === 'charging') return 'charging';
  if (state.mode === 'casting') return 'casting';
  if (state.mode === 'waiting' || state.mode === 'bite') return 'waiting';
  if (state.mode === 'fighting') return 'fighting';
  return 'idle';
}

function showBanner(text, sub, color, life = 1.7) {
  state.banner = { text, sub, color, age: 0, life };
}

function splashAt(x, big = false) {
  const n = big ? 34 : 16;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (state.rand() - 0.5) * 1.5;
    const sp = (big ? 190 : 120) * (0.4 + state.rand() * 0.8);
    state.droplets.push({
      x, y: WATER_Y + 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.55 + state.rand() * 0.4, age: 0, r: 1.6 + state.rand() * 2.6,
    });
  }
  state.ripples.push({ x, r: 6, alpha: 0.75, speed: big ? 130 : 85 });
  state.ripples.push({ x, r: 2, alpha: 0.55, speed: big ? 80 : 55 });
}

// Ambient fish drifting under the surface, so the water is alive before you
// cast and you can see what a spot holds.
function seedAmbient() {
  state.ambient = [];
  const r = mulberry32(777);
  for (let i = 0; i < 9; i++) {
    const sp = pickSpeciesForBite(['jetty', 'cove', 'channel'][i % 3], i % 3, 1, 0.5, r);
    state.ambient.push({
      species: sp,
      x: 120 + r() * 1060,
      y: WATER_Y + 78 + r() * 230,
      dir: r() > 0.5 ? 1 : -1,
      speed: 14 + r() * 26,
      len: 36 + r() * 44,
      phase: r() * Math.PI * 2,
    });
  }
}
seedAmbient();

// ---------- the verb: press / release ----------

function press() {
  ensureAudio();
  state.holding = true;
  if (state.mode === 'idle') {
    state.mode = 'charging';
    state.holdSeconds = 0;
  } else if (state.mode === 'bite') {
    hookFish();
  } else if (state.mode === 'waiting') {
    spookFish();
  } else if (state.mode === 'caught') {
    state.mode = 'idle';
    state.lastCatch = null;
  }
}

function release() {
  state.holding = false;
  if (state.mode === 'charging') launchCast();
}

function launchCast() {
  const { power, angle } = chargeState(state.holdSeconds, state.gear.rod);
  const tip = rodTipFor(state.fisherX, 'casting', 0.6, 0.15, state.gear.rod);
  const v = launchVelocity(Math.max(0.12, power), angle, state.gear.rod);
  state.ball = { x: tip.tipX, y: tip.tipY, vx: v.vx, vy: v.vy, spin: 0, power };
  state.mode = 'casting';
  state.lean = 0.7;
  sfx.castWhoosh();
}

function splashDown() {
  const landX = Math.max(430, Math.min(1240, state.ball.x));
  state.ball = null;
  state.bobber = { x: landX, dip: 0, targetDip: 0 };
  state.mode = 'waiting';
  splashAt(landX);
  sfx.plip();
  // Who is down there? Spot, phase, lure and cast depth decide.
  const quality = castQuality(landX, spot());
  const species = pickSpeciesForBite(state.spotId, phase(), LURE_TIERS[state.gear.lure].rarityPull, quality, state.rand);
  const kg = rollWeightKg(species, state.rand);
  const waitBase = (2.6 + state.rand() * 3.2) / (spot().biteSpeed * LURE_TIERS[state.gear.lure].biteSpeed);
  state.pending = {
    species, kg, stage: 'approach', timer: waitBase * (1.25 - quality * 0.45),
    nibblesLeft: 1 + Math.floor(state.rand() * 3), quality,
    approachX: landX + (state.rand() > 0.5 ? 260 : -260),
  };
}

function spookFish() {
  // Struck at a nibble: the fish bolts and the line comes back empty.
  state.mode = 'idle';
  state.bobber = null;
  state.pending = null;
  showBanner('SPOOKED!', 'That was only a nibble — wait for the real dip.', '#ff9a4d');
  sfx.spooked();
}

function hookFish() {
  const p = state.pending;
  const distance = Math.max(6, (state.bobber.x - state.fisherX) / 30);
  state.fight = createFight(p.species, p.kg, distance, state.rand);
  state.pending = null;
  state.bobber = null;
  state.mode = 'fighting';
  showBanner('HOOKED!', `${p.species.name} — read the fish, mind the tension.`, '#ffc857', 1.4);
  splashAt(fishFightX(), true);
  sfx.hookSet();
  sfx.splash(true);
}

function landFish() {
  const f = state.fight;
  const coins = valueInCoins(f.species, f.kg);
  const record = {
    species: f.species, kg: f.kg, coins,
    spotName: spot().name, phaseName: PHASES[phase()].name,
  };
  state.caught += 1;
  state.creel.push(record);
  state.log.push(record);
  state.lastCatch = record;
  state.fight = null;
  state.mode = 'caught';
  splashAt(state.fisherX + 150, true);
  sfx.landed();
  sfx.splash(true);
  const newPhase = phaseForCatchCount(state.caught);
  if (state.phaseOverride === null && newPhase !== phaseForCatchCount(state.caught - 1)) {
    showBanner(PHASES[newPhase].name.toUpperCase(), phaseHint(newPhase), '#ffd97a', 2.4);
    sfx.phaseShift();
  }
}

function loseFish(kind) {
  const name = state.fight ? state.fight.species.name : 'The fish';
  state.fight = null;
  state.mode = 'idle';
  if (kind === 'snapped') {
    showBanner('LINE SNAPPED!', `${name} took the lure. Ease off when it runs.`, '#ff5340', 2.1);
    sfx.snap();
  } else {
    showBanner('IT SHOOK FREE', `${name} slipped the hook. Reel when it tires.`, '#ff9a4d', 2.1);
    sfx.spooked();
  }
}

// ---------- shop actions ----------

function toggleShop() {
  if (state.mode === 'shop') {
    state.mode = state.shopReturn === 'caught' ? 'idle' : state.shopReturn;
  } else if (state.mode === 'idle' || state.mode === 'caught' || state.mode === 'waiting') {
    state.shopReturn = state.mode;
    state.mode = 'shop';
  }
}

function sellCreel() {
  if (!state.creel.length) { sfx.denied(); return; }
  state.coins += creelValue(state.creel);
  state.creel = [];
  sfx.coin();
}

function buyGear(index) {
  const gear = GEAR_SHOP[index];
  const owned = state.gear[gear.slot];
  if (owned >= 2) { sfx.denied(); return; }
  const price = gear.prices[owned + 1];
  if (state.coins < price) { sfx.denied(); return; }
  state.coins -= price;
  state.gear[gear.slot] = owned + 1;
  sfx.buy();
}

function moveToSpot(id) {
  if (state.mode === 'fighting' || state.mode === 'casting' || state.mode === 'charging') return;
  state.spotId = id;
  if (state.mode === 'waiting' || state.mode === 'bite') {
    state.mode = 'idle';
    state.bobber = null;
    state.pending = null;
  }
  if (state.mode === 'caught') { state.mode = 'idle'; state.lastCatch = null; }
}

function handleKey(code) {
  ensureAudio();
  if (code === 'Tab' || code === 'KeyB') { toggleShop(); return; }
  if (code === 'KeyM') { showBanner(toggleMute() ? 'SOUND OFF' : 'SOUND ON', '', '#f4ecd9', 0.9); return; }
  if (code === 'Escape' && state.mode === 'shop') { toggleShop(); return; }
  if (state.mode === 'shop') {
    if (code === 'KeyS') sellCreel();
    if (code === 'Digit4') buyGear(0);
    if (code === 'Digit5') buyGear(1);
    if (code === 'Digit6') buyGear(2);
    return;
  }
  if (code === 'Digit1') moveToSpot('jetty');
  if (code === 'Digit2') moveToSpot('cove');
  if (code === 'Digit3') moveToSpot('channel');
}

function handleClick(x, y) {
  ensureAudio();
  if (state.mode === 'shop') {
    const layout = shopLayout();
    if (pointInRect(x, y, layout.sell)) sellCreel();
    else if (pointInRect(x, y, layout.close)) toggleShop();
    else layout.rows.forEach((row, i) => { if (pointInRect(x, y, row.buy)) buyGear(i); });
    return;
  }
  for (const s of SPOTS) {
    if (Math.abs(x - s.signX) <= 72 && y >= JETTY_Y - 118 && y <= JETTY_Y - 74) {
      moveToSpot(s.id);
      state.holding = false; // the click was for the sign, not a cast
      return;
    }
  }
}

// ---------- update ----------

function fishFightX() {
  if (!state.fight) return 900;
  return Math.min(1190, state.fisherX + 190 + state.fight.distance * 27);
}
function fishFightY() {
  const f = state.fight;
  if (!f) return WATER_Y + 30;
  const base = WATER_Y + 34 + Math.sin(state.time * 2.3) * 7;
  if (f.leap > 0) return base - Math.sin(f.leap * Math.PI) * 168;
  return base;
}

function update(dt) {
  state.time += dt;
  // Walk toward the chosen spot.
  const targetX = spot().fisherX;
  state.fisherX += Math.max(-260 * dt, Math.min(260 * dt, targetX - state.fisherX));
  state.lean += ((state.mode === 'charging' ? -0.8 : state.mode === 'fighting' ? -0.35 : 0) - state.lean) * Math.min(1, dt * 7);

  if (state.banner) {
    state.banner.age += dt;
    if (state.banner.age > state.banner.life) state.banner = null;
  }
  for (const r of state.ripples) { r.r += r.speed * dt; r.alpha -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.alpha > 0.02);
  for (const d of state.droplets) {
    d.age += dt; d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
  }
  state.droplets = state.droplets.filter((d) => d.age < d.life && d.y < WATER_Y + 26);

  for (const a of state.ambient) {
    a.x += a.dir * a.speed * dt;
    a.y += Math.sin(state.time * 0.9 + a.phase) * 6 * dt;
    if (a.x > 1330) { a.x = -50; }
    if (a.x < -50) { a.x = 1330; }
  }

  if (state.mode === 'charging') {
    state.holdSeconds += dt;
    state.bend = Math.min(0.55, state.holdSeconds * 0.5);
  } else if (state.mode === 'casting' && state.ball) {
    state.bend *= Math.max(0, 1 - dt * 6);
    if (stepProjectile(state.ball, dt)) splashDown();
  } else if (state.mode === 'waiting' || state.mode === 'bite') {
    updateWaiting(dt);
  } else if (state.mode === 'fighting' && state.fight) {
    updateFight(dt);
  } else {
    state.bend *= Math.max(0, 1 - dt * 5);
  }
}

function updateWaiting(dt) {
  const p = state.pending;
  const b = state.bobber;
  if (!p || !b) return;
  // The curious fish glides in under the bobber.
  p.approachX += Math.max(-90 * dt, Math.min(90 * dt, b.x - p.approachX));
  b.dip += (b.targetDip - b.dip) * Math.min(1, dt * 14);
  p.timer -= dt;
  if (p.timer > 0) return;
  if (state.mode === 'bite') {
    // The window closed: it tasted the hook and left.
    state.mode = 'idle';
    state.bobber = null;
    state.pending = null;
    showBanner('TOO SLOW', 'It felt the hook and slipped away.', '#ff9a4d');
    sfx.spooked();
    return;
  }
  if (p.nibblesLeft > 0) {
    p.nibblesLeft -= 1;
    p.timer = 0.85 + state.rand() * 1.5;
    b.targetDip = 7;
    state.ripples.push({ x: b.x, r: 5, alpha: 0.6, speed: 60 });
    sfx.nibble();
    setTimeout(() => { if (state.bobber) state.bobber.targetDip = 0; }, 260);
  } else {
    state.mode = 'bite';
    p.timer = 0.9; // the hook-set window
    b.targetDip = 17;
    state.ripples.push({ x: b.x, r: 8, alpha: 0.9, speed: 120 });
    state.ripples.push({ x: b.x, r: 3, alpha: 0.8, speed: 75 });
    splashAt(b.x);
    sfx.bite();
  }
}

function updateFight(dt) {
  const f = state.fight;
  const event = stepFight(f, state.holding, state.gear.line, dt);
  state.bend = Math.min(1, f.tension / LINE_TIERS[state.gear.line].tensionCap);
  if (state.holding) {
    state.reelClickTimer -= dt;
    if (state.reelClickTimer <= 0) { sfx.reelClick(); state.reelClickTimer = 0.09; }
  }
  if (event === 'leap') sfx.splash(true);
  if (event === 'splashdown') { splashAt(fishFightX(), true); sfx.splash(true); }
  if (f.mood === 'run' && state.rand() < dt * 6) {
    state.ripples.push({ x: fishFightX(), r: 6, alpha: 0.5, speed: 90 });
  }
  if (event === 'landed') landFish();
  else if (event === 'snapped' || event === 'escaped') loseFish(event);
}

// ---------- render ----------

function drawLineTo(x, y, sag, color, width = 2) {
  const tip = rodTipFor(state.fisherX, pose(), state.lean, state.bend, state.gear.rod);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + x) / 2, Math.max(tip.tipY, y) + sag, x, y);
  ctx.stroke();
  return tip;
}

function drawBobber(x, dip) {
  const y = WATER_Y + 3 + dip + Math.sin(state.time * 2.1 + x) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(x, WATER_Y + 9, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4ecd9';
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath(); ctx.arc(x, y, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 1.8, y - 24, 3.6, 15);
  ctx.fillStyle = '#ffc857';
  ctx.beginPath(); ctx.arc(x, y - 26, 4.4, 0, Math.PI * 2); ctx.fill();
  return y - 26;
}

function promptForMode() {
  switch (state.mode) {
    case 'idle': return { text: 'Hold SPACE or mouse to charge your cast — 1/2/3 change spot', urgent: false };
    case 'charging': return { text: 'Release to throw! Watch the dotted arc…', urgent: false };
    case 'casting': return { text: 'Away it goes…', urgent: false };
    case 'waiting': return { text: 'Wait for the real dip — nibbles are lies. Do not press yet!', urgent: false };
    case 'bite': return { text: 'NOW! Press SPACE to set the hook!', urgent: true };
    case 'fighting': return { text: moodLabel(state.fight) + '   (hold = reel)', urgent: state.fight.mood === 'run' && state.holding };
    case 'caught': return { text: 'Press SPACE to cast again, or Tab for the shop & day log', urgent: false };
    default: return null;
  }
}

function render() {
  const ph = phase();
  drawSky(ctx, ph, state.time);
  drawWater(ctx, ph, state.time);

  // Fish under the surface, tinted by depth.
  for (const a of state.ambient) {
    const wag = Math.sin(state.time * 5 + a.phase) * a.len * 0.06;
    drawFishUnderWater(ctx, a.species, a.x, a.y, a.len, a.dir, wag, 'rgba(20,40,58,0.85)');
  }
  if ((state.mode === 'waiting' || state.mode === 'bite') && state.pending) {
    const p = state.pending;
    const len = 74 + p.kg * 26;
    const dir = p.approachX <= state.bobber.x ? 1 : -1;
    drawFish(ctx, p.species, p.approachX, WATER_Y + 58, len, dir,
      { wag: Math.sin(state.time * 6) * 5, alpha: 0.88 });
  }

  drawReedsAndRocks(ctx, ph, state.time);
  drawJetty(ctx, ph);
  drawSpotSigns(ctx, SPOTS, state.spotId, ph);
  drawFisher(ctx, state.fisherX, pose(), state.lean, state.bend, state.gear.rod, ph, state.time);

  // Cast arc preview while charging.
  if (state.mode === 'charging') {
    const { power, angle } = chargeState(state.holdSeconds, state.gear.rod);
    const tip = rodTipFor(state.fisherX, 'charging', state.lean, state.bend, state.gear.rod);
    const { points, landX } = predictLanding(tip.tipX, tip.tipY, Math.max(0.12, power), angle, state.gear.rod);
    ctx.fillStyle = 'rgba(255,243,214,0.9)';
    for (const pt of points) { ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(landX, WATER_Y + 6, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
    drawPowerMeter(ctx, state.fisherX + 60, JETTY_Y - 196, power);
  }

  // The line, the bobber, the fish on the end of it.
  if (state.mode === 'casting' && state.ball) {
    drawLineTo(state.ball.x, state.ball.y, 26, 'rgba(240,244,248,0.85)', 1.8);
    drawBobber(state.ball.x, state.ball.y - WATER_Y - 3);
  } else if ((state.mode === 'waiting' || state.mode === 'bite') && state.bobber) {
    const topY = drawBobber(state.bobber.x, state.bobber.dip);
    drawLineTo(state.bobber.x, topY, 34, 'rgba(240,244,248,0.8)', 1.8);
    if (state.mode === 'bite') {
      // The bite reads in the frame: a huge exclamation over the bobber.
      const bob = Math.sin(state.time * 14) * 4;
      ctx.fillStyle = 'rgba(120,34,20,0.9)';
      ctx.beginPath(); ctx.arc(state.bobber.x, WATER_Y - 96 + bob, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(state.bobber.x, WATER_Y - 96 + bob, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '700 58px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('!', state.bobber.x, WATER_Y - 76 + bob);
      ctx.textAlign = 'left';
    }
  } else if (state.mode === 'fighting' && state.fight) {
    const f = state.fight;
    const fx = fishFightX(), fy = fishFightY();
    const len = 96 + f.kg * 30;
    const dir = fx > state.fisherX ? -1 : 1; // head toward the jetty, fighting away
    const tilt = f.leap > 0 ? (f.leap < 0.5 ? -0.55 : 0.6) * -dir : Math.sin(state.time * 3) * 0.08;
    // Splash crown where it breaks the surface.
    if (f.leap === 0 || f.leap < 0.2 || f.leap > 0.8) {
      ctx.fillStyle = 'rgba(240,248,255,0.75)';
      for (let i = 0; i < 7; i++) {
        const sx = fx + (i - 3) * 15;
        const sh = 14 + Math.abs(Math.sin(state.time * 9 + i * 2.2)) * 26;
        ctx.beginPath();
        ctx.moveTo(sx - 6, WATER_Y + 6);
        ctx.quadraticCurveTo(sx, WATER_Y + 6 - sh, sx + 6, WATER_Y + 6);
        ctx.fill();
      }
    }
    drawFish(ctx, f.species, fx, fy, len, dir,
      { wag: Math.sin(state.time * 13) * len * 0.07, tilt, glow: f.species.pattern === 'glow' });
    const mouthX = fx + dir * len * 0.52;
    const mouthY = fy - len * 0.05;
    const cap = LINE_TIERS[state.gear.line].tensionCap;
    const vibrate = f.tension / cap > 0.75 ? Math.sin(state.time * 60) * 2.2 : 0;
    drawLineTo(mouthX, mouthY + vibrate, Math.max(2, 30 - f.tension * 34),
      tensionColor(f.tension, cap), 2.6);
  }

  // Ripples and droplets over everything wet.
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(240,248,255,${Math.max(0, r.alpha).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, WATER_Y + 7, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,246,255,0.9)';
  for (const d of state.droplets) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }

  // Interface stays in the sky and on the edges, never in the water.
  drawTopBar(ctx, {
    spotName: spot().name, phase: ph, caught: state.caught,
    coins: state.coins, creelValue: creelValue(state.creel),
  });
  if (state.mode === 'fighting' && state.fight) {
    drawFightMeters(ctx, state.fight, LINE_TIERS[state.gear.line].tensionCap);
  }
  if (state.mode === 'caught' && state.lastCatch) {
    drawCatchCard(ctx, state.lastCatch, state.caught, state.time);
  }
  if (state.mode === 'shop') {
    drawShopAndLog(ctx, {
      coins: state.coins, creel: state.creel, log: state.log,
      gear: state.gear, caught: state.caught, phase: ph,
    }, state.time);
  }
  if (state.banner) drawBanner(ctx, state.banner.text, state.banner.sub, state.banner.color, state.banner.age);
  const prompt = promptForMode();
  if (prompt && state.mode !== 'shop') drawPrompt(ctx, prompt.text, prompt.urgent);
}

// ---------- boot ----------

attachInput(canvas, {
  press, release, key: handleKey, click: handleClick,
});

// Deterministic screenshot states (?shot=cover|bite|catch|shop) render the
// real game frozen mid-action; see shots.js.
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  applyShotState(state, shotName, { splashAt, showBanner });
  state.frozen = true;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
