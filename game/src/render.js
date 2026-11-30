// ASHFALL DUEL — everything the player sees, v3. The fighters are
// procedural vector sprites with distinct silhouettes; the HUD shows
// health, super meter, timer and round pips; and the v3 duel camera
// magnifies the fight harder than v2, so the fighters fill the frame
// and the sky above their heads shrinks to about a fifth of it. Hit
// sparks are big starbursts with a white impact core. A landed hit no
// longer whites out the victim: v3 flashes her as a white rim plus a
// pale blue tint, so her own colours stay readable in the cover shot.
// A block raises a thick, bright guard arc. No image files: every
// pixel is code.

import {
  VIEW_W, VIEW_H, GROUND_Y, METER_MAX,
  CAMERA_ZOOM, CAMERA_FOCUS_Y, CAMERA_MIN_FOCUS_X, CAMERA_MAX_FOCUS_X,
  SPARK_HIT_COUNT, SPARK_HIT_HEAVY_COUNT, SPARK_HIT_SIZE_MIN,
  SPARK_HIT_SIZE_MAX, SPARK_BLOCK_COUNT, SPARK_BLOCK_SIZE_MIN,
  SPARK_BLOCK_SIZE_MAX, SPARK_CLASH_COUNT, SPARK_CLASH_SHARD_COUNT,
} from './config.js';
import { drawStage, drawForegroundEmbers } from './stage.js';

// ---- sparks ---------------------------------------------------------------
// A spark is a short-lived particle. Shape 'star' is a four-point burst
// (two crossed bars plus a bright core) that reads at contact-sheet size;
// 'dot' is a plain round mote for the small debris; 'shard' is a rock
// chip that tumbles, used by the special-vs-block clash.

export function createSparks() {
  return [];
}

function pushSpark(sparks, x, y, vx, vy, life, size, color, shape, rot, vr) {
  sparks.push({
    x, y, vx, vy, life, maxLife: life,
    size, color, shape: shape || 'dot',
    rot: rot || 0, vr: vr || 0,
  });
}

export function spawnHitSpark(sparks, x, y, heavy, color) {
  const count = heavy ? SPARK_HIT_HEAVY_COUNT : SPARK_HIT_COUNT;
  const base = color || (heavy ? '#ffd23f' : '#ffe9a8');
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    const speed = (heavy ? 9 : 7) * (0.4 + Math.random());
    const size = SPARK_HIT_SIZE_MIN + Math.random() * (SPARK_HIT_SIZE_MAX - SPARK_HIT_SIZE_MIN);
    pushSpark(
      sparks, x, y,
      Math.cos(angle) * speed, Math.sin(angle) * speed - 1.5,
      heavy ? 18 : 14, size, i % 3 === 0 ? '#ffffff' : base,
      size >= 7 ? 'star' : 'dot',
    );
  }
  // The white impact core: one short-lived bright heart at the contact.
  pushSpark(sparks, x, y, 0, 0, 6, 14, '#ffffff', 'star');
}

export function spawnBlockSpark(sparks, x, y) {
  for (let i = 0; i < SPARK_BLOCK_COUNT; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2;
    const speed = 3 + Math.random() * 6;
    const size = SPARK_BLOCK_SIZE_MIN + Math.random() * (SPARK_BLOCK_SIZE_MAX - SPARK_BLOCK_SIZE_MIN);
    pushSpark(
      sparks, x, y,
      Math.cos(angle) * speed, Math.sin(angle) * speed,
      14, size, i % 2 === 0 ? '#e8f2ff' : '#b8c7d9',
      size >= 5 ? 'star' : 'dot',
    );
  }
}

// The clash: Sela's stone shockwave meets Kara's guard. A blue-white
// starburst at the guard plus tumbling rock chips flying back toward
// the attacker, so one frame shows both the special and the block.
export function spawnClashBurst(sparks, x, y) {
  for (let i = 0; i < SPARK_CLASH_COUNT; i += 1) {
    const angle = (i / SPARK_CLASH_COUNT) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 4 + Math.random() * 8;
    const size = 4 + Math.random() * 9;
    pushSpark(
      sparks, x, y,
      Math.cos(angle) * speed, Math.sin(angle) * speed - 2,
      16, size, i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#bfe6ff' : '#7fb8e8'),
      size >= 7 ? 'star' : 'dot',
    );
  }
  for (let i = 0; i < SPARK_CLASH_SHARD_COUNT; i += 1) {
    const angle = Math.PI + (Math.random() - 0.5) * 1.6;
    const speed = 5 + Math.random() * 7;
    pushSpark(
      sparks, x + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 16,
      Math.cos(angle) * speed, Math.sin(angle) * speed - 3,
      20, 6 + Math.random() * 5, i % 2 === 0 ? '#8a7a72' : '#6b5a52',
      'shard', Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.5,
    );
  }
  pushSpark(sparks, x, y, 0, 0, 7, 16, '#ffffff', 'star');
}

function stepSparks(sparks) {
  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    const s = sparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.35;
    s.rot += s.vr;
    s.life -= 1;
    if (s.life <= 0) sparks.splice(i, 1);
  }
}

function drawStarBurst(ctx, s) {
  const r = s.size;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = Math.max(1.5, r * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x - r, s.y);
  ctx.lineTo(s.x + r, s.y);
  ctx.moveTo(s.x, s.y - r);
  ctx.lineTo(s.x, s.y + r);
  ctx.stroke();
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawShard(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.moveTo(0, -s.size);
  ctx.lineTo(s.size * 0.7, s.size * 0.6);
  ctx.lineTo(-s.size * 0.7, s.size * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    if (s.shape === 'star') drawStarBurst(ctx, s);
    else if (s.shape === 'shard') drawShard(ctx, s);
    else {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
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

// The v3 hit flash: a white RIM plus a faint pale-blue tint, never a
// solid white body. v2 filled the victim's torso, head and arm with
// opaque white, which turned Sela into a white ghost on the cover — her
// blue-grey body, the thing that tells the two fighters apart,
// vanished exactly when the punch was supposed to read. Here the body
// keeps its own colours: a thin bright line traces the torso's own
// outline and a ring traces the head, a pale blue wash tints the torso
// at low alpha, and the starburst spark at the contact point does the
// shouting instead. The rim hugs the figure — it is never a loose oval
// floating around her.
function drawHitFlash(ctx, f, h) {
  const torsoW = f.def.id === 'sela' ? 46 : 38;
  const hipY = -h * 0.52 + (f.state === 'block' ? 10 : 0);
  const shoulderY = -h * 0.82 + (f.state === 'block' ? 10 : 0);
  // Pale blue wash over the torso only, not the whole figure.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2, hipY);
  ctx.lineTo(-torsoW / 2 - 4, shoulderY + 6);
  ctx.lineTo(torsoW / 2 - 2, shoulderY);
  ctx.lineTo(torsoW / 2 + 2, hipY);
  ctx.closePath();
  ctx.fill();
  // The bright rim: light catching the side the blow came from — the
  // torso's FRONT edge only, and the front half of the head ring. A
  // closed outline would frame the whole figure like a picture; a
  // partial edge reads as impact light and leaves the rest of the
  // silhouette alone.
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(torsoW / 2 + 2, hipY);
  ctx.lineTo(torsoW / 2 - 2, shoulderY);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, -h * 0.94, 14, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  // A short white streak along the forward arm, so the direction of
  // the blow still reads.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -h * 0.82);
  ctx.lineTo(38, -h * 0.78);
  ctx.stroke();
  ctx.globalAlpha = 1;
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
  // A light rim along the torso's edge, so the figure holds its outline
  // against the dark sky. Sela's pale trim does this job for her; Kara's
  // warm trim does it for him.
  ctx.strokeStyle = d.trim;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2, hipY);
  ctx.lineTo(-torsoW / 2 - 4, shoulderY + 6);
  ctx.lineTo(torsoW / 2 - 2, shoulderY);
  ctx.lineTo(torsoW / 2 + 2, hipY);
  ctx.closePath();
  ctx.stroke();
  ctx.globalAlpha = 1;
  // v3: Sela's warm rim light. Her blue-grey body melts into the purple
  // dusk on her shadow side, so a hot orange edge is painted along the
  // back of her torso and the back of her head — sunset catching stone.
  // It is drawn for Sela only; Kara is already warm all over.
  if (d.id === 'sela') {
    ctx.strokeStyle = '#ff9a3d';
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2, hipY);
    ctx.lineTo(-torsoW / 2 - 4, shoulderY + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, headY, 13, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Belt and trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-torsoW / 2 - 2, hipY - 8, torsoW + 4, 6);
  // Sela's warm accents are lit a step brighter in v3: a glowing belt
  // line and a bright pauldron seam, so she reads warm as well as blue.
  if (d.id === 'sela') {
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(-torsoW / 2 - 2, hipY - 8, torsoW + 4, 2);
  }
  // Sela's stone pauldrons; Kara's open collar.
  if (d.id === 'sela') {
    ctx.fillStyle = d.bodyDark;
    ctx.beginPath();
    ctx.arc(-6, shoulderY + 4, 12, 0, Math.PI * 2);
    ctx.arc(8, shoulderY + 2, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.fillRect(-14, shoulderY + 2, 30, 3);
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(-14, shoulderY + 2, 30, 1);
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
    // The guard shield, v3: a THICK bright arc in front of the
    // forearms, so a block reads at a glance instead of hiding behind a
    // thin crescent. A solid core arc, a wide soft halo behind it, and
    // a second inner arc give it weight; the white glints on top sell
    // the impact of whatever just hit it. The arc is drawn wide and
    // tall on purpose: the clash sparks land on top of it, so it must
    // survive being partly covered.
    ctx.strokeStyle = d.accent;
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(38, shY + 8, 36, -1.15, 1.15);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(38, shY + 8, 44, -1.15, 1.15);
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(38, shY + 8, 27, -1.0, 1.0);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(48, shY - 18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(52, shY + 26, 4, 0, Math.PI * 2);
    ctx.fill();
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
      // The fist drives straight up, past the attacker's own head, so
      // the launch reads even in a still frame.
      arm(shX, shY, shX + 20, shY - 62 * ext, 12);
      arm(shX, shY, 12, shY + 20, 10);
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.arc(shX + 20, shY - 62 * ext, 8, 0, Math.PI * 2);
      ctx.fill();
      // A hot glint on the rising fist: the uppercut's contact point.
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(shX + 20, shY - 62 * ext, 4, 0, Math.PI * 2);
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

  // A hit just landed: rim-flash the victim while the frame holds.
  if (f.flash > 0) drawHitFlash(ctx, f, h);
}

function drawFighter(ctx, f, time) {
  // An airborne fighter casts a soft shadow on the deck below her, so
  // a launch reads as height: the shadow stays on the bridge while the
  // body leaves it. The higher she flies, the smaller and fainter it
  // gets. Drawn in world space, before the fighter's own transform.
  if (!f.onGround && f.state !== 'ko') {
    const lift = Math.max(0, GROUND_Y - f.y);
    const shrink = Math.max(0.45, 1 - lift / 420);
    ctx.save();
    ctx.globalAlpha = 0.45 * shrink;
    ctx.fillStyle = '#160a10';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 4, 48 * shrink, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(f.x, f.y);
  // A fighter launched into the air tilts backwards, head away from the
  // attacker — the launch reads as a tumble, not a float.
  if (!f.onGround && f.state === 'hit') ctx.rotate(-0.32 * f.facing);
  if (f.facing < 0) ctx.scale(-1, 1);
  if (f.state === 'hit') ctx.translate(-6 * f.facing, 0);
  drawFighterFigure(ctx, f, time);
  ctx.restore();
  // The flash lives for a frame or two of real play, and for exactly the
  // one frozen frame of a scripted screenshot.
  if (f.flash > 0) f.flash -= 1;
}

// ---- HUD ------------------------------------------------------------------

// The ghost is the white sliver of damage just taken: it sits between
// the current health and the health a moment ago, so a still frame
// shows that a hit landed recently. Pass ghost <= health to skip it.
function drawHealthBar(ctx, x, y, w, h, health, flip, color, ghost) {
  ctx.fillStyle = '#1c1216';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a1f24';
  ctx.fillRect(x, y, w, h);
  const fillW = (w * health) / 100;
  if (ghost && ghost > health) {
    const ghostW = (w * ghost) / 100;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    if (flip) ctx.fillRect(x + w - ghostW, y, ghostW - fillW, h);
    else ctx.fillRect(x + fillW, y, ghostW - fillW, h);
  }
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
  drawHealthBar(ctx, 36, 52, 470, 24, p1.health, false, '#e8491d', p1.ghostHealth);
  drawMeter(ctx, 36, 82, 470, 10, p1.meter, false, p1.meter >= METER_MAX);
  drawRoundPips(ctx, 44, 112, p1.roundsWon, 'left');
  // Player 2, right.
  ctx.fillStyle = '#f2e6d8';
  ctx.textAlign = 'right';
  ctx.fillText('SELA  P2', VIEW_W - 36, 44);
  drawHealthBar(ctx, VIEW_W - 506, 52, 470, 24, p2.health, true, '#6b93bd', p2.ghostHealth);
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
  // Controls hint, small, at the bottom. Both strings are kept short on
  // purpose: the Player 2 hint ran off the right edge in v1.
  ctx.fillStyle = 'rgba(242, 230, 216, 0.55)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · T uppercut · H special', 36, VIEW_H - 14);
  ctx.textAlign = 'right';
  ctx.fillText('P2: arrows move · ↑ jump · ↓ block · , jab · . heavy · / special', VIEW_W - 24, VIEW_H - 14);
}

// ---- banners, title, winner -----------------------------------------------

function drawBanner(ctx, text, sub, scale, color) {
  ctx.save();
  // High on screen, clear of the fighters' heads now that the duel
  // camera lifts them: a banner at y 300 used to sit on their faces.
  ctx.translate(VIEW_W / 2, 238);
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

// The duel camera: magnify the world around the midpoint of the two
// fighters, so they fill the frame. The HUD, banners and title are drawn
// in screen space afterwards and never zoom. The title screen keeps the
// full unzoomed stage, like v1.
export function renderFrame(ctx, g) {
  stepSparks(g.sparks);
  ctx.save();
  if (g.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  if (g.phase !== 'title') {
    const midX = (g.p1.x + g.p2.x) / 2;
    const focusX = Math.max(CAMERA_MIN_FOCUS_X, Math.min(CAMERA_MAX_FOCUS_X, midX));
    // Vertical follow, v3: at 1.85x a jump lifts a fighter's head about
    // 240 screen pixels, so a fixed focus would push a jumping or
    // launched fighter's head off the top of the frame (and under the
    // HUD). The camera eases upward just enough to keep the highest
    // head-top at least ~132 screen pixels down, and rests back at
    // CAMERA_FOCUS_Y while both fighters stand on the deck. A scripted
    // screenshot renders once, so the camera snaps straight to its
    // target there and the shot stays deterministic.
    const headTop = Math.min(
      g.p1.y - g.p1.def.height - 12,
      g.p2.y - g.p2.def.height - 12,
    );
    const targetFocusY = Math.min(CAMERA_FOCUS_Y, headTop + 228 / CAMERA_ZOOM);
    if (g.camY === undefined) g.camY = targetFocusY;
    g.camY += (targetFocusY - g.camY) * 0.25;
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(CAMERA_ZOOM, CAMERA_ZOOM);
    ctx.translate(-focusX, -g.camY);
  }
  drawStage(ctx, g.stage);
  if (g.phase !== 'title') {
    drawFighter(ctx, g.p2, g.time);
    drawFighter(ctx, g.p1, g.time);
  }
  drawSparks(ctx, g.sparks);
  // Foreground embers drift in front of the fighters, for depth.
  if (g.phase !== 'title') drawForegroundEmbers(ctx, g.stage);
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
