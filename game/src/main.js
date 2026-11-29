// ASHFALL DUEL — the game loop. A fixed 60 Hz step drives the fight:
// title, round intro, the fight itself, the KO slow-mo, the round winner
// and the match winner. Player 2 is driven by a simple computer opponent
// until a Player 2 key is pressed, so one person can play it alone.

import {
  VIEW_W, VIEW_H, ROUND_TIME, ROUNDS_TO_WIN, WALK_PUSH,
  KEYS_P1, KEYS_P2, METER_MAX,
} from './config.js';
import { createStage, stepStage } from './stage.js';
import {
  createInput, attachKeyboard, endInputFrame, keyPressed, readFighterInput,
} from './input.js';
import {
  walkFighter, startJump, startDash, blockStance, stepFighter,
  resetFighterForRound,
} from './fighters.js';
import { throwJab, throwHeavy, throwUppercut, throwSpecial, resolveCombat, separateFighters } from './moves.js';
import { renderFrame, createSparks, spawnHitSpark, spawnBlockSpark } from './render.js';
import {
  ensureAudio, playPunch, playBlock, playJump, playDash, playSpecial,
  playKO, playRoundStart,
} from './audio.js';
import { applyShot, makeFighters } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame() {
  const { p1, p2 } = makeFighters();
  return {
    stage: createStage(20261129),
    p1,
    p2,
    phase: 'title', // title | intro | fight | roundEnd | matchEnd | paused
    phaseFrame: 0,
    round: 1,
    timer: ROUND_TIME,
    time: 0,
    banner: null,
    sparks: createSparks(),
    shake: 0,
    slowmo: 0,
    p2Human: false,
    cpuCooldown: 0,
    input: createInput(),
  };
}

const g = newGame();
attachKeyboard(g.input);

// ---- round flow -------------------------------------------------------------

function showBanner(g, text, sub, color) {
  g.banner = { text, sub: sub || null, start: g.time, color: color || '#ffd23f' };
}

function startRound(g) {
  resetFighterForRound(g.p1, 440, 1);
  resetFighterForRound(g.p2, 840, -1);
  g.timer = ROUND_TIME;
  g.phase = 'intro';
  g.phaseFrame = 0;
  showBanner(g, `ROUND ${g.round}`, null);
  playRoundStart();
}

function startMatch(g) {
  g.p1.roundsWon = 0;
  g.p2.roundsWon = 0;
  g.round = 1;
  startRound(g);
}

function endRound(g, winner) {
  if (winner) winner.roundsWon += 1;
  g.phase = 'roundEnd';
  g.phaseFrame = 0;
  g.slowmo = 0;
  if (winner) {
    winner.state = 'win';
    winner.attack = null;
    winner.vx = 0;
  }
}

function endMatch(g) {
  g.phase = 'matchEnd';
  g.phaseFrame = 0;
  g.banner = null;
}

// ---- the computer opponent --------------------------------------------------

// A simple sparring partner for Player 2: walk in, strike when close,
// block sometimes when Kara attacks, jump rarely. It only runs until a
// human presses a Player 2 key.
function driveComputerFighter(g) {
  const cpu = g.p2;
  const foe = g.p1;
  if (cpu.state === 'ko' || cpu.state === 'win') return;
  if (g.cpuCooldown > 0) {
    g.cpuCooldown -= 1;
    return;
  }
  const dist = Math.abs(foe.x - cpu.x);
  const dir = foe.x > cpu.x ? 1 : -1;
  const roll = Math.random();
  if (cpu.state === 'attack' || cpu.state === 'hit') return;
  if (foe.attack && dist < 200 && roll < 0.3) {
    blockStance(cpu, true);
    g.cpuCooldown = 18;
    return;
  }
  blockStance(cpu, false);
  if (dist > 190) {
    walkFighter(cpu, dir);
    if (roll < 0.06) startJump(cpu);
  } else if (dist > 120) {
    walkFighter(cpu, dir);
    if (roll < 0.12) throwHeavy(cpu);
  } else if (roll < 0.5) {
    throwJab(cpu, false);
  } else if (roll < 0.68) {
    throwHeavy(cpu);
  } else if (roll < 0.76) {
    throwUppercut(cpu);
  } else if (roll < 0.82 && cpu.meter >= METER_MAX) {
    throwSpecial(cpu);
  } else if (roll < 0.9) {
    startDash(cpu, dir);
  }
  g.cpuCooldown = 14 + Math.floor(Math.random() * 18);
}

// ---- one fixed step ---------------------------------------------------------

function applyFighterInput(g, f, intent, isP2) {
  if (intent.dash) {
    startDash(f, intent.dash);
    playDash();
  }
  if (intent.jump) {
    if (startJump(f)) playJump();
  }
  if (intent.jab) throwJab(f, intent.jumpHeld);
  if (intent.heavy) throwHeavy(f);
  if (intent.uppercut) throwUppercut(f);
  if (intent.special) {
    if (throwSpecial(f)) playSpecial();
  }
  blockStance(f, intent.block);
  if (intent.move !== 0 && !intent.block) {
    walkFighter(f, intent.move);
  } else if (f.state === 'walk') {
    f.state = 'idle';
    f.vx = 0;
  }
}

function stepGame(g) {
  g.time += 1;
  stepStage(g.stage);
  if (g.shake > 0) g.shake *= 0.86;
  if (g.shake < 0.4) g.shake = 0;

  if (g.phase === 'title') {
    if (g.input.anyKey) {
      ensureAudio();
      startMatch(g);
    }
    return;
  }

  if (g.phase === 'paused') {
    if (keyPressed(g.input, 'KeyP')) g.phase = 'fight';
    return;
  }

  if (g.phase === 'matchEnd') {
    if (keyPressed(g.input, 'KeyR')) startMatch(g);
    return;
  }

  if (keyPressed(g.input, 'KeyP') && (g.phase === 'fight' || g.phase === 'intro')) {
    g.phase = 'paused';
    return;
  }

  // Face each other while free to act.
  for (const [f, foe] of [[g.p1, g.p2], [g.p2, g.p1]]) {
    if ((f.state === 'idle' || f.state === 'walk' || f.state === 'block') && f.onGround) {
      f.facing = foe.x > f.x ? 1 : -1;
    }
  }

  if (g.phase === 'intro') {
    g.phaseFrame += 1;
    if (g.phaseFrame === 55) showBanner(g, 'FIGHT!', null, '#ff5a3c');
    if (g.phaseFrame >= 80) {
      g.phase = 'fight';
      g.phaseFrame = 0;
      g.banner = null;
    }
    stepFighter(g.p1, 1);
    stepFighter(g.p2, 1);
    separateFighters(g.p1, g.p2, WALK_PUSH);
    return;
  }

  if (g.phase === 'roundEnd') {
    g.phaseFrame += 1;
    stepFighter(g.p1, 1);
    stepFighter(g.p2, 1);
    if (g.phaseFrame >= 150) {
      if (g.p1.roundsWon >= ROUNDS_TO_WIN || g.p2.roundsWon >= ROUNDS_TO_WIN) {
        endMatch(g);
      } else {
        g.round += 1;
        startRound(g);
      }
    }
    return;
  }

  // The fight.
  if (g.slowmo > 0) {
    g.slowmo -= 1;
    if (g.slowmo % 3 !== 0) return; // slow motion: step every third frame
  }

  const intent1 = readFighterInput(g.input, KEYS_P1, 'p1');
  applyFighterInput(g, g.p1, intent1, false);

  // Any Player 2 key hands Player 2 to a human.
  if (!g.p2Human) {
    const p2Codes = Object.values(KEYS_P2);
    if (p2Codes.some((c) => g.input.held.has(c) || g.input.pressed.has(c))) {
      g.p2Human = true;
    }
  }
  if (g.p2Human) {
    const intent2 = readFighterInput(g.input, KEYS_P2, 'p2');
    applyFighterInput(g, g.p2, intent2, true);
  } else {
    driveComputerFighter(g);
  }

  stepFighter(g.p1, 1);
  stepFighter(g.p2, 1);
  separateFighters(g.p1, g.p2, WALK_PUSH);

  // A hit lands: sparks, shake, sound, and the victim's slow-mo on KO.
  const event = resolveCombat(g.p1, g.p2);
  if (event) {
    if (event.type === 'hit') {
      spawnHitSpark(g.sparks, event.x, event.y, event.heavy, event.kind === 'special' ? '#ff9a3d' : undefined);
      // The victim flashes white for a frame or two: the hit reads even
      // in a still frame, not just while the game is moving.
      event.victim.flash = 2;
      playPunch(event.heavy);
      g.shake = event.heavy ? 9 : 4;
      if (event.victim.state === 'ko') {
        playKO();
        g.slowmo = 45;
        g.shake = 14;
        showBanner(g, 'K.O.', `${event.victim === g.p2 ? 'KARA' : 'SELA'} TAKES ROUND ${g.round}`, '#ff5a3c');
        endRound(g, event.victim === g.p2 ? g.p1 : g.p2);
      }
    } else {
      spawnBlockSpark(g.sparks, event.x, event.y);
      playBlock();
      g.shake = 2;
    }
  }

  // The clock runs out: the healthier fighter takes the round.
  g.timer -= 1 / 60;
  if (g.timer <= 0) {
    g.timer = 0;
    const winner = g.p1.health === g.p2.health
      ? null
      : g.p1.health > g.p2.health ? g.p1 : g.p2;
    showBanner(g, 'TIME UP', winner ? `${winner.def.name} TAKES ROUND ${g.round}` : 'DRAW — ROUND REPLAYED', '#ffd23f');
    endRound(g, winner);
    if (!winner) g.round = Math.max(1, g.round); // replay the same round
  }
}

// ---- boot -------------------------------------------------------------------

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  // A scripted screenshot: set the exact scene, paint one frame, freeze.
  if (applyShot(g, shotName)) {
    renderFrame(ctx, g);
    document.title = `ASHFALL DUEL — shot ${shotName}`;
  } else {
    document.title = 'ASHFALL DUEL — unknown shot';
    renderFrame(ctx, g);
  }
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;
  function frame(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP) {
      stepGame(g);
      endInputFrame(g.input);
      acc -= STEP;
    }
    renderFrame(ctx, g);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
