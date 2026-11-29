// ASHFALL DUEL — everything the player sees: the fighters, drawn as
// procedural vector sprites with distinct silhouettes, the HUD (health,
// super meter, timer, round pips), hit sparks, screen shake, and the
// title, banner and winner screens. No image files: every pixel is code.

import { VIEW_W, VIEW_H, GROUND_Y, METER_MAX } from './config.js';
import { drawStage } from './stage.js';

// ---- sparks ---------------------------------------------------------------

export function createSparks() {
  return [];
}

export function spawnHitSpark(sparks, x, y, heavy, color) {
  const count = heavy ? 22 : 12;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = (heavy ? 7 : 5) * (0.5 + Math.random());
    sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: heavy ? 18 : 12,
      maxLife: heavy ? 18 : 12,
      size: 2 + Math.random() * (heavy ? 4 : 2.5),
      color: color || (heavy ? '#ffd23f' : '#ffe9a8'),
    });
  }
}

export function spawnBlockSpark(sparks, x, y) {
  for (let i = 0; i < 8; i += 1) {
    sparks.push({
      x, y,
      vx: (Math.random() - 0.5) * 6,
      vy: -Math.random() * 4,
      life: 9,
      maxLife: 9,
      size: 1.5 + Math.random() * 1.5,
      color: '#b8c7d9',
    });
  }
}

function stepSparks(sparks) {
  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.35;
    s.life -= 1;
    if (s.life <= 0) sparks.splice(i, 1);
  }
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- fighters -------------------------------------------------------------

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Draw one fighter at its position. The figure faces +x; the caller flips
// the context for a fighter facing left. `pose` picks the limbs' angles.
function drawFighterFigure(ctx, f, time) {
  const d = f.def;
  const h = d.height;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.x) * 2 : 0;
  const crouch = f.state === 'block' ? 10 : 0;
  const hipY = -h * 0.52 + crouch;
  const shoulderY = -h * 0.82 + crouch;
  const headY = -h * 0.94 + crouch + bob * 0.4;

  // KO: lying flat on the bridge.
  if (f.state === 'ko') {
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(f.facing * -0.12);
    ctx.fillStyle = d.pants;
    ctx.fillRect(-h * 0.42, -14, h * 0.84, 22);
    ctx.fillStyle = d.body;
    ctx.fillRect(-h * 0.18, -22, h * 0.42, 26);
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(h * 0.32, -12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(h * 0.32, -18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const airTuck = !f.onGround ? 14 : 0;

  // Legs: back leg, then front leg.
  limb(ctx, 0, hipY, -14 + walkSwing, 0, 13, d.pants);
  limb(ctx, 0, hipY, 16 - walkSwing, -airTuck, 13, d.pants);
  // Feet.
  ctx.fillStyle = d.bodyDark;
  ctx.fillRect(-20 + walkSwing, -7, 16, 7);
  ctx.fillRect(10 - walkSwing, -7 - airTuck, 16, 7);

  // Torso: a broad gi top, wider for Sela, slimmer for Kara.
  const torsoW = d.id === 'sela' ? 46 : 38;
  ctx.fillStyle = d.body;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2, hipY);
  ctx.lineTo(-torsoW / 2 - 4, shoulderY + 6);
  ctx.lineTo(torsoW / 2 - 2, shoulderY);
  ctx.lineTo(torsoW / 2 + 2, hipY);
  ctx.closePath();
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-torsoW / 2 - 2, hipY - 8, torsoW + 4, 6);
  // Sela's stone pauldrons; Kara's open collar.
  if (d.id === 'sela') {
    ctx.fillStyle = d.bodyDark;
    ctx.beginPath();
    ctx.arc(-6, shoulderY + 4, 12, 0, Math.PI * 2);
    ctx.arc(8, shoulderY + 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.fillRect(-14, shoulderY + 2, 30, 3);
  } else {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-8, shoulderY + 2);
    ctx.lineTo(0, shoulderY + 16);
    ctx.lineTo(10, shoulderY + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Head with the fighter's silhouette: Kara's flame crest, Sela's topknot.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(4, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1216';
  ctx.fillRect(10, headY - 4, 4, 3); // eye
  if (d.id === 'kara') {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 6);
    ctx.lineTo(2, headY - 26);
    ctx.lineTo(8, headY - 10);
    ctx.lineTo(16, headY - 22);
    ctx.lineTo(16, headY - 4);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(2, headY - 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, headY - 24, 8, 10);
  }

  // Arms, posed by state.
  const arm = (x1, y1, x2, y2, w, color) => limb(ctx, x1, y1, x2, y2, w, color || d.body);
  const shX = 2;
  const shY = shoulderY + 4;
  if (f.state === 'block') {
    arm(shX, shY, 26, shY + 22, 10);
    arm(shX, shY, 30, shY - 6, 10);
    ctx.fillStyle = d.trim;
    ctx.fillRect(22, shY - 8, 12, 34);
  } else if (f.state === 'attack' && f.attack) {
    const { kind, frame, move } = f.attack;
    const ext = frame < move.startup
      ? (frame / move.startup) * 0.4
      : frame < move.startup + move.active ? 1 : 0.6;
    if (kind === 'jab') {
      arm(shX, shY, shX + 58 * ext, shY - 4, 11);
      arm(shX, shY, 12, shY + 20, 10);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(shX + 58 * ext, shY - 4, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'heavy') {
      const swing = Math.sin((frame / (move.startup + move.active)) * Math.PI);
      arm(shX, shY, shX + 30 + swing * 46, shY - 26 + swing * 30, 12);
      arm(shX, shY, 10, shY + 22, 10);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(shX + 30 + swing * 46, shY - 26 + swing * 30, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'uppercut') {
      arm(shX, shY, shX + 20, shY - 62 * ext, 12);
      arm(shX, shY, 12, shY + 20, 10);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(shX + 20, shY - 62 * ext, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'special') {
      arm(shX, shY, shX + 44, shY - 18, 12);
      arm(shX, shY, shX + 44, shY + 18, 12);
      // The special's energy glow at the hands.
      const glow = ctx.createRadialGradient(shX + 52, shY, 2, shX + 52, shY, 34);
      glow.addColorStop(0, d.id === 'kara' ? 'rgba(255, 120, 30, 0.9)' : 'rgba(120, 190, 255, 0.9)');
      glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(shX + 52, shY, 34, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'hit') {
    arm(shX, shY, -14, shY - 14, 10);
    arm(shX, shY, 6, shY + 24, 10);
  } else if (f.state === 'win') {
    arm(shX, shY, shX + 10, shY - 56, 11);
    arm(shX, shY, 22, shY + 18, 10);
  } else {
    // Guard: both fists up, ready.
    const sway = Math.sin(time * 0.08 + f.x) * 2;
    arm(shX, shY, 26, shY - 12 + sway, 10);
    arm(shX, shY, 20, shY + 16, 10);
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(26, shY - 12 + sway, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // A full super meter burns at the fighter's feet.
  if (f.meter >= METER_MAX) {
    ctx.fillStyle = 'rgba(255, 210, 63, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, -2, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighter(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.facing < 0) ctx.scale(-1, 1);
  if (f.state === 'hit') ctx.translate(-6 * f.facing, 0);
  drawFighterFigure(ctx, f, time);
  ctx.restore();
}

// ---- HUD ------------------------------------------------------------------

function drawHealthBar(ctx, x, y, w, h, health, flip, color) {
  ctx.fillStyle = '#1c1216';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a1f24';
  ctx.fillRect(x, y, w, h);
  const fillW = (w * health) / 100;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23f');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Low health flashes the bar's edge.
  if (health <= 25) {
    ctx.strokeStyle = `rgba(255, 60, 40, ${0.5 + 0.5 * Math.sin(Date.now() / 150)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }
}

function drawMeter(ctx, x, y, w, h, meter, flip, full) {
  ctx.fillStyle = '#1c1216';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#241a1e';
  ctx.fillRect(x, y, w, h);
  const fillW = (w * meter) / METER_MAX;
  ctx.fillStyle = full ? '#ffd23f' : '#e8a33d';
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  if (full) {
    ctx.fillStyle = '#5c3d00';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUPER READY', x + w / 2, y + h - 2);
  }
}

function drawRoundPips(ctx, x, y, won, align) {
  for (let i = 0; i < 2; i += 1) {
    const px = align === 'left' ? x + i * 22 : x - i * 22;
    ctx.fillStyle = i < won ? '#ffd23f' : '#3a2d26';
    ctx.beginPath();
    ctx.arc(px, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6f4d';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud(ctx, g) {
  const { p1, p2, timer } = g;
  ctx.textBaseline = 'alphabetic';
  // Player 1, left.
  ctx.fillStyle = '#f2e6d8';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1  KARA', 36, 44);
  drawHealthBar(ctx, 36, 52, 470, 24, p1.health, false, '#e8491d');
  drawMeter(ctx, 36, 82, 470, 10, p1.meter, false, p1.meter >= METER_MAX);
  drawRoundPips(ctx, 44, 112, p1.roundsWon, 'left');
  // Player 2, right.
  ctx.fillStyle = '#f2e6d8';
  ctx.textAlign = 'right';
  ctx.fillText('SELA  P2', VIEW_W - 36, 44);
  drawHealthBar(ctx, VIEW_W - 506, 52, 470, 24, p2.health, true, '#5b7fa6');
  drawMeter(ctx, VIEW_W - 506, 82, 470, 10, p2.meter, true, p2.meter >= METER_MAX);
  drawRoundPips(ctx, VIEW_W - 44, 112, p2.roundsWon, 'right');
  // Timer in the middle.
  ctx.fillStyle = '#1c1216';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 64, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = timer <= 10 ? '#ff5a3c' : '#f2e6d8';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), VIEW_W / 2, 76);
  // Round label under the timer.
  ctx.fillStyle = '#d9c1a3';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`ROUND ${g.round}`, VIEW_W / 2, 122);
  // Controls hint, small, at the bottom.
  ctx.fillStyle = 'rgba(242, 230, 216, 0.55)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · T uppercut · H special', 36, VIEW_H - 16);
  ctx.textAlign = 'right';
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special', VIEW_W - 36, VIEW_H - 16);
}

// ---- banners, title, winner -----------------------------------------------

function drawBanner(ctx, text, sub, scale, color) {
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 9, 13, 0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color || '#ffd23f';
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#f2e6d8';
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(20, 9, 13, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 96px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20, 9, 13, 0.9)';
  ctx.strokeText('ASHFALL DUEL', VIEW_W / 2, 190);
  ctx.fillText('ASHFALL DUEL', VIEW_W / 2, 190);
  ctx.fillStyle = '#f2e6d8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Two ash-blade fighters. One bridge. No mercy.', VIEW_W / 2, 236);
  // Both fighters, posed on the bridge.
  const ghost1 = { ...g.p1, state: 'idle', x: 470, y: GROUND_Y, facing: 1 };
  const ghost2 = { ...g.p2, state: 'idle', x: 810, y: GROUND_Y, facing: -1 };
  drawFighter(ctx, ghost1, g.time);
  drawFighter(ctx, ghost2, g.time);
  // Fighter names sit under the bridge deck, one on each side of center,
  // so they can never run into each other.
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('KARA · ember blade · fast', 600, 600);
  ctx.textAlign = 'left';
  ctx.fillText('SELA · stone breaker · slow', 680, 600);
  const blink = Math.sin(g.time * 0.06) > 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ANY KEY', VIEW_W / 2, 340);
  }
  ctx.fillStyle = 'rgba(242, 230, 216, 0.75)';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · T uppercut · H special', VIEW_W / 2, 640);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special', VIEW_W / 2, 664);
  ctx.fillText('Best of 3 rounds · 60 seconds · land hits to fill the super meter', VIEW_W / 2, 690);
}

function drawWinner(ctx, g) {
  ctx.fillStyle = 'rgba(20, 9, 13, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = g.p1.roundsWon >= 2 ? g.p1 : g.p2;
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.accent;
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20, 9, 13, 0.9)';
  ctx.strokeText(`${winner.def.name} WINS`, VIEW_W / 2, 300);
  ctx.fillText(`${winner.def.name} WINS`, VIEW_W / 2, 300);
  ctx.fillStyle = '#f2e6d8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${winner.def.title} takes the bridge.`, VIEW_W / 2, 348);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS R FOR A REMATCH', VIEW_W / 2, 420);
}

// ---- the frame --------------------------------------------------------------

export function renderFrame(ctx, g) {
  stepSparks(g.sparks);
  ctx.save();
  if (g.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawStage(ctx, g.stage);
  if (g.phase !== 'title') {
    drawFighter(ctx, g.p2, g.time);
    drawFighter(ctx, g.p1, g.time);
  }
  drawSparks(ctx, g.sparks);
  ctx.restore();

  if (g.phase === 'title') {
    drawTitle(ctx, g);
    return;
  }
  drawHud(ctx, g);
  if (g.phase === 'matchEnd') drawWinner(ctx, g);
  else if (g.banner) {
    const age = g.time - g.banner.start;
    const scale = age < 8 ? 0.6 + (age / 8) * 0.4 : 1;
    drawBanner(ctx, g.banner.text, g.banner.sub, scale, g.banner.color);
  }
  if (g.phase === 'paused') {
    ctx.fillStyle = 'rgba(20, 9, 13, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2e6d8';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, 360);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press P to resume', VIEW_W / 2, 400);
  }
}
