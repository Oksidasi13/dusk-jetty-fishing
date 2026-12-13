# Dusk Jetty — a small fishing game

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Oksidasi13/dusk-jetty-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Oksidasi13/dusk-jetty-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for the make.fun bounty **Make the best fishing game**:
https://make.fun/c/best-fishing-game-20261213-1200

You fish from a wooden jetty as the evening deepens — golden hour, dusk,
then lantern night. One verb carries the whole game: **hold**.

## How to play

- **Hold SPACE or the mouse** to charge your cast. Power fills and the
  angle rocks; a dotted arc shows where the bobber will land. **Release**
  to throw. Landing in a spot's sweet water draws better fish.
- **Wait.** A fish glides in under the bobber and nibbles — small dips,
  small rings. Nibbles are lies: press then and you spook it.
- **Press on the real dip** — the bobber plunges, rings spread, a `!`
  pops. That is your hook-set window.
- **Play the fish, don't mash.** It cycles between running (let the line
  go or it snaps), thrashing (hold steady) and tiring (reel hard).
  The line changes colour as tension climbs; ignore a tiring fish and
  it shakes free.
- **1 / 2 / 3** (or click the signs) move between The Jetty, Reed Cove
  and the Deep Channel. Each spot holds different species.
- **Tab** opens the tackle shop and day log: sell your creel, buy a
  farther-casting rod, a stronger line, or bait that pulls rarer fish.
  The log totals what the day was worth.
- **M** mutes the synthesized sound.

Ten species, from Silver Minnow to the legendary Moonfish that only
shows after dark. Time advances as you land fish, so the night species
are earned.

| Input | Action |
| --- | --- |
| Hold SPACE / mouse | charge cast · set hook on the dip · reel |
| Release | throw the cast · let a running fish take line |
| 1 / 2 / 3 or click sign | move between spots |
| Tab | tackle shop & day log (S sells, 4/5/6 buy gear) |
| M | mute |

## Layout

- `game/` — the static game (no build step, no network). Open
  `game/index.html` via any static server in desktop Chrome.
  - `game/src/main.js` — game loop and state machine
  - `game/src/species.js` — the fish table: shape, weight, worth
  - `game/src/spots.js` — spots and dusk phases
  - `game/src/sky-water.js` — sky, water, jetty, signs, reeds
  - `game/src/fish-art.js` — parametric fish drawing per species
  - `game/src/fisher.js` — the fisher, rod and lantern
  - `game/src/cast.js` — charge, launch, landing prediction
  - `game/src/reel-fight.js` — the tension fight
  - `game/src/hud.js` — top bar, meters, banners, catch card
  - `game/src/shop-log.js` — tackle shop and day log
  - `game/src/audio.js` — synthesized sound effects
  - `game/src/input.js` — keyboard and mouse
  - `game/src/shots.js` — deterministic `?shot=` screenshot states
- `screenshots/` — four renders of the game itself.
- `main.ts` — copies `game/` + `screenshots/` to the output directory
  and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

Run the hand-in locally with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
