# ASHFALL DUEL — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/0xgabiru/ashfall-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/0xgabiru/ashfall-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A 2D two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): two ash-sword fighters duel on a stone bridge above a volcano crater. Best of 3 rounds, 60-second timer, health bars and super meters. Kara (red-orange, fire, fast, short reach) against Sela (blue-grey, stone, slow, long reach). Every move has its own reach and recovery: jab, heavy, uppercut, dash, block and a super special.

## How to play

One keyboard, two players:

- **Player 1 — KARA:** A / D move, W jump, S block (hold), F jab, G heavy, T uppercut (or W + F), H special (needs a full super meter). Double-tap A or D to dash.
- **Player 2 — SELA:** Left / Right move, Up jump, Down block (hold), comma jab, period heavy, slash special (needs a full super meter). Double-tap Left or Right to dash.
- **P** pause, **R** rematch after a match ends. Any key starts from the title screen.

Landing hits builds the super meter; taking hits builds it too. Blocking stops most damage but takes a little chip damage. The special is different per fighter: Kara bursts into close-range fire, Sela slams the ground with a long-range rock shockwave.

## Play locally

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Screenshots are deterministic renders of the game itself: `http://localhost:8080/?shot=cover` (and `title`, `ko`, `block`).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's vendored library. The game is vanilla JavaScript and Canvas 2D, no library, no network request.
