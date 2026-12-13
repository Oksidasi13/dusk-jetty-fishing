// hud.js — everything the player reads: the top bar (kept out of the water),
// the tension and distance meters during a fight, banners, the power arc
// readout, and the catch card that lands with the fish.

import { VIEW_W, roundRect } from './sky-water.js';
import { RARITY_NAMES, RARITY_COLORS, describeCatch } from './species.js';
import { drawFish } from './fish-art.js';
import { tensionColor, tensionWord } from './reel-fight.js';

export const INK = '#f4ecd9';
export const PANEL = 'rgba(16,20,32,0.82)';
export const GOLD = '#ffc857';

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,24,0.78)';
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = 'rgba(255,200,87,0.5)';
  ctx.fillRect(0, 54, VIEW_W, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('DUSK JETTY', 22, 36);
  ctx.font = '600 15px Verdana, sans-serif';
  ctx.fillStyle = INK;
  const phase = ['Golden hour', 'Dusk', 'Lantern night'][state.phase];
  ctx.fillText(`${state.spotName}  ·  ${phase}`, 212, 36);

  // The count that matters, big enough to read in a thumbnail.
  ctx.textAlign = 'right';
  ctx.font = '700 21px Verdana, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`Fish caught: ${state.caught}`, 760, 37);
  drawCoin(ctx, 792, 28, 11);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'left';
  ctx.fillText(`${state.coins}`, 812, 37);
  ctx.font = '600 14.5px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.85)';
  ctx.fillText(`creel ${state.creelValue}c`, 892, 37);
  ctx.textAlign = 'right';
  ctx.fillText('[Tab] shop & log   [M] sound', 1258, 37);
  ctx.textAlign = 'left';
}

export function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f7b733';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c47f12'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2.4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a5a08';
  ctx.font = `700 ${r * 1.25}px Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('c', x, y + r * 0.46);
  ctx.textAlign = 'left';
}

// Bottom-centre instruction line: what to do right now, in plain words.
export function drawPrompt(ctx, text, urgent = false) {
  ctx.font = '700 22px Verdana, sans-serif';
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW_W - w) / 2, y = 736;
  ctx.fillStyle = urgent ? 'rgba(120,34,20,0.88)' : PANEL;
  roundRect(ctx, x, y, w, 44, 12); ctx.fill();
  ctx.strokeStyle = urgent ? '#ff9a4d' : 'rgba(255,200,87,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 44, 12); ctx.stroke();
  ctx.fillStyle = urgent ? '#ffe3c2' : INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, y + 30);
  ctx.textAlign = 'left';
}

// Power + angle readout while charging a cast, floating by the fisher.
export function drawPowerMeter(ctx, x, y, power) {
  const w = 190, h = 20;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x - w / 2 - 8, y - 34, w + 16, 58, 10); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — release to throw', x, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x - w / 2, y - 6, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.65, '#ffc857'); grad.addColorStop(1, '#ff5340');
  ctx.fillStyle = grad;
  if (power > 0.02) { roundRect(ctx, x - w / 2, y - 6, w * power, h, 8); ctx.fill(); }
  ctx.textAlign = 'left';
}

// Tension bar + distance + the fish's mood: the fight, readable in one glance.
export function drawFightMeters(ctx, fight, lineCap) {
  const x = 372, y = 66, w = 536;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x - 14, y - 8, w + 28, 104, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.4)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x - 14, y - 8, w + 28, 104, 14); ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '700 17px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${fight.species.name} · ${fight.kg.toFixed(2)} kg`, x, y + 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.fillText(`${Math.max(0, fight.distance).toFixed(1)} m out`, x + w, y + 16);
  ctx.textAlign = 'left';

  // Tension.
  ctx.font = '600 12.5px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.8)';
  ctx.fillText(`LINE TENSION — ${tensionWord(fight.tension, lineCap)}`, x, y + 38);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y + 44, w, 17, 8); ctx.fill();
  const t = Math.min(1, fight.tension / lineCap);
  ctx.fillStyle = tensionColor(fight.tension, lineCap);
  if (t > 0.015) { roundRect(ctx, x, y + 44, w * t, 17, 8); ctx.fill(); }
  // Danger hatch at the snapping end.
  ctx.fillStyle = 'rgba(255,83,64,0.35)';
  roundRect(ctx, x + w * 0.86, y + 44, w * 0.14, 17, 8); ctx.fill();

  // Distance home.
  const home = 1 - Math.min(1, fight.distance / fight.startDistance);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, x, y + 68, w, 10, 5); ctx.fill();
  ctx.fillStyle = '#7fd08c';
  if (home > 0.015) { roundRect(ctx, x, y + 68, w * home, 10, 5); ctx.fill(); }
  ctx.font = '600 12px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.75)';
  ctx.fillText('distance to the jetty', x, y + 92);
  ctx.textAlign = 'right';
  ctx.fillText(`stamina ${Math.round(fight.stamina * 100)}%`, x + w, y + 92);
  ctx.textAlign = 'left';
}

// A big word in the sky when something happens: BITE!, SNAPPED, SPOOKED…
export function drawBanner(ctx, text, sub, color, age) {
  const pop = age < 0.16 ? 0.7 + (age / 0.16) * 0.38 : 1.08 - Math.min(0.08, (age - 0.16) * 0.2);
  ctx.save();
  ctx.translate(VIEW_W / 2, 238);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = '700 64px Georgia, serif';
  ctx.fillStyle = 'rgba(8,10,18,0.55)';
  ctx.fillText(text, 3, 3);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = '600 20px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(8,10,18,0.6)';
    ctx.fillText(sub, 2, 34);
    ctx.fillStyle = INK;
    ctx.fillText(sub, 0, 32);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

// The catch card: species portrait, weight, worth, rarity — and the running
// count, so a screenshot proves the catch was counted.
export function drawCatchCard(ctx, catchInfo, caughtTotal, time) {
  const { species, kg, coins } = catchInfo;
  const w = 470, h = 252, x = (VIEW_W - w) / 2, y = 196;
  ctx.fillStyle = 'rgba(8,10,18,0.45)';
  roundRect(ctx, x + 6, y + 8, w, h, 18); ctx.fill();
  ctx.fillStyle = 'rgba(18,24,40,0.94)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[species.rarity];
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText(`CATCH #${caughtTotal} — LANDED!`, VIEW_W / 2, y + 36);
  // Portrait in a little pool of water.
  const pool = ctx.createLinearGradient(0, y + 52, 0, y + 152);
  pool.addColorStop(0, '#3a6b8a'); pool.addColorStop(1, '#1d3a52');
  ctx.fillStyle = pool;
  roundRect(ctx, x + 26, y + 52, w - 52, 100, 14); ctx.fill();
  const wag = Math.sin(time * 6) * 7;
  drawFish(ctx, species, VIEW_W / 2, y + 102, 212, 1, { wag, glow: species.pattern === 'glow' });

  ctx.fillStyle = INK;
  ctx.font = '700 31px Georgia, serif';
  ctx.fillText(species.name, VIEW_W / 2, y + 190);
  ctx.font = '600 19px Verdana, sans-serif';
  ctx.fillStyle = RARITY_COLORS[species.rarity];
  ctx.fillText(`${RARITY_NAMES[species.rarity].toUpperCase()}`, x + 108, y + 222);
  ctx.fillStyle = INK;
  ctx.fillText(`${kg.toFixed(2)} kg`, VIEW_W / 2, y + 222);
  drawCoin(ctx, x + w - 128, y + 215, 11);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'left';
  ctx.fillText(`worth ${coins}`, x + w - 110, y + 222);
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 15.5px Georgia, serif';
  ctx.fillStyle = 'rgba(244,236,217,0.8)';
  ctx.fillText(`You landed ${describeCatch(species, kg)}.  Press SPACE to cast again.`, VIEW_W / 2, y + h + 30);
  ctx.textAlign = 'left';
}
