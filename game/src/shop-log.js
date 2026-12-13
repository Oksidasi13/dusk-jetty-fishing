// shop-log.js — what the day was worth.
// The creel holds unsold fish; the shop buys them and sells gear that
// genuinely changes the game (cast reach, tension cap, bite quality).
// The day log lists every catch with its weight and worth.

import { VIEW_W, roundRect } from './sky-water.js';
import { INK, GOLD, drawCoin } from './hud.js';
import { RARITY_COLORS } from './species.js';
import { drawFish } from './fish-art.js';
import { ROD_TIERS } from './cast.js';
import { LINE_TIERS } from './reel-fight.js';

export const LURE_TIERS = [
  { name: 'Bread crust',    biteSpeed: 1.0,  rarityPull: 0 },
  { name: 'Worms & grubs',  biteSpeed: 1.35, rarityPull: 1 },
  { name: 'Glow lure',      biteSpeed: 1.7,  rarityPull: 2 },
];

// Gear ladders: index 0 is what you start with; prices buy the next rung.
export const GEAR_SHOP = [
  { slot: 'rod',  label: 'Rod',  tiers: ROD_TIERS,  prices: [0, 90, 260],
    effects: ['throws to the near water', 'casts farther, steadier angle', 'reaches the deep channel easily'] },
  { slot: 'line', label: 'Line', tiers: LINE_TIERS, prices: [0, 80, 240],
    effects: ['snaps if you bully a run', 'holds 35% more tension, reels faster', 'holds 80% more tension — land the big ones'] },
  { slot: 'lure', label: 'Bait & lure', tiers: LURE_TIERS, prices: [0, 70, 220],
    effects: ['slow bites, common fish', 'bites come quicker, rarer fish look', 'fast bites; rare fish cannot resist'] },
];

export function creelValue(creel) {
  return creel.reduce((sum, c) => sum + c.coins, 0);
}

export function dayTotalWorth(log) {
  return log.reduce((sum, c) => sum + c.coins, 0);
}

export function bestCatch(log) {
  if (!log.length) return null;
  return log.reduce((best, c) => (c.kg > best.kg ? c : best), log[0]);
}

// Click targets are returned so input.js and main.js agree on the geometry.
export function shopLayout() {
  const panel = { x: 120, y: 84, w: 640, h: 632 };
  const rows = GEAR_SHOP.map((gear, i) => ({
    slot: gear.slot,
    buy: { x: panel.x + panel.w - 168, y: panel.y + 196 + i * 118, w: 140, h: 52 },
  }));
  const sell = { x: panel.x + 28, y: panel.y + panel.h - 76, w: 300, h: 54 };
  const close = { x: panel.x + panel.w - 196, y: panel.y + panel.h - 76, w: 168, h: 54 };
  return { panel, rows, sell, close };
}

export function drawShopAndLog(ctx, state, time) {
  // Dim the evening behind the panels; the lantern still glows through.
  ctx.fillStyle = 'rgba(6,8,16,0.62)';
  ctx.fillRect(0, 0, VIEW_W, 800);
  drawShopPanel(ctx, state, time);
  drawDayLogPanel(ctx, state);
}

function drawShopPanel(ctx, state, time) {
  const { panel, rows, sell, close } = shopLayout();
  ctx.fillStyle = 'rgba(16,22,38,0.97)';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.6)'; ctx.lineWidth = 2.4;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 18); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('The Tackle Shop', panel.x + 28, panel.y + 52);
  ctx.font = '600 16px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.85)';
  ctx.fillText('Sell the creel, then gear up for the deep water.', panel.x + 28, panel.y + 80);
  drawCoin(ctx, panel.x + panel.w - 148, panel.y + 44, 13);
  ctx.fillStyle = GOLD;
  ctx.font = '700 24px Verdana, sans-serif';
  ctx.fillText(`${state.coins} coins`, panel.x + panel.w - 126, panel.y + 53);

  // Creel summary strip.
  const creel = state.creel;
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  roundRect(ctx, panel.x + 28, panel.y + 98, panel.w - 56, 62, 12); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText(`Creel: ${creel.length} fish unsold`, panel.x + 48, panel.y + 126);
  ctx.font = '600 16px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.85)';
  ctx.fillText(creel.length ? `worth ${creelValue(creel)} coins at the counter` : 'empty — go catch something first',
    panel.x + 48, panel.y + 150);
  // Little fish icons for the newest few in the creel.
  creel.slice(-4).forEach((c, i) => {
    drawFish(ctx, c.species, panel.x + panel.w - 208 + i * 48, panel.y + 130, 42, 1,
      { wag: Math.sin(time * 5 + i) * 2 });
  });

  GEAR_SHOP.forEach((gear, i) => {
    const owned = state.gear[gear.slot];
    const rowY = panel.y + 196 + i * 118;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, panel.x + 28, rowY - 14, panel.w - 56, 104, 12); ctx.fill();
    ctx.fillStyle = 'rgba(244,236,217,0.65)';
    ctx.font = '700 13px Verdana, sans-serif';
    ctx.fillText(gear.label.toUpperCase(), panel.x + 48, rowY + 12);
    ctx.fillStyle = INK;
    ctx.font = '700 23px Georgia, serif';
    ctx.fillText(gear.tiers[owned].name, panel.x + 48, rowY + 42);
    ctx.font = '600 15px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(244,236,217,0.85)';
    ctx.fillText(gear.effects[owned], panel.x + 48, rowY + 68);
    // Tier pips.
    for (let t = 0; t < 3; t++) {
      ctx.fillStyle = t <= owned ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(panel.x + 54 + t * 22, rowY + 84, 6, 0, Math.PI * 2); ctx.fill();
    }
    const btn = rows[i].buy;
    if (owned >= 2) {
      ctx.fillStyle = 'rgba(127,208,140,0.18)';
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
      ctx.fillStyle = '#7fd08c';
      ctx.font = '700 17px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEST GEAR', btn.x + btn.w / 2, btn.y + 33);
      ctx.textAlign = 'left';
    } else {
      const price = gear.prices[owned + 1];
      const afford = state.coins >= price;
      ctx.fillStyle = afford ? '#8a5a1e' : 'rgba(255,255,255,0.1)';
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
      ctx.strokeStyle = afford ? GOLD : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.stroke();
      ctx.fillStyle = afford ? '#fff3d6' : 'rgba(244,236,217,0.55)';
      ctx.font = '700 16.5px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Buy ${gear.tiers[owned + 1].name.split(' ')[0]}`, btn.x + btn.w / 2, btn.y + 23);
      ctx.font = '700 15px Verdana, sans-serif';
      ctx.fillText(`${price} coins  [${i + 4}]`, btn.x + btn.w / 2, btn.y + 43);
      ctx.textAlign = 'left';
    }
  });

  // Sell + close buttons.
  const canSell = creel.length > 0;
  ctx.fillStyle = canSell ? '#2e6b3e' : 'rgba(255,255,255,0.1)';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 12); ctx.fill();
  ctx.strokeStyle = canSell ? '#7fd08c' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 12); ctx.stroke();
  ctx.fillStyle = canSell ? '#eaffef' : 'rgba(244,236,217,0.55)';
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(canSell ? `Sell all fish  +${creelValue(creel)}c  [S]` : 'Sell all fish  [S]',
    sell.x + sell.w / 2, sell.y + 35);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  roundRect(ctx, close.x, close.y, close.w, close.h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.6)';
  roundRect(ctx, close.x, close.y, close.w, close.h, 12); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText('Back to fishing', close.x + close.w / 2, close.y + 35);
  ctx.textAlign = 'left';
}

function drawDayLogPanel(ctx, state) {
  const x = 792, y = 84, w = 368, h = 632;
  ctx.fillStyle = 'rgba(16,22,38,0.97)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.6)'; ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('Day Log', x + 26, y + 50);
  ctx.font = '600 15px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.85)';
  const phase = ['Golden hour', 'Dusk', 'Lantern night'][state.phase];
  ctx.fillText(`${state.caught} fish landed · now ${phase.toLowerCase()}`, x + 26, y + 78);

  const rows = state.log.slice(-9).reverse();
  if (!rows.length) {
    ctx.font = 'italic 600 17px Georgia, serif';
    ctx.fillStyle = 'rgba(244,236,217,0.7)';
    ctx.fillText('Nothing yet. The water is waiting…', x + 26, y + 140);
  }
  rows.forEach((c, i) => {
    const ry = y + 104 + i * 47;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.09)';
    roundRect(ctx, x + 18, ry, w - 36, 41, 9); ctx.fill();
    drawFish(ctx, c.species, x + 58, ry + 21, 58, 1, {});
    ctx.fillStyle = INK;
    ctx.font = '700 16.5px Verdana, sans-serif';
    ctx.fillText(c.species.name, x + 98, ry + 19);
    ctx.font = '600 13.5px Verdana, sans-serif';
    ctx.fillStyle = RARITY_COLORS[c.species.rarity];
    ctx.fillText(`${c.spotName} · ${c.phaseName}`, x + 98, ry + 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = '700 16px Verdana, sans-serif';
    ctx.fillText(`${c.kg.toFixed(2)} kg`, x + w - 24, ry + 19);
    ctx.fillStyle = GOLD;
    ctx.fillText(`${c.coins}c`, x + w - 24, ry + 36);
    ctx.textAlign = 'left';
  });

  // The bottom line: what the whole day was worth.
  const footY = y + h - 104;
  ctx.fillStyle = 'rgba(255,200,87,0.12)';
  roundRect(ctx, x + 18, footY, w - 36, 86, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,87,0.55)'; ctx.lineWidth = 1.8;
  roundRect(ctx, x + 18, footY, w - 36, 86, 12); ctx.stroke();
  const best = bestCatch(state.log);
  ctx.font = '600 15px Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,236,217,0.85)';
  ctx.fillText(best ? `Best fish: ${best.species.name}, ${best.kg.toFixed(2)} kg` : 'Best fish: —', x + 36, footY + 32);
  ctx.fillStyle = INK;
  ctx.font = '700 21px Verdana, sans-serif';
  ctx.fillText('Day total worth', x + 36, footY + 66);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.font = '700 27px Verdana, sans-serif';
  ctx.fillText(`${dayTotalWorth(state.log)} coins`, x + w - 36, footY + 66);
  ctx.textAlign = 'left';
}
