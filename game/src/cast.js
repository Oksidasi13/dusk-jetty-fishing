// cast.js — throwing the line: hold to charge power, the angle sweeps while
// you hold, release to launch. A better rod throws farther and steadier.

import { WATER_Y } from './sky-water.js';

export const ROD_TIERS = [
  { name: 'Bamboo rod',    maxPower: 1.0,  sway: 0.10 },
  { name: 'Cork & carbon', maxPower: 1.22, sway: 0.06 },
  { name: 'Duskglass rod', maxPower: 1.45, sway: 0.03 },
];

// While holding, power fills over ~1.1s and the launch angle rocks between
// a lob and a flat skim; releasing at the right moment is the skill.
export function chargeState(holdSeconds, rodTier) {
  const power = Math.min(1, holdSeconds / 1.1);
  const sway = ROD_TIERS[rodTier].sway;
  const angle = -0.78 + Math.sin(holdSeconds * 3.4) * (0.16 + sway);
  return { power, angle };
}

export function launchVelocity(power, angle, rodTier) {
  const speed = (330 + power * 560) * ROD_TIERS[rodTier].maxPower;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
}

// One physics step for the flying bobber; returns true once it splashes down.
export function stepProjectile(ball, dt) {
  ball.vy += 980 * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += dt * 9;
  return ball.y >= WATER_Y && ball.vy > 0;
}

// Where a cast of this power and angle would land — drawn as a dotted arc
// while charging so the player can read the throw before letting go.
export function predictLanding(fromX, fromY, power, angle, rodTier) {
  const { vx, vy } = launchVelocity(power, angle, rodTier);
  let x = fromX, y = fromY, vyy = vy;
  const points = [];
  for (let i = 0; i < 90; i++) {
    const dt = 1 / 30;
    vyy += 980 * dt;
    x += vx * dt;
    y += vyy * dt;
    if (i % 3 === 0) points.push({ x, y });
    if (y >= WATER_Y && vyy > 0) break;
    if (x > 1240) { x = 1240; break; }
  }
  return { points, landX: Math.min(x, 1240) };
}

// Cast quality 0..1: how far into the spot's good water the bobber fell.
// Landing near the spot's sweet band deepens the pool of willing fish.
export function castQuality(landX, spot) {
  const sweet = { jetty: 640, cove: 820, channel: 1080 }[spot.id] || 700;
  const off = Math.abs(landX - sweet);
  return Math.max(0.15, 1 - off / 520);
}
