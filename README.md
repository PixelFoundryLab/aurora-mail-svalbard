# Aurora Mail — Svalbard Dawn Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/PixelFoundryLab/aurora-mail-svalbard/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/PixelFoundryLab/aurora-mail-svalbard/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

A complete, original flight game built for the [make.fun "Make the best flight game" bounty](https://make.fun/bounty/best-flight-game-20261219-1200). Polar night at 78°N: you fly the mail run down a Svalbard fjord — Longyearbyen → Barentsburg → Pyramiden → Ny-Ålesund → Kapp Linné lighthouse — threading aurora gates, dropping a mail pod over each outpost, and landing on the ice strip before dawn.

## The run

- **Chase view over a real fjord** — snow ridges, dark water, ice floes, lit village windows, a rotating lighthouse beam and three rippling aurora ribbons, all drawn in code (three.js vendored, no image or audio files, no network).
- **Throttle and turn discipline** — banking turns you, pitching trades speed for height, slow + nose-up stalls with a warning horn; crosswind and gusts shove you sideways on the later legs, and a snow squall closes in over the ice cap.
- **Four mail legs, four decisions** — gate rings hug the channel bank to bank (dead-centre bonus), one fuel can floats off the racing line each leg, and every drop is a parachute pod judged against a bullseye.
- **Fuel, hull, dawn clock** — burn fuel by throttle, bend the hull on ridges, and pick one refit between legs: long-range tank, ice-clad hull, or aurora engine.
- **Instruments lit** — altitude, airspeed and heading in big type, compass tape, fuel/hull/throttle bars, mail pods, wind readout and the five-stop route strip, always on screen.
- **The landing** — final approach to a lamp-edged ice strip: aligned, under 88 kt, sinking gently, or the skis bend. Grade S–C at dawn.

## Controls

- ←→ or A/D bank, ↑↓ or W/S pitch, drag the mouse to steer.
- SHIFT / CTRL throttle, SPACE drop the mail pod, 1–3 pick a refit, R fly again.

## Run it

Static files, no build step: serve `game/` with any static server, or

```
node serve.ts        # http://localhost:8080
```

Hand-in (writes `/output`, or `MAKEFUN_OUTPUT_DIR`):

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/styles.css` — HUD, compass, route strip, screens.
- `game/src/config.js` — the five outposts, leg specs, tuning, upgrades.
- `game/src/terrain.js` — fjord heightfield, villages, lighthouse, ice runway.
- `game/src/sky.js` — aurora ribbons, stars, moon, squall snowfall.
- `game/src/plane.js` — the ski-equipped mail plane, built from primitives.
- `game/src/objectives.js` — gate rings, drop bullseyes, fuel cans, falling pods.
- `game/src/flightPhysics.js` — energy flight model, stall, wind, bearings.
- `game/src/missions.js` — leg planning, run state, upgrades, grading.
- `game/src/hud.js`, `game/src/screens.js` — instruments and title/refit/end cards.
- `game/src/input.js`, `game/src/audio.js` — steering and synthesized sound.
- `game/src/main.js` — scene, chase camera, mission loop, screenshot presets.
- `main.ts`, `vendor/makefun-game.ts` — the make.fun hand-in.
