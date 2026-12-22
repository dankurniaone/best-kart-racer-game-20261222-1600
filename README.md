# Sunset Cayenne Grand Prix

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/dankurniaone/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/dankurniaone/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

A kart racer for the make.fun bounty [Make the best kart racer game](https://make.fun/c/best-kart-racer-game-20261222-1600). Eight karts race three laps at sunset. You start last. Cross the line first.

## Play

Open `game/index.html` in a desktop browser, or run a local server:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step and no network. Every file the game loads sits under `game/`.

## Controls

- Arrow keys or WASD: drive, steer, brake
- Shift: hold while steering to drift, let go for a boost
- Space: use your item
- P: pause, R: restart, M: mute
- Mouse: menu buttons, track and kart paint choices

## What is in the race

- Two circuits, Sunset Cayenne and Palm Dusk, with curves, hills, palms, grandstands and billboards.
- Seven rival karts with names, colours and mild rubber banding. They boost, drop ink and spin when hit.
- Gold item crates. Back markers draw stronger items, so a bad start can still turn around.
- Five items: chili boost, bubble shield, magnet yank, ink slick and the comet crown.
- Drift charging, slipstream towing, sand slowdown, kart contact and scenery clips.
- The Cayenne Cut, a paved apron outside the long sweeper with boost pads. It runs wide, so a clean drift can beat it.
- Live place, lap counter, race clock, best lap, minimap, speedometer and a results table with every finish time.
- Sound made with WebAudio. No audio files.

Add `?demo=1` to the address and the kart drives itself. That is how the race was playtested.

## Layout

- `game/src/main.js` race logic and state
- `game/src/render.js` road, karts, scenery and HUD drawing
- `game/src/track.js` circuit building, crates and the shortcut
- `game/src/config.js` racers, items, paints and circuits
- `game/src/audio.js` synthesized sound
- `game/src/input.js` keyboard input
- `main.ts` hands the game in and writes the dossier
- `screenshots/` four frames from the game itself
