# Button & Brush — Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/mekmek02/button-brush-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/mekmek02/button-brush-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete top-down curling game in plain static files: Crimson (you) against
the Teal skip over 4 ends, 6 stones a side. Aim with the mouse, set spin with
Q/E, hold and release to set the weight, then sweep to hold the line. Stones
curl late as they slow, take-outs and draws both matter, the hammer throws
last, and the closest stone scores the end.

## Play

Serve `game/` with any static server, or:

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests: `game/index.html` and its ES modules only.

## Controls

- Mouse or ←/→ — aim (the dotted line predicts the curl)
- Q / E — spin (in-turn / out-turn)
- Hold & release Space or mouse — weight (the white tick is draw weight)
- Hold S, Space or mouse while sliding — sweep (less drag, straighter line)
- R — restart · M — mute · Enter/click — next end

## Handing in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored
`vendor/makefun-game.ts`. Locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
