// fisher.js — the fisher on the planks: a warm silhouette with a wide hat,
// a bending rod, and the lantern that takes over after dark.
// Poses: idle (rod up, waiting), charging (rod drawn back), casting (swing),
// waiting (rod tip low over the bobber), fighting (leaning into the pull).

import { JETTY_Y } from './sky-water.js';

const COAT = '#2c3040';
const COAT_LIT = '#454a5e';
const SKIN = '#c98d64';
const HAT = '#8a6b42';

// Where the rod tip is for a pose; the line and cast both start here.
// lean: -1 drawn back .. 1 lunging forward; bend: rod curvature 0..1.
export function rodTipFor(fisherX, pose, lean, bend, rodTier) {
  const handX = fisherX + 26 + lean * 12;
  const handY = JETTY_Y - 92;
  const rodLen = 168 + rodTier * 26;
  const angle = poseAngle(pose, lean);
  const tipX = handX + Math.cos(angle) * rodLen - bend * 34;
  const tipY = handY + Math.sin(angle) * rodLen + bend * 46;
  return { handX, handY, tipX, tipY, angle, rodLen };
}

function poseAngle(pose, lean) {
  switch (pose) {
    case 'charging': return -2.25 - lean * 0.25;   // drawn back over the shoulder
    case 'casting': return -0.55;                   // whipped forward
    case 'waiting': return -0.42;                   // tip low, watching the bobber
    case 'fighting': return -0.95;                  // held high against the fish
    default: return -1.15;                          // idle, rod up
  }
}

export function drawFisher(ctx, fisherX, pose, lean, bend, rodTier, phaseIndex, time) {
  const feetY = JETTY_Y;
  const hipX = fisherX + lean * 7;
  const hipY = feetY - 56;
  const shoulderX = fisherX + 6 + lean * 13;
  const shoulderY = feetY - 104;
  const breathe = Math.sin(time * 1.7) * 1.1;

  // Lantern glow first, so it washes over coat and planks.
  if (phaseIndex >= 1) {
    const lx = fisherX - 44, ly = feetY - 30;
    const strength = phaseIndex === 2 ? 0.36 : 0.2;
    const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 148);
    g.addColorStop(0, `rgba(255,196,96,${strength})`);
    g.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 148, ly - 148, 296, 296);
  }

  // Legs in waders, braced when fighting.
  ctx.strokeStyle = '#23262f';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  const brace = pose === 'fighting' ? 16 : 6;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(fisherX - brace, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(fisherX + 14 + brace * 0.5, feetY - 4); ctx.stroke();
  // Boots.
  ctx.fillStyle = '#171a21';
  ctx.fillRect(fisherX - brace - 4, feetY - 7, 24, 7);
  ctx.fillRect(fisherX + 10 + brace * 0.5, feetY - 7, 24, 7);

  // Coat: a tapered shape from shoulders to hips, lit on the sun side.
  ctx.fillStyle = COAT;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY + breathe);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 4 + breathe, shoulderX + 19, shoulderY + 26);
  ctx.lineTo(hipX + 16, hipY + 8);
  ctx.lineTo(hipX - 15, hipY + 8);
  ctx.quadraticCurveTo(shoulderX - 19, shoulderY + 30, shoulderX - 17, shoulderY + breathe);
  ctx.fill();
  ctx.fillStyle = COAT_LIT;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 6, shoulderY + breathe);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 2 + breathe, shoulderX + 19, shoulderY + 26);
  ctx.lineTo(hipX + 16, hipY + 8);
  ctx.lineTo(hipX + 4, hipY + 8);
  ctx.closePath();
  ctx.fill();
  // Scarf in a hopeful red.
  ctx.fillStyle = '#b8432f';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY + 6 + breathe, 15, 6.5, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(shoulderX - 12, shoulderY + 8 + breathe, 8, 24 + Math.sin(time * 2.2) * 2.5);

  // Head and wide-brim hat.
  const headX = shoulderX + 4 + lean * 4;
  const headY = shoulderY - 17 + breathe;
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(headX, headY, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = HAT;
  ctx.beginPath(); ctx.ellipse(headX, headY - 8, 27, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(headX - 14, headY - 8);
  ctx.quadraticCurveTo(headX, headY - 27, headX + 14, headY - 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e5433';
  ctx.fillRect(headX - 14, headY - 11.5, 28, 4);

  // Arms reaching to the rod grip; the far arm is darker.
  const { handX, handY } = rodTipFor(fisherX, pose, lean, bend, rodTier);
  ctx.strokeStyle = '#22252f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6, shoulderY + 12);
  ctx.quadraticCurveTo(handX - 26, handY + 16, handX - 12, handY + 4);
  ctx.stroke();
  ctx.strokeStyle = COAT_LIT;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 10, shoulderY + 12);
  ctx.quadraticCurveTo(handX - 14, handY + 20, handX, handY);
  ctx.stroke();
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();

  drawRod(ctx, fisherX, pose, lean, bend, rodTier);
  drawLantern(ctx, fisherX - 44, feetY - 30, phaseIndex, time);
}

// The rod is a quadratic curve from grip to tip; bend pulls the tip toward
// the fish so the strain reads at a glance.
export function drawRod(ctx, fisherX, pose, lean, bend, rodTier) {
  const { handX, handY, tipX, tipY, angle, rodLen } = rodTipFor(fisherX, pose, lean, bend, rodTier);
  const buttX = handX - Math.cos(angle) * 34;
  const buttY = handY - Math.sin(angle) * 34;
  const midX = handX + Math.cos(angle) * rodLen * 0.55 - bend * 8;
  const midY = handY + Math.sin(angle) * rodLen * 0.55 + bend * 10;
  ctx.strokeStyle = rodTier >= 2 ? '#7a4a8a' : rodTier === 1 ? '#8a5a34' : '#6b4a2e';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY - 1.6);
  ctx.quadraticCurveTo(midX, midY - 1.6, tipX, tipY - 1.2);
  ctx.stroke();
  // Reel: a little drum under the grip.
  ctx.fillStyle = '#39404e';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 11, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9ccd4';
  ctx.beginPath(); ctx.arc(handX - 8, handY + 11, 3.4, 0, Math.PI * 2); ctx.fill();
  return { tipX, tipY };
}

function drawLantern(ctx, x, y, phaseIndex, time) {
  const flicker = phaseIndex >= 1 ? 0.9 + Math.sin(time * 11) * 0.06 + Math.sin(time * 23.7) * 0.04 : 0.25;
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y - 20, 8, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(x - 11, y - 14, 22, 5);
  ctx.fillRect(x - 12, y + 12, 24, 5);
  ctx.fillStyle = `rgba(255,205,110,${flicker})`;
  ctx.fillRect(x - 8.5, y - 9, 17, 21);
  ctx.fillStyle = '#fff6da';
  ctx.beginPath(); ctx.ellipse(x, y + 2, 4.2, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(44,38,32,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 8.5, y - 9, 17, 21);
}
