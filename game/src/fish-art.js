// fish-art.js — drawing a fish so it looks like its species.
// One parametric body plan (flank depth, tail, snout, pattern, fins) fed by
// the table in species.js; the same routine paints the underwater shapes,
// the leaping fish on the line, and the portrait on the catch card.

function bodyPath(ctx, len, depth, snout) {
  const h = len * depth * 0.5;
  const nose = snout === 'beak' ? len * 0.62 : snout === 'pointed' ? len * 0.55 : len * 0.5;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.18, -h * 0.92, -len * 0.5, -h * 0.28);
  ctx.lineTo(-len * 0.5, h * 0.28);
  ctx.bezierCurveTo(-len * 0.18, h * 0.92, len * 0.28, h, nose, 0);
  ctx.closePath();
}

function tailPath(ctx, len, depth, tail, wag) {
  const h = len * depth * 0.5;
  const x = -len * 0.48;
  const spread = tail === 'crescent' ? h * 1.22 : tail === 'fork' ? h * 1.3 : h * 1.02;
  const reach = tail === 'crescent' ? len * 0.27 : len * 0.26;
  ctx.beginPath();
  ctx.moveTo(x, -h * 0.3);
  ctx.quadraticCurveTo(x - reach * 0.7, -spread * 0.8 + wag, x - reach, -spread + wag);
  if (tail === 'fork' || tail === 'crescent') {
    ctx.quadraticCurveTo(x - reach * 0.55, wag * 0.4, x - reach, spread + wag);
  } else {
    ctx.quadraticCurveTo(x - reach * 1.05, wag, x - reach * 0.8, spread * 0.75 + wag);
  }
  ctx.quadraticCurveTo(x - reach * 0.6, h * 0.55 + wag * 0.5, x, h * 0.3);
  ctx.closePath();
}

function paintPattern(ctx, sp, len, depth) {
  const h = len * depth * 0.5;
  ctx.save();
  bodyPath(ctx, len, depth, sp.snout);
  ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = len * 0.32 - i * len * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -h);
      ctx.quadraticCurveTo(x - len * 0.05, 0, x, h);
      ctx.lineTo(x - len * 0.07, h);
      ctx.quadraticCurveTo(x - len * 0.12, 0, x - len * 0.07, -h);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha = 0.75;
    const dots = [[0.3, -0.35], [0.12, 0.15], [-0.05, -0.45], [-0.22, 0.3], [0.38, 0.3], [-0.35, -0.15], [0.0, 0.55]];
    for (const [fx, fy] of dots) {
      ctx.beginPath();
      ctx.arc(fx * len, fy * h, len * (sp.id === 'koi' ? 0.09 : 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = sp.accent;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(len * 0.36 - i * len * 0.15, Math.sin(i * 1.7) * h * 0.35, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.35;
    ctx.fillRect(-len * 0.5, -h * 0.12, len, h * 0.24);
  }
  ctx.restore();
}

function paintFins(ctx, sp, len, depth, wag) {
  const h = len * depth * 0.5;
  ctx.fillStyle = sp.accent;
  ctx.globalAlpha = 0.8;
  // Dorsal fin, its shape is half the species' identity.
  ctx.beginPath();
  if (sp.fin === 'spiny') {
    for (let i = 0; i < 6; i++) {
      const x = len * 0.28 - i * len * 0.09;
      ctx.moveTo(x, -h * 0.82);
      ctx.lineTo(x - len * 0.035, -h * (1.35 - i * 0.07));
      ctx.lineTo(x - len * 0.07, -h * 0.82);
    }
  } else if (sp.fin === 'tall') {
    ctx.moveTo(len * 0.22, -h * 0.85);
    ctx.quadraticCurveTo(0, -h * 1.9, -len * 0.3, -h * 0.7);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.95, len * 0.22, -h * 0.85);
  } else if (sp.fin === 'flowing' || sp.fin === 'ribbon') {
    ctx.moveTo(len * 0.3, -h * 0.7);
    ctx.bezierCurveTo(0, -h * 1.18, -len * 0.45, -h * 0.85 + wag, -len * 0.6, -h * 0.2 + wag);
    ctx.bezierCurveTo(-len * 0.3, -h * 0.55, 0, -h * 0.6, len * 0.3, -h * 0.7);
  } else if (sp.fin === 'back') {
    ctx.moveTo(-len * 0.18, -h * 0.75);
    ctx.quadraticCurveTo(-len * 0.32, -h * 1.5, -len * 0.46, -h * 0.45);
    ctx.quadraticCurveTo(-len * 0.32, -h * 0.7, -len * 0.18, -h * 0.75);
  } else {
    ctx.moveTo(len * 0.18, -h * 0.88);
    ctx.quadraticCurveTo(-len * 0.05, -h * 1.35, -len * 0.28, -h * 0.72);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.92, len * 0.18, -h * 0.88);
  }
  ctx.fill();
  // Pectoral fin, angled like it is rowing.
  ctx.beginPath();
  ctx.moveTo(len * 0.22, h * 0.25);
  ctx.quadraticCurveTo(len * 0.02, h * 0.95, -len * 0.08, h * 0.8);
  ctx.quadraticCurveTo(len * 0.08, h * 0.35, len * 0.22, h * 0.25);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (sp.fin === 'whiskers') {
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = Math.max(1.4, len * 0.016);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, s * h * 0.18);
      ctx.quadraticCurveTo(len * 0.72, s * h * 0.5, len * 0.62, s * h * 1.05);
      ctx.stroke();
    }
  }
  if (sp.fin === 'armored') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < 6; i++) {
      const x = len * 0.34 - i * len * 0.15;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.25);
      ctx.lineTo(x - len * 0.05, 0);
      ctx.lineTo(x, h * 0.25);
      ctx.lineTo(x + len * 0.05, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// Draw one fish centred at (x, y), head toward +x when dir is 1.
// opts: { wag (tail sway px), alpha, silhouette (colour or null), glow }
export function drawFish(ctx, sp, x, y, len, dir, opts = {}) {
  const wag = opts.wag || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.tilt || 0);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    g.addColorStop(0, 'rgba(160,240,230,0.35)');
    g.addColorStop(1, 'rgba(160,240,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-len, -len, len * 2, len * 2);
  }
  const h = len * sp.body * 0.5;
  // Tail first so the body overlaps its root.
  tailPath(ctx, len, sp.body, sp.tail, wag);
  ctx.fillStyle = opts.silhouette || sp.accent;
  ctx.globalAlpha *= 0.9;
  ctx.fill();
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
  paintFins(ctx, sp, len, sp.body, wag);
  // Flank: dark back fading to a pale belly, the way real fish are countershaded.
  bodyPath(ctx, len, sp.body, sp.snout);
  if (opts.silhouette) {
    ctx.fillStyle = opts.silhouette;
  } else {
    const grad = ctx.createLinearGradient(0, -h, 0, h);
    grad.addColorStop(0, sp.back);
    grad.addColorStop(0.45, sp.flank);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
  }
  ctx.fill();
  if (!opts.silhouette) {
    paintPattern(ctx, sp, len, sp.body);
    // Gill curve and eye.
    ctx.strokeStyle = sp.accent;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.78, -1.1, 1.1);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.28, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#141a22';
    ctx.beginPath(); ctx.arc(len * 0.41, -h * 0.28, len * 0.026, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// A soft shadow-fish under the surface: shape only, tinted by the water.
export function drawFishUnderWater(ctx, sp, x, y, len, dir, wag, tint) {
  drawFish(ctx, sp, x, y, len, dir, { wag, alpha: 0.42, silhouette: tint });
}
