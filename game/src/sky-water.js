// sky-water.js — the evening itself: layered sky, sun and moon, hills,
// animated water with a lit path, the jetty, reeds, rocks and the buoy.
// Palettes are keyed to the three phases in spots.js.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const WATER_Y = 452;   // the surface line everything hangs off
export const JETTY_Y = 430;   // plank height the fisher stands on

const PALETTES = [
  { // golden hour
    skyTop: '#3d5a8a', skyMid: '#c96f4a', skyLow: '#f7b267', sun: '#ffd98a', sunY: 364,
    hillFar: '#5a4a6b', hillNear: '#3c3350', waterTop: '#e8905a', waterMid: '#4a6b8a', waterDeep: '#22384f',
    glint: 'rgba(255,214,140,', plank: '#5d4230', plankDark: '#43301f', reed: '#3f5a3a', starAlpha: 0,
  },
  { // dusk
    skyTop: '#232c52', skyMid: '#7a4a6e', skyLow: '#e8836b', sun: '#ffb37a', sunY: 402,
    hillFar: '#3c3358', hillNear: '#282040', waterTop: '#b45a52', waterMid: '#35506e', waterDeep: '#182a3e',
    glint: 'rgba(255,178,122,', plank: '#4c3626', plankDark: '#36251a', reed: '#2e4630', starAlpha: 0.45,
  },
  { // lantern night
    skyTop: '#0b1226', skyMid: '#1c2a4a', skyLow: '#3a4a6e', sun: '#f2ead2', sunY: 150,
    hillFar: '#1a2440', hillNear: '#121a30', waterTop: '#2c4460', waterMid: '#1d3249', waterDeep: '#0e1e30',
    glint: 'rgba(242,234,210,', plank: '#3a2c20', plankDark: '#2a2016', reed: '#1e3324', starAlpha: 1,
  },
];

export function paletteForPhase(phaseIndex) {
  return PALETTES[Math.max(0, Math.min(2, phaseIndex))];
}

// Deterministic pseudo-random from an integer seed, for stars and glints that
// must not shimmer randomly between frames.
function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, phaseIndex, time) {
  const p = paletteForPhase(phaseIndex);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.55, p.skyMid);
  grad.addColorStop(1, p.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  if (p.starAlpha > 0) {
    for (let i = 0; i < 130; i++) {
      const sx = seeded(i * 3 + 1) * VIEW_W;
      const sy = seeded(i * 3 + 2) * 330;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + i * 1.93);
      ctx.fillStyle = `rgba(240,244,255,${(p.starAlpha * tw * (1 - sy / 420)).toFixed(3)})`;
      const r = seeded(i * 3 + 3) > 0.9 ? 1.9 : 1.15;
      ctx.fillRect(sx, sy, r, r);
    }
  }

  // Sun low over the channel, or the moon once the lanterns take over.
  const sunX = 955;
  const glow = ctx.createRadialGradient(sunX, p.sunY, 4, sunX, p.sunY, phaseIndex === 2 ? 120 : 230);
  glow.addColorStop(0, phaseIndex === 2 ? 'rgba(242,234,210,0.35)' : 'rgba(255,190,110,0.55)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 260, p.sunY - 260, 520, 520);
  ctx.fillStyle = p.sun;
  ctx.beginPath();
  ctx.arc(sunX, p.sunY, phaseIndex === 2 ? 30 : 42, 0, Math.PI * 2);
  ctx.fill();
  if (phaseIndex === 2) { // moon shadow bite
    ctx.fillStyle = p.skyMid;
    ctx.globalAlpha = 0.38;
    ctx.beginPath(); ctx.arc(sunX - 16, p.sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Two hill ridges, the far one catching the last colour.
  drawRidge(ctx, p.hillFar, 356, 46, 7);
  drawRidge(ctx, p.hillNear, 408, 34, 13);
  // A few pine silhouettes on the near ridge.
  ctx.fillStyle = p.hillNear;
  for (let i = 0; i < 16; i++) {
    const px = 40 + i * 82 + seeded(i + 40) * 30;
    if (px > 180 && px < 860) continue; // keep the jetty's backdrop open
    const py = 414 - Math.sin(px * 0.004 + 13) * 20;
    drawPine(ctx, px, py, 34 + seeded(i + 80) * 26);
  }
}

function drawRidge(ctx, color, baseY, amp, seedOff) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = baseY - Math.sin(x * 0.0035 + seedOff) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawPine(ctx, x, y, h) {
  ctx.fillRect(x - 1.6, y - h * 0.22, 3.2, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const ty = y - h * 0.18 - i * h * 0.26;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x, ty - h * 0.34);
    ctx.lineTo(x + w / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWater(ctx, phaseIndex, time) {
  const p = paletteForPhase(phaseIndex);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  grad.addColorStop(0, p.waterTop);
  grad.addColorStop(0.18, p.waterMid);
  grad.addColorStop(1, p.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // The lit path under the sun/moon: broken horizontal glints that widen
  // and drift as they come toward the viewer.
  const sunX = 955;
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const y = WATER_Y + 8 + t * t * 320;
    const spread = 26 + t * 190;
    const wob = Math.sin(time * 1.4 + i * 2.7) * (6 + t * 22);
    const w = (14 + seeded(i * 7) * 46) * (0.5 + t);
    ctx.fillStyle = `${p.glint}${(0.5 - t * 0.32).toFixed(3)})`;
    roundRect(ctx, sunX - spread / 2 + wob + (seeded(i * 7 + 1) - 0.5) * spread, y, w, 2.6 + t * 2.4, 3);
    ctx.fill();
  }

  // Gentle wave lines across the whole surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 26 + row * 46;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 26) {
      const yy = y + Math.sin(x * 0.018 + time * (0.9 + row * 0.12) + row * 2.1) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Bright surface edge.
  ctx.fillStyle = 'rgba(255,240,214,0.5)';
  ctx.fillRect(0, WATER_Y - 1, VIEW_W, 2);
}

export function drawJetty(ctx, phaseIndex) {
  const p = paletteForPhase(phaseIndex);
  // Posts going down into the water, with a darker reflection smear.
  ctx.fillStyle = p.plankDark;
  for (const px of [120, 300, 480, 660, 820]) {
    ctx.fillRect(px, JETTY_Y + 8, 15, 128);
    ctx.globalAlpha = 0.3;
    ctx.fillRect(px - 3, WATER_Y + 4, 21, 92);
    ctx.globalAlpha = 1;
  }
  // Cross braces.
  ctx.strokeStyle = p.plankDark;
  ctx.lineWidth = 7;
  for (const px of [120, 480]) {
    ctx.beginPath(); ctx.moveTo(px + 6, JETTY_Y + 96); ctx.lineTo(px + 180, JETTY_Y + 16); ctx.stroke();
  }
  // Planks with gaps and grain.
  for (let x = 84; x < 880; x += 46) {
    ctx.fillStyle = p.plank;
    ctx.fillRect(x, JETTY_Y, 42, 13);
    ctx.fillStyle = 'rgba(255,220,170,0.16)';
    ctx.fillRect(x, JETTY_Y, 42, 2.5);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 8, JETTY_Y + 8, 26, 1.6);
  }
  ctx.fillStyle = p.plankDark;
  ctx.fillRect(84, JETTY_Y + 13, 796, 7);
  // A crate, a bucket and a coiled rope: the fisher's clutter.
  ctx.fillStyle = p.plank;
  ctx.fillRect(150, JETTY_Y - 34, 40, 34);
  ctx.strokeStyle = p.plankDark; ctx.lineWidth = 3;
  ctx.strokeRect(150, JETTY_Y - 34, 40, 34);
  ctx.beginPath(); ctx.moveTo(150, JETTY_Y - 34); ctx.lineTo(190, JETTY_Y); ctx.stroke();
  ctx.fillStyle = '#7a8894';
  ctx.beginPath();
  ctx.moveTo(812, JETTY_Y - 26); ctx.lineTo(846, JETTY_Y - 26); ctx.lineTo(841, JETTY_Y); ctx.lineTo(817, JETTY_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(620, JETTY_Y - 3, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(620, JETTY_Y - 7, 18, 5, 0, 0, Math.PI * 2); ctx.stroke();
}

// Signs naming the three spots, nailed to posts along the jetty. The active
// spot's sign is lit; clicking a sign walks the fisher there.
export function drawSpotSigns(ctx, spots, activeSpotId, phaseIndex) {
  const p = paletteForPhase(phaseIndex);
  ctx.textAlign = 'center';
  for (const spot of spots) {
    const active = spot.id === activeSpotId;
    const x = spot.signX, y = JETTY_Y - 96;
    ctx.fillStyle = p.plankDark;
    ctx.fillRect(x - 3, y + 16, 6, 80);
    ctx.fillStyle = active ? '#7d5a38' : p.plank;
    roundRect(ctx, x - 72, y - 20, 144, 40, 6); ctx.fill();
    ctx.strokeStyle = active ? '#ffc857' : 'rgba(0,0,0,0.4)';
    ctx.lineWidth = active ? 2.6 : 1.6;
    roundRect(ctx, x - 72, y - 20, 144, 40, 6); ctx.stroke();
    ctx.fillStyle = active ? '#fff3d6' : '#e8dcc4';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(spot.name, x, y - 1);
    ctx.font = '600 11.5px Verdana, sans-serif';
    ctx.fillStyle = active ? '#ffd98a' : 'rgba(232,220,196,0.75)';
    ctx.fillText(`press ${spot.key} · click`, x, y + 14);
  }
}

export function drawReedsAndRocks(ctx, phaseIndex, time) {
  const p = paletteForPhase(phaseIndex);
  // Reed clumps framing the cove and the far bank.
  for (const baseX of [36, 905, 1150, 1245]) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (seeded(baseX + i * 3) - 0.5) * 56;
      const h = 78 + seeded(baseX + i * 5) * 66;
      const sway = Math.sin(time * 1.1 + i * 1.3 + baseX) * 5;
      ctx.strokeStyle = p.reed;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 26 - h * 0.6, x + sway, WATER_Y + 26 - h);
      ctx.stroke();
      if (i % 3 === 0) { // cattail head
        ctx.fillStyle = '#6b4a2e';
        roundRect(ctx, x + sway - 3.4, WATER_Y + 20 - h, 6.8, 22, 3.4); ctx.fill();
      }
    }
  }
  // Rocks at the waterline.
  ctx.fillStyle = '#4a4a58';
  for (const [rx, rw] of [[64, 92], [1086, 130], [1218, 84]]) {
    ctx.beginPath();
    ctx.moveTo(rx - rw / 2, WATER_Y + 16);
    ctx.quadraticCurveTo(rx - rw * 0.28, WATER_Y - 22, rx, WATER_Y - 26);
    ctx.quadraticCurveTo(rx + rw * 0.3, WATER_Y - 20, rx + rw / 2, WATER_Y + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,180,0.18)';
    ctx.beginPath();
    ctx.ellipse(rx - rw * 0.14, WATER_Y - 16, rw * 0.2, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a4a58';
  }
  // The channel buoy, bobbing, marking where the deep water starts.
  const bx = 1046, by = WATER_Y + 6 + Math.sin(time * 1.5) * 3.5;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(bx, by + 16, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c6452e';
  ctx.beginPath();
  ctx.moveTo(bx - 17, by + 12); ctx.lineTo(bx - 9, by - 16); ctx.lineTo(bx + 9, by - 16); ctx.lineTo(bx + 17, by + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2ead2';
  ctx.fillRect(bx - 12.5, by - 4, 25, 7);
  ctx.fillStyle = phaseIndex === 2 ? '#ffd97a' : '#8a8f99';
  ctx.beginPath(); ctx.arc(bx, by - 22, 5, 0, Math.PI * 2); ctx.fill();
  if (phaseIndex === 2) {
    const g = ctx.createRadialGradient(bx, by - 22, 2, bx, by - 22, 44);
    g.addColorStop(0, 'rgba(255,217,122,0.5)'); g.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = g; ctx.fillRect(bx - 44, by - 66, 88, 88);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y); ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr); ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h); ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr); ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}
