// ASHFALL DUEL — scripted screenshots, v2. A ?shot= name in the URL sets
// the whole game to one exact scene, so the screenshots are deterministic
// renders of the game's own code: the same shot always shows the same
// frame. The game runs a few fixed steps to settle, then freezes.
//
// v2 staging, from the round-1 diagnosis: the cover is a jab that
// CONNECTS at jab range with a starburst and a white hit flash on the
// victim; shot 4 is now a special-vs-block clash, one frame that shows
// both a special move and a block that reads.

import { createFighter, resetFighterForRound } from './fighters.js';
import { FIGHTER_DEFS } from './config.js';
import { spawnHitSpark, spawnBlockSpark, spawnClashBurst } from './render.js';
import { stepStage } from './stage.js';

// The cover: Kara's jab lands on Sela's chest at jab range. Kara stands
// close enough that her extended fist touches Sela's torso; Sela reels
// in the hit pose with a white flash; a big starburst with a white core
// hangs at the point of contact. The duel camera centres on the pair.
function shotCover(g) {
  g.phase = 'fight';
  g.round = 1;
  g.timer = 47;
  resetFighterForRound(g.p1, 580, 1);
  resetFighterForRound(g.p2, 668, -1);
  g.p1.health = 84;
  g.p1.ghostHealth = 88;
  g.p2.health = 71;
  g.p2.ghostHealth = 80;
  g.p1.meter = 62;
  g.p2.meter = 45;
  g.p1.state = 'attack';
  g.p1.attack = {
    kind: 'jab', frame: 5, move: { startup: 4, active: 3, recovery: 8 },
    hitDone: false,
  };
  // Sela takes the jab: hit pose, flashed white, knocked a step back.
  g.p2.state = 'hit';
  g.p2.flash = 2;
  spawnHitSpark(g.sparks, 643, 472, true, '#ffd23f');
  spawnHitSpark(g.sparks, 625, 452, false, '#ff9a3d');
  g.banner = null;
}

// The title screen: both fighters idle on the bridge under the title.
function shotTitle(g) {
  g.phase = 'title';
  g.p1.x = 470;
  g.p2.x = 810;
}

// The KO moment: Sela is down, Kara stands in a win pose, K.O. on screen.
function shotKo(g) {
  g.phase = 'roundEnd';
  g.round = 2;
  g.timer = 33;
  resetFighterForRound(g.p1, 580, 1);
  resetFighterForRound(g.p2, 740, -1);
  g.p1.health = 64;
  g.p2.health = 0;
  g.p2.ghostHealth = 12;
  g.p1.meter = 100;
  g.p2.meter = 30;
  g.p1.roundsWon = 1;
  g.p1.state = 'win';
  g.p2.state = 'ko';
  g.p2.koFrame = 30;
  g.banner = { text: 'K.O.', sub: 'KARA TAKES ROUND 2', start: g.time, color: '#ff5a3c' };
  spawnHitSpark(g.sparks, 720, 430, true, '#ffd23f');
}

// Special vs block: Sela throws her stone shockwave special and Kara
// holds her guard against it. The shockwave's rock chips fly back off
// Kara's shield arc in a blue-white clash burst, and a trail of sparks
// marks the shockwave's path from Sela's hands to the guard — one frame
// that shows a special move (range, a different move) AND a block that
// reads. The old block shot, two fighters standing far apart doing
// nothing visible, is gone.
function shotBlock(g) {
  g.phase = 'fight';
  g.round = 1;
  g.timer = 52;
  resetFighterForRound(g.p1, 560, 1);
  resetFighterForRound(g.p2, 760, -1);
  g.p1.health = 82;
  g.p1.ghostHealth = 86;
  g.p2.health = 90;
  g.p1.meter = 88;
  g.p2.meter = 0; // spent on the special
  g.p1.state = 'block';
  g.p1.blocking = true;
  g.p2.state = 'attack';
  g.p2.attack = {
    kind: 'special', frame: 14, move: { startup: 16, active: 6, recovery: 24 },
    hitDone: false,
  };
  // The clash burst lands on Kara's guard; a trail of small sparks runs
  // back along the shockwave's path toward Sela's glowing hands.
  spawnClashBurst(g.sparks, 602, 468);
  spawnBlockSpark(g.sparks, 620, 480);
  spawnHitSpark(g.sparks, 690, 472, false, '#7fb8e8');
  spawnHitSpark(g.sparks, 655, 466, false, '#bfe6ff');
  g.banner = null;
}

const SHOTS = { cover: shotCover, title: shotTitle, ko: shotKo, block: shotBlock };

// Set the game to the named shot and freeze it there. Returns true when a
// shot was applied (the caller then renders one frame and stops the loop).
export function applyShot(g, name) {
  const setup = SHOTS[name];
  if (!setup) return false;
  setup(g);
  // A few fixed steps so particles and poses settle identically every run.
  for (let i = 0; i < 6; i += 1) {
    g.time += 1;
    stepStage(g.stage);
  }
  return true;
}

export function shotNames() {
  return Object.keys(SHOTS);
}

// A fresh pair of fighters for the game or a shot.
export function makeFighters() {
  return {
    p1: createFighter(FIGHTER_DEFS.kara, 440, 1),
    p2: createFighter(FIGHTER_DEFS.sela, 840, -1),
  };
}
