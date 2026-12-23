# Sunset Cayenne Grand Prix

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/dankurniaone/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/dankurniaone/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A kart racer for the make.fun bounty [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600). Pick a driver, then race a three-circuit cup against seven rivals under balloons, bunting and a low sun. You start last in every race. Points from all three races decide who lifts the trophy.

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
- Mouse: menu buttons, driver and track choices

## What is in the race

- A Grand Prix cup over three circuits: Sunset Cayenne at sunset, Palm Dusk with tighter bends, and Lagoon Night in the rain under neon signs. Each has its own layout. A single race is still there if you want a quick run.
- Four drivers to pick from. Solana is balanced, Brio charges drift fast, Vex is quick in a straight line, and Pippa draws better items. The stats change how the kart drives.
- Seven rival karts with names, helmet crests, scarves and mild rubber banding. They boost with flames you can see, raise bubble shields, drop ink, fire comets and spin when hit.
- Gold item crates. Back markers draw stronger items, so a bad start can still turn around.
- Six items: chili boost, bubble shield, magnet yank, ink slick, comet crown and the Comet Chaser, which homes in on the kart ahead and spins it once. Rivals fire comets too, with a warning first.
- A rocket start if you get on the throttle as the last light falls.
- Three drift boost tiers, blue, orange and violet. Hold the drift longer for a bigger shove, and watch the bar tell you what letting go pays.
- A slingshot draft for comebacks. Tuck in close behind a rival and wind rings stream between the karts while a meter charges. Closer and better lined up charges faster, and leaving the tow lets the charge drain. A full meter launches you past with cyan flames and speed lines. Rivals draft each other and draft you back, and you get a warning when one launches behind you.
- Position callouts when you pass someone or lose a place, sand slowdown, kart contact and scenery clips. Drift smoke and flame jets change colour with the boost tier you are charging, so the kart tells you how the drift is going.
- A festival trackside: balloons and birds over the sunset circuits, a lighthouse on the ridge, tire stacks on corner exits, cones, bunting over the grid and grandstands full of crowd dots. Lagoon Night adds rain, neon signs and a lighthouse beam.
- A shortcut apron outside each long sweeper, marked by a golden SHORTCUT arch and a roadside sign. Gold edges, chevron boost pads and a crate row run down the apron, and the minimap paints that stretch gold. It runs wide, so a clean drift on the road can still beat it.
- Live positions tower, lap counter, race clock, best lap, minimap, speedometer, cup points and a podium with the full results table.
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
