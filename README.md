# Red Mesa Courier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/airdropmenn-max/red-mesa-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/airdropmenn-max/red-mesa-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A canyon air-mail flight game. You fly a scarlet biplane down a red-mesa
canyon, following a turquoise river: thread five glowing rings, drop a
parachute crate onto the ranch target, then grease the landing back home
for a grade. Fuel burns, hulls bend, and slow flight stalls — the courier
never quits, but she does keep score.

Built for the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261220-1200).
Plays offline in a desktop browser from its own files — no network, no
assets, everything drawn in canvas code.

## Fly it

Open `game/index.html` in Chrome, press Enter, and fly:

- **W/S** or **↑/↓** — pitch · **A/D** or **←/→** — bank into turns
- **SHIFT / CTRL** (or mouse wheel) — throttle
- **SPACE** — drop the cargo crate · **C** — chase / cockpit camera
- **Mouse drag** — steer · **P** — pause · **M** — mute · **R** — restart

The HUD keeps altitude, speed and heading big, with a compass tape, the
current mission, fuel, hull and throttle. The cockpit view swaps the chase
camera for a lit brass-and-leather instrument panel.

## The three missions

1. **Ring Run** — five gold rings threaded down the canyon, scored by how
   centred each pass is.
2. **Cargo Drop** — one crate, one parachute, one ranch target; the closer
   to the bullseye, the more points.
3. **Final · Landing** — bring her home to the valley strip. Sink rate,
   centreline and touchdown speed set the grade, S (butter) to D (arrived).

## Layout

- `main.ts` — entrypoint: copies `game/` + `screenshots/` to the output
  directory and writes the judge dossier via `vendor/makefun-game.ts`.
- `game/index.html` — the playable game, fully offline.
- `game/src/mesa-world.js` — terrain, river, rings, runway, ranch.
- `game/src/flight-model.js` — flight physics, missions, scoring, grades.
- `game/src/canyon-renderer.js` — painterly heightfield, river, props.
- `game/src/biplane-art.js` — the biplane and the lit cockpit.
- `game/src/hud-and-missions.js` — HUD, compass, mission cards, overlays.
- `game/src/input-controls.js` — keyboard and mouse.
- `game/src/sound-engine.js` — procedural engine, wind and chimes.
- `game/src/main-loop.js` — bootstrap, frame loop, screenshot staging
  (`?shot=cover|cockpit|cargo|landing`).

## License

MIT — see `LICENSE`.
