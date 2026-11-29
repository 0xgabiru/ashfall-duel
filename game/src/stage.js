// ASHFALL DUEL — the stage. A stone bridge over a volcano crater at
// sunset: a dark sky so the bright fighters read, a glowing lava floor
// below the bridge, and ash falling through the whole scene. The ash uses
// a seeded generator so a screenshot renders the same flakes every time.

import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';

// A tiny deterministic generator: the same seed gives the same ash.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createStage(seed = 20261129) {
  const rand = mulberry32(seed);
  const ash = [];
  for (let i = 0; i < 90; i += 1) {
    ash.push({
      x: rand() * VIEW_W,
      y: rand() * VIEW_H,
      size: 1 + rand() * 2.6,
      drift: 0.2 + rand() * 0.6,
      fall: 0.35 + rand() * 0.8,
      alpha: 0.25 + rand() * 0.55,
    });
  }
  const embers = [];
  for (let i = 0; i < 26; i += 1) {
    embers.push({
      x: 120 + rand() * (VIEW_W - 240),
      y: GROUND_Y + 40 + rand() * 60,
      r: 1 + rand() * 2.2,
      phase: rand() * Math.PI * 2,
      speed: 0.5 + rand() * 1.2,
    });
  }
  return { ash, embers, time: 0 };
}

export function stepStage(stage) {
  stage.time += 1;
  for (const flake of stage.ash) {
    flake.y += flake.fall;
    flake.x += flake.drift + Math.sin((stage.time + flake.y) * 0.01) * 0.3;
    if (flake.y > VIEW_H) {
      flake.y = -4;
      flake.x = Math.random() * VIEW_W;
    }
    if (flake.x > VIEW_W + 4) flake.x = -4;
  }
  for (const ember of stage.embers) {
    ember.phase += 0.03 * ember.speed;
  }
}

export function drawStage(ctx, stage) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241028');
  sky.addColorStop(0.45, '#57203a');
  sky.addColorStop(0.8, '#8a3a2e');
  sky.addColorStop(1, '#c65a28');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Low sun, half hidden behind the crater rim.
  const sun = ctx.createRadialGradient(880, 430, 10, 880, 430, 150);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 150, 70, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 50, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(700, 260, 360, 340);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(880, 430, 52, 0, Math.PI * 2);
  ctx.fill();

  // The volcano cone, dark against the sky.
  ctx.fillStyle = '#2a1420';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(180, 470);
  ctx.lineTo(330, 400);
  ctx.lineTo(430, 470);
  ctx.lineTo(560, 430);
  ctx.lineTo(700, 500);
  ctx.lineTo(820, 440);
  ctx.lineTo(980, 500);
  ctx.lineTo(1120, 430);
  ctx.lineTo(1280, 490);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Smoke curling from the crater: soft, overlapping, drifting puffs.
  ctx.fillStyle = 'rgba(96, 74, 96, 0.32)';
  for (let i = 0; i < 6; i += 1) {
    const wobble = Math.sin(stage.time * 0.01 + i * 1.4) * 18;
    ctx.beginPath();
    ctx.arc(330 + wobble + i * 4, 384 - i * 20, 20 + i * 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lava below the bridge: a glowing floor with slow bubbles.
  const lava = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  lava.addColorStop(0, '#ff7a1a');
  lava.addColorStop(0.25, '#e8491d');
  lava.addColorStop(1, '#5c0e08');
  ctx.fillStyle = lava;
  ctx.fillRect(0, GROUND_Y + 96, VIEW_W, VIEW_H - GROUND_Y - 96);
  for (const ember of stage.embers) {
    const glow = 0.5 + Math.sin(ember.phase) * 0.4;
    ctx.fillStyle = `rgba(255, ${Math.floor(180 + glow * 60)}, 60, ${0.5 + glow * 0.4})`;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The stone bridge deck.
  ctx.fillStyle = '#4a3b33';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 16);
  ctx.fillStyle = '#6b584c';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  ctx.fillStyle = '#3a2d26';
  for (let x = 0; x < VIEW_W; x += 86) {
    ctx.fillRect(x, GROUND_Y, 3, 16);
  }
  // Rope rails on both sides of the deck.
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 42);
  ctx.quadraticCurveTo(VIEW_W / 2, GROUND_Y - 26, VIEW_W, GROUND_Y - 42);
  ctx.stroke();
  ctx.fillStyle = '#5d4632';
  for (let x = 40; x < VIEW_W; x += 160) {
    ctx.fillRect(x, GROUND_Y - 46, 8, 46);
  }
  // The chasm under the bridge: dark gap between deck and lava.
  const gap = ctx.createLinearGradient(0, GROUND_Y + 16, 0, GROUND_Y + 96);
  gap.addColorStop(0, '#160a10');
  gap.addColorStop(1, '#3a0d06');
  ctx.fillStyle = gap;
  ctx.fillRect(0, GROUND_Y + 16, VIEW_W, 80);

  // Falling ash, drawn over everything.
  for (const flake of stage.ash) {
    ctx.fillStyle = `rgba(230, 220, 210, ${flake.alpha})`;
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
    ctx.fill();
  }
}
