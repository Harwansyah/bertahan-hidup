# bertahan-hidup

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Harwansyah/bertahan-hidup/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Harwansyah/bertahan-hidup/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Bertahan Hidup — a complete day-night survival game in the browser. A lone survivor gathers wood, stone and berries in a forest clearing, builds campfires before dark, eats to keep hunger up, and fights off wolves with an axe. Days last 75 seconds: gather by day, survive the night by firelight, and see how many days you last. Health and hunger bars, a small inventory, a day/night cycle with sun and moon, and a score for days survived, resources gathered and wolves defeated.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Controls

- WASD or arrow keys move
- E (hold) gather / chop / mine the nearest tree, rock, bush or mushroom
- F build a campfire (3 wood + 2 stone, at most 3) — wolves keep away from firelight and you heal near it
- Space swing the axe at a wolf
- Q eat a berry (or meat) to restore hunger
- P pause

## Layout

- `main.ts` — entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` (run `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `game/` — the game: `index.html` + `src/main.js`
- `screenshots/` — 4 staged screenshots of the game itself
  (`?shot=dawn|gather|night|build` freezes each scene for capture)
- `serve.ts` — dev-only static server for play-testing

---

<sub>Entered on [make.fun](https://make.fun/?ref=yhk5y0t3&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
