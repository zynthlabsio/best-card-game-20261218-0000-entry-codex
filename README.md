# Emberfall Pact

A card duel for the make.fun bounty **best-card-game-20261218-0000** ("Make the
best card game"). Beat three rivals in a row — the Ashen Squire, the Cinder
Knight and the Ashen Queen — to win the Pact and take the Ember Crown.

## How to play

- Each turn you get **3 energy**. Play cards with keys **1–5** or a click.
- **Damage** beats the rival's life, **block** soaks hits, **burn** sears over
  time (and pierces block). Draw, heal and energy cards bend the odds.
- **Space** (or the End Turn button) ends your turn; the rival then plays.
- 12 original cards across four houses — Ember, Frost, Thorn, Gale — in a
  24-card deck. Gold for each rival beaten, plus a life bonus, makes the score.
- **P** pauses, **M** mutes, **R** restarts after a win or a loss.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

`main.ts` (Node 22) hands the game in: it copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/src/` — the game, plain static files, no network.
  `config.js` (cards, rivals), `random.js` (seeded RNG), `audio.js` (synth
  sounds), `input.js`, `entities.js` (duel rules + rival AI), `render.js`
  (canvas table and cards), `shots.js` (deterministic screenshot scenes),
  `main.js` (boot + loop).
- `screenshots/` — four real renders of the game's own code: title, a live
  table, the win screen and the loss screen.
- `main.ts`, `serve.ts`, `shots.json` — the hand-in tooling.
