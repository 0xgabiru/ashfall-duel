// ASHFALL DUEL — keyboard input. Two players share one keyboard; each
// side has its own key map, edge detection (pressed this frame) and
// double-tap dash detection. No input is read before the first keypress,
// so the game never starts by accident.

import { DASH_WINDOW } from './config.js';

export function createInput() {
  return {
    held: new Set(),
    pressed: new Set(), // codes pressed since the last frame was read
    anyKey: false,
    // per-side double-tap state for dashing
    lastTap: { p1: { dir: 0, frame: -999 }, p2: { dir: 0, frame: -999 } },
    frame: 0,
  };
}

export function attachKeyboard(input) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      input.held.add(e.code);
      input.pressed.add(e.code);
      input.anyKey = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    input.held.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
}

// Call once per frame after the game has read the input.
export function endInputFrame(input) {
  input.pressed.clear();
  input.anyKey = false;
  input.frame += 1;
}

export function keyHeld(input, code) {
  return input.held.has(code);
}

export function keyPressed(input, code) {
  return input.pressed.has(code);
}

// Did this side double-tap a direction this frame? Returns -1, 0 or 1.
export function dashDirection(input, side, leftCode, rightCode) {
  const tap = input.lastTap[side];
  let dir = 0;
  if (keyPressed(input, leftCode)) dir = -1;
  else if (keyPressed(input, rightCode)) dir = 1;
  if (dir === 0) return 0;
  if (tap.dir === dir && input.frame - tap.frame <= DASH_WINDOW) {
    tap.dir = 0;
    tap.frame = -999;
    return dir;
  }
  tap.dir = dir;
  tap.frame = input.frame;
  return 0;
}

// Read one fighter's intent for this frame: move dir, jump, block, attacks.
export function readFighterInput(input, keys, side) {
  const left = keyHeld(input, keys.left);
  const right = keyHeld(input, keys.right);
  return {
    move: (right ? 1 : 0) - (left ? 1 : 0),
    jump: keyPressed(input, keys.jump),
    jumpHeld: keyHeld(input, keys.jump),
    block: keyHeld(input, keys.block),
    jab: keyPressed(input, keys.jab),
    heavy: keyPressed(input, keys.heavy),
    uppercut: keyPressed(input, keys.uppercut),
    special: keyPressed(input, keys.special),
    dash: dashDirection(input, side, keys.left, keys.right),
  };
}
