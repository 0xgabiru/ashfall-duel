// ASHFALL DUEL — the moves. One function per attack, one resolver that
// decides whether an active attack connects, and the spark it leaves.

import {
  attackIsActive, attackReachPoint, buildSuperMeter, takeHit, startAttack,
} from './fighters.js';

// Throw a jab: quick, short, the move that starts most exchanges.
export function throwJab(f, jumpHeld) {
  const kind = jumpHeld ? 'uppercut' : 'jab';
  return startAttack(f, kind);
}

// Throw a heavy: slow to come out, long reach, big knockback.
export function throwHeavy(f) {
  return startAttack(f, 'heavy');
}

// Throw an uppercut: anti-air, launches the victim upward.
export function throwUppercut(f) {
  return startAttack(f, 'uppercut');
}

// Throw the super special: only at a full meter, spent on use.
export function throwSpecial(f) {
  return startAttack(f, 'special');
}

// Do two bodies overlap enough for a hit? An attack connects when the
// victim stands inside its sweep: in front of the attacker, and no
// further than the move's reach plus the victim's body. Testing the
// reach point itself would whiff point-blank, because a long move's
// point lands past a close victim.
export function attackConnects(attacker, victim) {
  if (!attackIsActive(attacker)) return false;
  if (victim.state === 'ko') return false;
  const range = attacker.attack.move.range;
  const half = victim.def.width / 2;
  const dx = (victim.x - attacker.x) * attacker.facing;
  const inX = dx > -half && dx <= range + half + 6;
  const p = attackReachPoint(attacker);
  const top = victim.y - victim.def.height;
  const inY = p.y >= top - 10 && p.y <= victim.y + 4;
  return inX && inY;
}

// Resolve one frame of combat between the two fighters. Returns an event
// the game loop can turn into sparks, shake and sound, or null.
export function resolveCombat(a, b) {
  for (const [attacker, victim] of [[a, b], [b, a]]) {
    if (!attacker.attack || attacker.attack.hitDone) continue;
    if (!attackIsActive(attacker)) continue;
    if (!attackConnects(attacker, victim)) continue;
    attacker.attack.hitDone = true;
    const move = attacker.attack.move;
    const wasBlocked = victim.blocking && victim.onGround;
    takeHit(victim, move, attacker);
    buildSuperMeter(attacker, move.meter);
    attacker.hitstop = move.hitstop;
    // The spark lands on the victim's near edge, not at the far end of
    // the attack's reach, so a long move still sparks on the body it hit.
    const p = attackReachPoint(attacker);
    return {
      type: wasBlocked ? 'block' : 'hit',
      x: victim.x - attacker.facing * (victim.def.width / 2),
      y: p.y,
      kind: attacker.attack.kind,
      heavy: move.damage >= 11,
      victim,
    };
  }
  return null;
}

// Keep the fighters from walking through each other: push them apart.
export function separateFighters(a, b, minGap) {
  const gap = a.x - b.x;
  const overlap = minGap - Math.abs(gap);
  if (overlap <= 0) return;
  const push = overlap / 2;
  if (gap > 0) {
    a.x += push;
    b.x -= push;
  } else {
    a.x -= push;
    b.x += push;
  }
}
