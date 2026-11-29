// ASHFALL DUEL — tuning constants. One place for every number the fight
// balances on, so a move's reach, damage and recovery can be read at a glance.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600; // top of the bridge deck
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const GRAVITY = 0.7;
export const WALK_PUSH = 56; // how far apart fighters stand at rest (centres)
export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2; // best of 3

// A move is: how far it reaches, how much it hurts, how long it takes to
// come out (startup), stay out (active) and recover, how long the hit
// freezes both fighters (hitstop), and how far it shoves the victim.
export const MOVES = {
  jab: {
    damage: 6, range: 88, startup: 4, active: 3, recovery: 8,
    hitstop: 3, knockback: 3, meter: 7, label: 'Jab',
  },
  heavy: {
    damage: 11, range: 132, startup: 10, active: 4, recovery: 16,
    hitstop: 5, knockback: 9, meter: 11, label: 'Heavy',
  },
  uppercut: {
    damage: 9, range: 74, startup: 6, active: 5, recovery: 14,
    hitstop: 4, knockback: 5, launch: -11, meter: 9, label: 'Uppercut',
  },
  special: {
    damage: 18, range: 230, startup: 12, active: 6, recovery: 22,
    hitstop: 8, knockback: 14, meter: 0, label: 'Special',
  },
};

// Sela's special reaches further and hits harder than Kara's: it is a
// ground shockwave instead of a fire burst.
export const MOVES_SELA_SPECIAL = {
  damage: 20, range: 265, startup: 16, active: 6, recovery: 24,
  hitstop: 8, knockback: 15, meter: 0, label: 'Special',
};

export const FIGHTER_DEFS = {
  kara: {
    id: 'kara',
    name: 'KARA',
    title: 'Ember Blade',
    speed: 4.3,
    jump: -13.5,
    height: 148,
    width: 64,
    // Kara is the fast one: shorter reach, quicker recovery.
    reachScale: 0.94,
    recoveryScale: 0.85,
    body: '#e8491d',
    bodyDark: '#a82e10',
    trim: '#ffb347',
    skin: '#f2c29b',
    hair: '#ff5a1f',
    pants: '#3a1f2b',
    accent: '#ffd23f',
  },
  sela: {
    id: 'sela',
    name: 'SELA',
    title: 'Stone Breaker',
    speed: 3.4,
    jump: -12.5,
    height: 162,
    width: 78,
    // Sela is the heavy one: longer reach, slower recovery.
    reachScale: 1.12,
    recoveryScale: 1.15,
    body: '#5b7fa6',
    bodyDark: '#33506e',
    trim: '#b8c7d9',
    skin: '#d9c1a3',
    hair: '#8fa3b8',
    pants: '#2c3440',
    accent: '#9fd8ff',
  },
};

// Keys: one keyboard, two players. Uppercut is jab while holding jump.
export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', uppercut: 'KeyT', special: 'KeyH',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', uppercut: 'KeyM', special: 'Slash',
};

export const DASH_WINDOW = 12; // frames between two taps to dash
export const DASH_SPEED = 9.5;
export const DASH_FRAMES = 14;
export const BLOCK_CHIP = 1; // damage that leaks through a block
export const METER_MAX = 100;
export const METER_ON_TAKE_HIT = 4;
export const METER_ON_BLOCK = 2;
