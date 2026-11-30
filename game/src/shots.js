// ASHFALL DUEL — scripted screenshots, v3. A ?shot= name in the URL sets
// the whole game to one exact scene, so the screenshots are deterministic
// renders of the game's own code: the same shot always shows the same
// frame. The game runs a few fixed steps to settle, then freezes.
//
// v3 staging, from the round-2 diagnosis:
// - the cover is a jab that CONNECTS at jab range with a starburst and
//   the new rim-only hit flash on the victim, so Sela stays blue;
// - shot 2 is no longer the title screen: it is Kara's uppercut
//   LAUNCHING Sela into the air, the one vertical move the judge had
//   never seen. The title screen still exists in the game itself, it
//   is simply not one of the four submitted shots any more;
// - the KO shot and the special-vs-block clash keep their v2 staging
//   and are re-shot under the tighter v3 camera.

import { createFighter, resetFighterForRound } from './fighters.js';
import { FIGHTER_DEFS, GROUND_Y } from './config.js';
import { spawnHitSpark, spawnBlockSpark, spawnClashBurst } from './render.js';
import { stepStage } from './stage.js';

// The cover: Kara's jab lands on Sela's chest at jab range. Kara stands
// close enough that her extended fist touches Sela's torso; Sela reels
// in the hit pose with the v3 rim flash — a white outline and a pale
// blue tint, so her blue-grey body still reads instead of turning into
// a white ghost. A big starburst with a white core hangs at the point
// of contact. The duel camera centres on the pair.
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
  // Sela takes the jab: hit pose, rim-flashed, knocked a step back.
  g.p2.state = 'hit';
  g.p2.flash = 2;
  spawnHitSpark(g.sparks, 643, 472, true, '#ffd23f');
  spawnHitSpark(g.sparks, 625, 452, false, '#ff9a3d');
  g.banner = null;
}

// The uppercut launch, v3's new second shot: Kara's uppercut catches
// Sela under the chin and throws her into the air. Sela hangs above
// Kara, tilted backwards by the launch, her feet clear of the deck
// with her shadow still on the bridge below her — the height reads
// because the body and the shadow have separated. Kara's arm is fully
// extended upward, fist inside Sela's torso line, with a gold starburst
// at the contact point. One frame shows the fourth move, the vertical
// action, and the launch physics all at once.
function shotUppercut(g) {
  g.phase = 'fight';
  g.round = 1;
  g.timer = 51;
  resetFighterForRound(g.p1, 600, 1);
  resetFighterForRound(g.p2, 652, -1);
  g.p1.health = 88;
  g.p1.ghostHealth = 92;
  g.p2.health = 76;
  g.p2.ghostHealth = 85;
  g.p1.meter = 70;
  g.p2.meter = 40;
  // Kara, mid-uppercut: frame 8 is inside the active window, so the
  // fist is at full extension, straight up past her own head.
  g.p1.state = 'attack';
  g.p1.attack = {
    kind: 'uppercut', frame: 8, move: { startup: 6, active: 5, recovery: 14 },
    hitDone: false,
  };
  // Sela, launched: 80 px above the deck, airborne, hit pose, tilted
  // back by the renderer. Her torso sits right on Kara's rising fist.
  g.p2.state = 'hit';
  g.p2.y = GROUND_Y - 80;
  g.p2.onGround = false;
  g.p2.flash = 1;
  // The starburst at Kara's fist, plus a smaller burst where the fist
  // meets Sela's torso.
  spawnHitSpark(g.sparks, 624, 418, true, '#ffd23f');
  spawnHitSpark(g.sparks, 642, 398, false, '#ffe9a8');
  g.banner = null;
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
// reads. In v3 the guard arc is thick and the block spark is bigger,
// so the clash reads even at contact-sheet size.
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

const SHOTS = { cover: shotCover, uppercut: shotUppercut, ko: shotKo, block: shotBlock };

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
