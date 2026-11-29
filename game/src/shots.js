// ASHFALL DUEL — scripted screenshots. A ?shot= name in the URL sets the
// whole game to one exact scene, so the screenshots are deterministic
// renders of the game's own code: the same shot always shows the same
// frame. The game runs a few fixed steps to settle, then freezes.

import { createFighter, resetFighterForRound } from './fighters.js';
import { FIGHTER_DEFS } from './config.js';
import { spawnHitSpark, spawnBlockSpark } from './render.js';
import { stepStage } from './stage.js';

// Put both fighters on the bridge in a mid-exchange: Kara's jab is out,
// Sela's heavy is swinging, a spark hangs where they meet.
function shotCover(g) {
  g.phase = 'fight';
  g.round = 1;
  g.timer = 47;
  resetFighterForRound(g.p1, 520, 1);
  resetFighterForRound(g.p2, 720, -1);
  g.p1.health = 78;
  g.p2.health = 85;
  g.p1.meter = 62;
  g.p2.meter = 45;
  g.p1.state = 'attack';
  g.p1.attack = {
    kind: 'jab', frame: 5, move: { startup: 4, active: 3, recovery: 8 },
    hitDone: false,
  };
  g.p2.state = 'attack';
  g.p2.attack = {
    kind: 'heavy', frame: 11, move: { startup: 10, active: 4, recovery: 16 },
    hitDone: false,
  };
  spawnHitSpark(g.sparks, 640, 420, true, '#ffd23f');
  spawnHitSpark(g.sparks, 620, 440, false, '#ff9a3d');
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
  resetFighterForRound(g.p1, 560, 1);
  resetFighterForRound(g.p2, 760, -1);
  g.p1.health = 64;
  g.p2.health = 0;
  g.p1.meter = 100;
  g.p2.meter = 30;
  g.p1.roundsWon = 1;
  g.p1.state = 'win';
  g.p2.state = 'ko';
  g.p2.koFrame = 30;
  g.banner = { text: 'K.O.', sub: 'KARA TAKES ROUND 2', start: g.time, color: '#ff5a3c' };
  spawnHitSpark(g.sparks, 740, 430, true, '#ffd23f');
}

// Spacing and defense: Kara holds a block while Sela's heavy whiffs past.
function shotBlock(g) {
  g.phase = 'fight';
  g.round = 1;
  g.timer = 55;
  resetFighterForRound(g.p1, 560, 1);
  resetFighterForRound(g.p2, 760, -1);
  g.p1.state = 'block';
  g.p1.blocking = true;
  g.p2.state = 'attack';
  g.p2.attack = {
    kind: 'heavy', frame: 13, move: { startup: 10, active: 4, recovery: 16 },
    hitDone: false,
  };
  spawnBlockSpark(g.sparks, 610, 460);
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
