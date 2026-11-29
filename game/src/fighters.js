// ASHFALL DUEL — the fighters. A fighter is a small state machine: idle,
// walk, jump, dash, block, one attack at a time, hit, ko, win. The fight
// loop asks it to start moves; moves.js resolves whether they connect.

import {
  GRAVITY, GROUND_Y, STAGE_LEFT, STAGE_RIGHT, MOVES, MOVES_SELA_SPECIAL,
  DASH_SPEED, DASH_FRAMES, BLOCK_CHIP, METER_MAX, METER_ON_TAKE_HIT,
  METER_ON_BLOCK,
} from './config.js';

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    health: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | dash | block | attack | hit | ko | win
    attack: null, // { kind, frame, move } while an attack runs
    stateFrame: 0,
    hitstop: 0,
    airTime: 0,
    onGround: true,
    blocking: false,
    walkPhase: 0,
    koFrame: 0,
  };
}

export function resetFighterForRound(f, x, facing) {
  f.x = x;
  f.y = GROUND_Y;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.health = 100;
  f.meter = 0;
  f.state = 'idle';
  f.attack = null;
  f.stateFrame = 0;
  f.hitstop = 0;
  f.airTime = 0;
  f.onGround = true;
  f.blocking = false;
  f.walkPhase = 0;
  f.koFrame = 0;
}

function moveData(f, kind) {
  const base = kind === 'special' && f.def.id === 'sela'
    ? MOVES_SELA_SPECIAL : MOVES[kind];
  return {
    ...base,
    range: Math.round(base.range * f.def.reachScale),
    recovery: Math.round(base.recovery * f.def.recoveryScale),
  };
}

// Start an attack if the fighter is free to act. Returns true when it began.
export function startAttack(f, kind) {
  if (f.state === 'ko' || f.state === 'win') return false;
  if (f.state === 'attack' || f.state === 'hit') return false;
  if (kind === 'special' && f.meter < METER_MAX) return false;
  const move = moveData(f, kind);
  if (kind === 'special') f.meter = 0;
  f.attack = { kind, frame: 0, move, hitDone: false };
  f.state = 'attack';
  f.stateFrame = 0;
  f.vx = 0;
  return true;
}

export function startDash(f, dir) {
  if (f.state === 'ko' || f.state === 'win') return false;
  if (f.state === 'attack' || f.state === 'hit' || !f.onGround) return false;
  f.state = 'dash';
  f.stateFrame = 0;
  f.vx = DASH_SPEED * dir;
  return true;
}

export function startJump(f) {
  if (f.state === 'ko' || f.state === 'win') return false;
  if (!f.onGround) return false;
  if (f.state === 'attack' || f.state === 'hit') return false;
  f.vy = f.def.jump;
  f.onGround = false;
  f.state = 'jump';
  f.stateFrame = 0;
  return true;
}

// A hit lands on this fighter. Blocking soaks almost all of it.
export function takeHit(f, move, attacker) {
  if (f.state === 'ko') return;
  const blocked = f.blocking && f.onGround && f.facing !== attacker.facing;
  const damage = blocked ? BLOCK_CHIP : move.damage;
  f.health = Math.max(0, f.health - damage);
  f.meter = Math.min(
    METER_MAX,
    f.meter + (blocked ? METER_ON_BLOCK : METER_ON_TAKE_HIT),
  );
  if (f.health <= 0) {
    f.state = 'ko';
    f.koFrame = 0;
    f.attack = null;
    f.vx = move.knockback * 0.6 * attacker.facing;
    f.vy = -6;
    f.onGround = false;
    return;
  }
  f.state = 'hit';
  f.stateFrame = 0;
  f.attack = null;
  f.hitstop = move.hitstop;
  f.vx = move.knockback * attacker.facing * (blocked ? 0.4 : 1);
  if (move.launch) {
    f.vy = move.launch;
    f.onGround = false;
  }
}

export function buildSuperMeter(f, amount) {
  f.meter = Math.min(METER_MAX, f.meter + amount);
}

// One fixed step of physics and state time. Input is applied by the caller
// through walkFighter / startJump / startDash / startAttack / blockStance.
export function stepFighter(f, dt) {
  f.stateFrame += 1;

  if (f.hitstop > 0) {
    f.hitstop -= 1;
    return;
  }

  // An attack runs its own clock: startup, active, recovery, then idle.
  if (f.state === 'attack' && f.attack) {
    f.attack.frame += 1;
    const total = f.attack.move.startup + f.attack.move.active + f.attack.move.recovery;
    if (f.attack.frame >= total) {
      f.attack = null;
      f.state = f.onGround ? 'idle' : 'jump';
      f.stateFrame = 0;
    }
  } else if (f.state === 'hit') {
    if (f.stateFrame >= 12) {
      f.state = f.onGround ? 'idle' : 'jump';
      f.stateFrame = 0;
    }
  } else if (f.state === 'dash') {
    if (f.stateFrame >= DASH_FRAMES) {
      f.state = f.onGround ? 'idle' : 'jump';
      f.stateFrame = 0;
      f.vx = 0;
    }
  }

  if (f.state === 'ko') f.koFrame += 1;

  // Gravity and the floor.
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    f.airTime += 1;
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    if (!f.onGround) {
      f.onGround = true;
      f.airTime = 0;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateFrame = 0;
      }
    }
  }

  // Friction on the ground when not walking or dashing.
  if (f.onGround && f.state !== 'walk' && f.state !== 'dash') {
    f.vx *= 0.7;
    if (Math.abs(f.vx) < 0.2) f.vx = 0;
  }

  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
  if (f.state === 'walk') f.walkPhase += 0.25;
}

export function walkFighter(f, dir) {
  if (f.state === 'ko' || f.state === 'win') return;
  if (f.state === 'attack' || f.state === 'hit') return;
  if (!f.onGround) return;
  f.state = 'walk';
  f.vx = dir * f.def.speed;
}

// Hold a guard. Returns true while the fighter is actually blocking.
export function blockStance(f, holding) {
  if (f.state === 'ko' || f.state === 'win') {
    f.blocking = false;
    return false;
  }
  if (!f.onGround || f.state === 'attack' || f.state === 'hit') {
    f.blocking = false;
    return false;
  }
  f.blocking = holding;
  if (holding && f.state !== 'dash') f.state = 'block';
  else if (!holding && f.state === 'block') f.state = 'idle';
  if (holding) f.vx = 0;
  return holding;
}

// Is this attack in its active window right now?
export function attackIsActive(f) {
  if (!f.attack) return false;
  const { frame, move } = f.attack;
  return frame >= move.startup && frame < move.startup + move.active;
}

// The point a hit would land: in front of the fighter's fist or foot.
export function attackReachPoint(f) {
  const range = f.attack ? f.attack.move.range : 0;
  return { x: f.x + f.facing * range, y: f.y - f.def.height * 0.62 };
}
