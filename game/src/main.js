// Sunset Cayenne Grand Prix: race logic, state machine and the main loop.
// Rendering lives in render.js, the circuit in track.js, sound in audio.js.

import { RACERS, ITEMS, TRACK_CHOICES, DRIVERS, CUP_POINTS } from './config.js';
import { buildTrack, SEGMENT_LENGTH } from './track.js';
import { drawFrame, menuButtons } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const demoMode = params.has('demo');
const timeScale = Math.min(8, Math.max(1, Number(params.get('speed')) || 1));

const MAX_SPEED = 12600;
const OFFROAD_LIMIT = 3400;
const TOTAL_LAPS = 3;
const CENTRIFUGAL = 0.31;

const input = new Input(canvas);
const sound = new SoundBank();

const state = {
  mode: 'menu', // menu | countdown | race | paused | finished
  time: 0,
  trackChoice: 0,
  driverChoice: 0,
  cup: null, // { raceIndex, points: {name: total}, done } while a cup runs
  projectiles: [],
  rocketArmed: false,
  steerLean: 0,
  track: null,
  position: 0, // camera/player z along the circuit
  playerX: 0,
  speed: 0,
  lap: 1,
  raceTime: 0,
  lapStart: 0,
  lapTimes: [],
  bestLap: null,
  place: 8,
  item: null,
  itemRoulette: 0,
  boostTimer: 0,
  shieldTimer: 0,
  crownTimer: 0,
  spinTimer: 0,
  drift: { active: false, dir: 0, charge: 0 },
  countdown: 0,
  countdownStep: -1,
  message: '',
  messageTimer: 0,
  banner: '',
  racers: [],
  particles: [],
  slicks: [],
  skyOffset: 0,
  hillOffset: 0,
  shake: 0,
  frozen: false,
  finishedAt: null,
  results: [],
  demo: demoMode,
  showHelp: false,
  hoverButton: -1,
  seed: Number(params.get('seed')) || 7,
};

let rngState = state.seed * 2654435761 % 4294967296;
function rand() {
  rngState = (rngState * 1664525 + 1013904223) % 4294967296;
  return rngState / 4294967296;
}
function pick(list) { return list[Math.floor(rand() * list.length)]; }

function playerRacer() { return state.racers[0]; }

function driverStats() {
  const d = DRIVERS[state.driverChoice];
  return {
    topSpeed: MAX_SPEED * (0.94 + d.speed * 0.025),
    accel: 3500 + d.accel * 420,
    driftRate: 0.72 + d.drift * 0.16,
    luck: d.luck,
  };
}

// A cup is three races, one per circuit, points added after each finish.
// Single races still work from the menu for a quick run.
function startCup() {
  state.cup = { raceIndex: 0, points: {}, done: false, scoredFor: -1, standings: [] };
  state.trackChoice = 0;
  startCountdown();
}

function nextCupRace() {
  if (!state.cup) { startCountdown(); return; }
  if (state.cup.raceIndex >= TRACK_CHOICES.length - 1) {
    state.cup = null;
    state.mode = 'menu';
    setupRace();
    return;
  }
  state.cup.raceIndex += 1;
  state.trackChoice = state.cup.raceIndex;
  startCountdown();
}

function cupStandings() {
  return [...state.racers].sort((a, b) => b.cupPoints - a.cupPoints);
}

function progressOf(racer) {
  return (racer.lap - 1) * state.track.length + racer.z;
}

function setupRace() {
  state.track = buildTrack(TRACK_CHOICES[state.trackChoice]);
  state.position = 0;
  state.playerX = 0.42;
  state.speed = 0;
  state.lap = 1;
  state.raceTime = 0;
  state.lapStart = 0;
  state.lapTimes = [];
  state.bestLap = null;
  state.item = null;
  state.boostTimer = 0;
  state.shieldTimer = 0;
  state.crownTimer = 0;
  state.spinTimer = 0;
  state.drift = { active: false, dir: 0, charge: 0 };
  state.particles = [];
  state.slicks = [];
  state.projectiles = [];
  state.rocketArmed = false;
  state.finishedAt = null;
  state.results = [];
  state.banner = '';
  state.message = '';

  // Player starts last on the grid, rivals staggered ahead in two columns.
  const driver = DRIVERS[state.driverChoice];
  state.racers = RACERS.map((base, i) => {
    const paint = i === 0 ? driver : base;
    return {
      ...base,
      name: i === 0 ? driver.name : base.name,
      crest: paint.crest || base.crest,
      color: paint.color, dark: paint.dark, helmet: paint.helmet,
      cupPoints: state.cup ? (state.cup.points[i === 0 ? driver.name : base.name] || 0) : 0,
      isPlayer: i === 0,
      z: i === 0 ? 0 : 2700 + (7 - i) * 880,
      x: i === 0 ? 0.42 : (i % 2 === 0 ? -0.45 : 0.45),
      lap: 1,
      speed: 0,
      skill: base.skill,
      wobble: rand() * Math.PI * 2,
      spinTimer: 0,
      boostTimer: 0,
      shieldTimer: 0,
      finishTime: null,
      itemTimer: 4 + rand() * 7,
    };
  });
  updatePlaces();
}

function startCountdown() {
  setupRace();
  state.mode = 'countdown';
  state.countdown = 3.6;
  state.countdownStep = -1;
  sound.unlock();
  statusEl.textContent = 'On the grid. Lights out soon.';
}

function updatePlaces() {
  const order = [...state.racers].sort((a, b) => progressOf(b) - progressOf(a));
  order.forEach((racer, i) => { racer.place = i + 1; });
  const prev = state.place;
  state.place = playerRacer().place;
  // Position battles get called out, so a pass feels like an event and
  // losing a place stings enough to fight back.
  if (state.mode === 'race' && !state.frozen && state.raceTime > 3 && prev && state.place < prev) {
    const passed = order[state.place];
    say(state.place === 1 ? 'P1! You lead the race!' : `P${state.place}! Passed ${passed ? passed.name : 'a rival'}!`, 1.8);
    spawnParticles('spark', 10, 0.9);
  } else if (state.mode === 'race' && !state.frozen && state.raceTime > 3 && prev && state.place > prev && state.spinTimer <= 0) {
    say(`Down to P${state.place}. Fight back!`, 1.6);
  }
  return order;
}

function segmentAt(z) {
  const n = state.track.segments.length;
  const idx = Math.floor(z / SEGMENT_LENGTH) % n;
  return state.track.segments[(idx + n) % n];
}

function overlap(x1, w1, x2, w2, pct = 1) {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
}

function say(text, seconds = 2.2) {
  state.message = text;
  state.messageTimer = seconds;
}

function spawnParticles(kind, count, spread = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind,
      x: 0.5 + (rand() - 0.5) * 0.22 * spread,
      y: 0.86 + (rand() - 0.5) * 0.05,
      vx: (rand() - 0.5) * 0.35 * spread,
      vy: -(0.15 + rand() * 0.45),
      life: 0.5 + rand() * 0.7,
      age: 0,
      size: 6 + rand() * 16,
      hue: Math.floor(rand() * 360),
    });
  }
}

function confetti(count = 130) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind: 'confetti',
      x: rand(), y: -0.05 - rand() * 0.35,
      vx: (rand() - 0.5) * 0.08, vy: 0.22 + rand() * 0.3,
      life: 2.6 + rand() * 1.6, age: 0,
      size: 5 + rand() * 8, hue: Math.floor(rand() * 360),
    });
  }
}

function giveItem() {
  // Comeback weighting: racers at the back draw stronger items, and a
  // lucky driver (Pippa) bends every pool toward the strong end.
  let pool = state.place >= 6
    ? ['crown', 'comet', 'chili', 'chili', 'magnet', 'bubble']
    : state.place >= 3
      ? ['comet', 'chili', 'magnet', 'bubble', 'ink', 'chili']
      : ['bubble', 'ink', 'chili', 'magnet'];
  if (driverStats().luck >= 5) pool = pool.concat(['comet', 'chili']);
  else if (driverStats().luck <= 2) pool = pool.concat(['ink', 'bubble']);
  state.itemRoulette = 0.7;
  state.pendingItem = pick(pool);
  sound.pickup();
}

function useItem() {
  if (!state.item || state.mode !== 'race') return;
  const item = state.item;
  state.item = null;
  if (item === 'chili') {
    state.boostTimer = Math.max(state.boostTimer, 1.7);
    say('Chili boost!');
    sound.boost();
    spawnParticles('flame', 26);
  } else if (item === 'bubble') {
    state.shieldTimer = 7;
    say('Bubble shield up');
    sound.shield();
  } else if (item === 'crown') {
    state.crownTimer = 4.5;
    state.boostTimer = Math.max(state.boostTimer, 4.5);
    say('Comet crown! Nothing can stop you');
    sound.crown();
    spawnParticles('spark', 40, 1.6);
  } else if (item === 'magnet') {
    // Yank the kart ahead back toward you and surge forward.
    const ahead = state.racers
      .filter(r => !r.isPlayer && progressOf(r) > progressOf(playerRacer()))
      .sort((a, b) => progressOf(a) - progressOf(b))[0];
    if (ahead) {
      ahead.speed *= 0.45;
      ahead.spinTimer = Math.max(ahead.spinTimer, 0.9);
      say(`Magnet yanked ${ahead.name} back!`);
    } else {
      say('Magnet surge!');
    }
    state.boostTimer = Math.max(state.boostTimer, 1.1);
    sound.magnet();
    spawnParticles('spark', 30, 1.3);
  } else if (item === 'comet') {
    fireComet(playerRacer());
  } else if (item === 'ink') {
    state.slicks.push({ z: state.position - 500, x: state.playerX, lap: state.lap, age: 0 });
    say('Ink slick dropped');
    sound.drop();
  }
}

// The Comet Chaser is a real projectile: it leaves the kart, homes along
// the road toward the next kart ahead, and spins that kart exactly once.
// A bubble shield pops instead. Rivals fire it too, with a warning first.
function fireComet(owner) {
  const ownerProgress = progressOf(owner);
  const target = state.racers
    .filter(r => r !== owner && progressOf(r) > ownerProgress + 400)
    .sort((a, b) => progressOf(a) - progressOf(b))[0];
  if (!target) {
    if (owner.isPlayer) { state.boostTimer = Math.max(state.boostTimer, 1.2); say('Comet fizzled into a boost!'); }
    return;
  }
  state.projectiles.push({
    owner, target,
    progress: ownerProgress + 700,
    x: owner.x,
    speed: MAX_SPEED * 1.55,
    age: 0,
  });
  if (owner.isPlayer) say(`Comet away, hunting ${target.name}!`);
  if (target.isPlayer) { say(`Comet incoming from ${owner.name}!`); sound.warning(); }
  sound.cometLaunch();
}

function updateProjectiles(dt) {
  for (const shot of state.projectiles) {
    shot.age += dt;
    const targetProgress = progressOf(shot.target);
    shot.progress += shot.speed * dt;
    shot.x += (shot.target.x - shot.x) * Math.min(1, dt * 3.2);
    if (Math.random() < 0.8) spawnParticles('spark', 1, 0.4);
    if (shot.progress >= targetProgress - 300) {
      shot.age = 99;
      sound.cometHit();
      spawnParticles('spark', 30, 1.5);
      if (shot.target.isPlayer) {
        spinPlayer(`${shot.owner.name}'s comet spun you once!`);
      } else if (shot.target.spinTimer <= 0) {
        shot.target.spinTimer = 1.25;
        shot.target.speed *= 0.32;
        say(`Comet hit ${shot.target.name}!`);
      }
    }
  }
  state.projectiles = state.projectiles.filter(s => s.age < 6);
}

function spinPlayer(cause) {
  if (state.crownTimer > 0) return;
  if (state.shieldTimer > 0) {
    state.shieldTimer = 0;
    say('Shield popped, you kept rolling');
    sound.shieldPop();
    spawnParticles('bubble', 22, 1.4);
    return;
  }
  state.spinTimer = 1.15;
  state.speed *= 0.32;
  state.drift.active = false;
  state.drift.charge = 0;
  say(cause);
  sound.spin();
  spawnParticles('smoke', 24, 1.5);
}

function autopilot() {
  // Demo driver: steers for the racing line, drifts hard corners, uses items.
  const seg = segmentAt(state.position + 2600);
  const target = Math.max(-0.72, Math.min(0.72, -seg.curve * 0.16));
  const steer = state.playerX < target - 0.06 ? 1 : state.playerX > target + 0.06 ? -1 : 0;
  return {
    steer,
    accel: true,
    brake: Math.abs(seg.curve) > 5.2 && state.speed > MAX_SPEED * 0.82,
    drift: Math.abs(seg.curve) > 3.4 && state.speed > MAX_SPEED * 0.55,
    item: Boolean(state.item) && state.raceTime > 2,
  };
}

function readControls() {
  if (state.demo || shotMode) return autopilot();
  return {
    steer: (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0),
    accel: input.down('up'),
    brake: input.down('down'),
    drift: input.down('drift'),
    item: input.pressed('item'),
  };
}

function updatePlayer(dt) {
  const controls = readControls();
  const seg = segmentAt(state.position);
  const stats = driverStats();
  const speedPct = state.speed / MAX_SPEED;
  const boosting = state.boostTimer > 0 || state.crownTimer > 0;
  const topSpeed = boosting ? stats.topSpeed * 1.3 : stats.topSpeed;
  state.steerLean += ((controls.steer * 0.14) - state.steerLean) * Math.min(1, dt * 7);

  if (state.spinTimer > 0) {
    state.spinTimer -= dt;
    state.speed = Math.max(900, state.speed - 5200 * dt);
  } else {
    if (controls.accel) state.speed += (boosting ? stats.accel + 1900 : stats.accel) * dt;
    else state.speed -= 2600 * dt;
    if (controls.brake) state.speed -= 7600 * dt;
  }
  state.speed = Math.max(0, Math.min(topSpeed, state.speed));

  // Drift: hold drift while steering at speed to charge, release for a boost.
  const wantDrift = controls.drift && controls.steer !== 0 && state.speed > MAX_SPEED * 0.42 && state.spinTimer <= 0;
  if (wantDrift && !state.drift.active) {
    state.drift.active = true;
    state.drift.dir = controls.steer;
    state.drift.charge = 0;
  }
  if (state.drift.active) {
    if (!controls.drift || state.speed < MAX_SPEED * 0.3) {
      // Three tiers pay out differently. Blue is a nudge, orange is a
      // proper shove, violet is the one that wins a straight.
      const c = state.drift.charge;
      const tier = c >= 1.9 ? 3 : c >= 1.15 ? 2 : c >= 0.55 ? 1 : 0;
      if (tier > 0) {
        state.driftTier = tier;
        state.boostTimer = Math.max(state.boostTimer, [0, 0.8, 1.5, 2.4][tier]);
        say(['', 'Blue drift boost!', 'Orange drift boost!', 'VIOLET BOOST!'][tier]);
        sound.boost();
        spawnParticles('flame', 14 + tier * 10, 0.8 + tier * 0.25);
        spawnParticles('spark', tier * 8, 1);
      }
      state.drift.active = false;
      state.drift.charge = 0;
    } else {
      const before = state.drift.charge;
      state.drift.charge = Math.min(2.3, state.drift.charge + dt * stats.driftRate);
      for (const mark of [0.55, 1.15, 1.9]) {
        if (before < mark && state.drift.charge >= mark) spawnParticles('spark', 12, 1.1);
      }
      if (Math.random() < 0.8) spawnParticles('smoke', 2, 0.85);
      if (state.drift.charge > 0.55 && Math.random() < 0.65) spawnParticles('spark', 2, 0.75);
    }
  }

  const steerPower = state.drift.active ? 3.1 : 2.15;
  state.playerX += controls.steer * steerPower * dt * (0.35 + speedPct * 0.85);
  state.playerX -= seg.curve * CENTRIFUGAL * speedPct * dt * (state.drift.active ? 0.45 : 1);
  state.playerX = Math.max(-2.35, Math.min(2.35, state.playerX));

  // Slipstream: sit close behind a rival and the tow pulls you faster.
  // It rewards patient driving and sets up a slingshot pass on straights.
  state.slipstream = 0;
  for (const rival of state.racers) {
    if (rival.isPlayer) continue;
    const dz = progressOf(rival) - progressOf(playerRacer());
    if (dz > 900 && dz < 5200 && Math.abs(state.playerX - rival.x) < 0.34 && state.speed > MAX_SPEED * 0.5) {
      state.slipstream = Math.min(1, (5200 - dz) / 4300);
      state.speed = Math.min(topSpeed * 1.06, state.speed + 1500 * state.slipstream * dt);
      if (state.slipstream > 0.72 && Math.random() < 0.35) spawnParticles('spark', 1, 0.5);
      break;
    }
  }

  const onShortcut = seg.shortcut && state.playerX > 0.85 && state.playerX < 1.85;
  const offRoad = Math.abs(state.playerX) > 1 && !onShortcut;
  if (offRoad && state.speed > OFFROAD_LIMIT && state.crownTimer <= 0) {
    state.speed -= 6800 * dt;
    state.shake = Math.min(1, state.shake + dt * 5);
    if (Math.random() < 0.6) spawnParticles('dust', 2, 1.1);
  } else {
    state.shake = Math.max(0, state.shake - dt * 4);
  }
  if (onShortcut && seg.boostPad && !seg.padUsed) {
    seg.padUsed = true;
    state.boostTimer = Math.max(state.boostTimer, 1.2);
    say('Cayenne Cut boost pad!');
    sound.boost();
  }

  if (controls.item) useItem();

  // Item boxes: floating crates in rows of three.
  for (const box of seg.boxes) {
    if (box.taken) continue;
    if (overlap(state.playerX, 0.55, box.offset, 0.5, 1.15) && !state.item && state.itemRoulette <= 0) {
      box.taken = true;
      box.respawn = 6;
      giveItem();
    }
  }
  // Roadside objects bite if you clip them off the tarmac.
  if (offRoad && state.crownTimer <= 0) {
    for (const sprite of seg.sprites) {
      if (sprite.solid && overlap(state.playerX, 0.5, sprite.offset, sprite.width, 0.9)) {
        state.speed = Math.min(state.speed, 1600);
        state.playerX += state.playerX < sprite.offset ? -0.28 : 0.28;
        say('Clipped the scenery!');
        sound.thud();
        state.shake = 1;
        break;
      }
    }
  }
  // Kart to kart contact.
  for (const rival of state.racers) {
    if (rival.isPlayer) continue;
    const dz = progressOf(rival) - progressOf(playerRacer());
    if (Math.abs(dz) < 620 && overlap(state.playerX, 0.52, rival.x, 0.52, 0.95)) {
      if (state.crownTimer > 0) {
        rival.spinTimer = Math.max(rival.spinTimer, 1.3);
        rival.speed *= 0.35;
        say(`${rival.name} spun out!`);
        sound.spin();
      } else if (state.speed > rival.speed + 900) {
        state.speed = rival.speed + 500;
        state.playerX += state.playerX < rival.x ? -0.16 : 0.16;
        sound.thud();
        state.shake = Math.max(state.shake, 0.55);
      }
    }
  }
  // Rival ink slicks.
  for (const slick of state.slicks) {
    if (slick.mine) continue;
    const dz = (slick.lap - state.lap) * state.track.length + slick.z - state.position;
    if (Math.abs(dz) < 420 && overlap(state.playerX, 0.5, slick.x, 0.55, 1)) {
      slick.age = 99;
      spinPlayer('Ink slick! You spun once.');
    }
  }

  state.position += state.speed * dt;
  playerRacer().z = state.position;
  playerRacer().x = state.playerX;
  playerRacer().speed = state.speed;

  if (state.position >= state.track.length) {
    state.position -= state.track.length;
    const lapTime = state.raceTime - state.lapStart;
    state.lapTimes.push(lapTime);
    if (!state.bestLap || lapTime < state.bestLap) state.bestLap = lapTime;
    state.lapStart = state.raceTime;
    if (state.lap >= TOTAL_LAPS) {
      finishRace();
    } else {
      state.lap += 1;
      playerRacer().lap = state.lap;
      state.banner = state.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${state.lap}`;
      state.bannerTimer = 2.4;
      sound.lap();
      for (const s of state.track.segments) s.padUsed = false;
    }
  }
  state.skyOffset += seg.curve * speedPct * dt * 0.0016;
  state.hillOffset += seg.curve * speedPct * dt * 0.004;
}

function updateRivals(dt) {
  const playerProgress = progressOf(playerRacer());
  for (const rival of state.racers) {
    if (rival.isPlayer || rival.finishTime !== null) continue;
    const seg = segmentAt(rival.z + 1800);
    let target = MAX_SPEED * rival.skill;
    target *= 1 - Math.min(0.34, Math.abs(seg.curve) * 0.045);
    // Mild rubber banding keeps the pack honest without teleporting anyone.
    const gap = progressOf(rival) - playerProgress;
    if (gap > 26000) target *= 0.93;
    if (gap < -26000) target *= 1.05;
    if (rival.spinTimer > 0) {
      rival.spinTimer -= dt;
      target = 1400;
    }
    rival.speed += Math.sign(target - rival.speed) * Math.min(Math.abs(target - rival.speed), 3400 * dt);
    rival.z += rival.speed * dt;
    rival.wobble += dt * 0.7;
    const line = Math.max(-0.68, Math.min(0.68, -seg.curve * 0.13 + Math.sin(rival.wobble) * 0.22));
    rival.x += (line - rival.x) * Math.min(1, dt * 1.6);

    rival.boostTimer = Math.max(0, (rival.boostTimer || 0) - dt);
    rival.shieldTimer = Math.max(0, (rival.shieldTimer || 0) - dt);
    if (rival.boostTimer > 0) target = Math.max(target, MAX_SPEED * 1.12);
    rival.itemTimer -= dt;
    if (rival.itemTimer <= 0) {
      rival.itemTimer = 6 + rand() * 8;
      const roll = rand();
      if (roll < 0.34) {
        rival.boostTimer = 1.6;
        rival.speed = Math.min(MAX_SPEED * 1.18, rival.speed + 2600);
      } else if (roll < 0.42) {
        rival.shieldTimer = 6;
      }
      else if (roll < 0.5 && gap > 0 && gap < 15000) {
        state.slicks.push({ z: rival.z - 600, x: rival.x, lap: rival.lap, age: 0, mine: false });
      } else if (roll < 0.62 && gap < -2500 && gap > -34000 && rival.place >= 4) {
        // A back-marker rival sends a comet up the road. You get a warning
        // and a bubble shield still saves you, so it reads before it hits.
        fireComet(rival);
      }
    }
    if (rival.z >= state.track.length) {
      rival.z -= state.track.length;
      if (rival.lap >= TOTAL_LAPS) {
        rival.finishTime = state.raceTime + (TOTAL_LAPS * state.track.length - progressOf(rival)) / Math.max(3000, rival.speed);
      } else {
        rival.lap += 1;
      }
    }
  }
}

function finishRace() {
  state.mode = 'finished';
  state.finishedAt = state.raceTime;
  playerRacer().finishTime = state.raceTime;
  for (const rival of state.racers) {
    if (rival.isPlayer) continue;
    const remaining = TOTAL_LAPS * state.track.length - progressOf(rival);
    rival.finishTime = state.raceTime + Math.max(0.4, remaining / Math.max(3200, rival.speed));
  }
  state.results = [...state.racers].sort((a, b) => a.finishTime - b.finishTime);
  state.place = state.results.findIndex(r => r.isPlayer) + 1;
  if (state.cup && state.cup.scoredFor !== state.cup.raceIndex) {
    state.cup.scoredFor = state.cup.raceIndex;
    state.results.forEach((racer, i) => {
      racer.cupPoints += CUP_POINTS[i] || 0;
      state.cup.points[racer.name] = racer.cupPoints;
    });
    state.cup.done = state.cup.raceIndex >= TRACK_CHOICES.length - 1;
    state.cup.standings = cupStandings().map(r => r.name);
  }
  state.banner = state.place === 1 ? 'YOU WIN!' : `FINISHED ${ordinal(state.place)}`;
  confetti(state.place === 1 ? 170 : 70);
  sound.fanfare(state.place === 1);
  statusEl.textContent = `Finished ${ordinal(state.place)} in ${formatTime(state.raceTime)}.`;
  if (demoMode) {
    document.title = `DEMO-DONE place=${state.place} time=${state.raceTime.toFixed(1)} laps=${state.lapTimes.map(t => t.toFixed(1)).join(',')} driver=${DRIVERS[state.driverChoice].name} track=${state.track.choice.id} projectiles=${state.projectiles.length}`;
    statusEl.textContent = document.title;
  }
}

function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}

function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function update(dt) {
  state.time += dt;
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'confetti') { p.vy = Math.min(0.42, p.vy + dt * 0.25); p.x += Math.sin((p.age + p.hue) * 6) * dt * 0.05; }
    if (p.kind === 'smoke' || p.kind === 'dust') p.size += dt * 26;
  }
  state.particles = state.particles.filter(p => p.age < p.life);
  state.slicks = state.slicks.filter(s => (s.age += dt) < 14);
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.bannerTimer > 0) { state.bannerTimer -= dt; if (state.bannerTimer <= 0) state.banner = ''; }
  for (const seg of state.track ? state.track.segments : []) {
    for (const box of seg.boxes) {
      if (box.taken && (box.respawn -= dt) <= 0) box.taken = false;
    }
  }

  if (state.mode === 'countdown') {
    state.countdown -= dt;
    const step = Math.ceil(state.countdown - 0.6);
    if (step !== state.countdownStep && step >= 0 && step <= 3) {
      state.countdownStep = step;
      sound.countBeep(step === 0);
    }
    // Rocket start: get on the throttle as the last light falls, not
    // before. Timing it right launches you off the grid.
    const gridControls = readControls();
    if (gridControls.accel && state.countdown <= 1.15 && state.countdown > 0.6) {
      state.rocketArmed = true;
    }
    if (state.countdown <= 0.6) {
      state.mode = 'race';
      state.banner = 'GO!';
      state.bannerTimer = 1.1;
      if (state.rocketArmed) {
        state.boostTimer = Math.max(state.boostTimer, 1.6);
        state.banner = 'ROCKET START!';
        say('Perfect launch. Now hunt the pack.', 2.6);
        sound.rocketStart();
        spawnParticles('flame', 34, 1.3);
      } else {
        say('Race! Grab a crate, drift the bends.', 2.6);
      }
    }
    return;
  }
  if (state.mode !== 'race') return;

  state.raceTime += dt;
  state.boostTimer = Math.max(0, state.boostTimer - dt);
  state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  state.crownTimer = Math.max(0, state.crownTimer - dt);
  if (state.itemRoulette > 0) {
    state.itemRoulette -= dt;
    if (state.itemRoulette <= 0) {
      state.item = state.pendingItem;
      say(`${ITEMS[state.item].name} ready. Press Space.`, 2.4);
    }
  }
  updatePlayer(dt);
  if (state.mode === 'race') { updateRivals(dt); updateProjectiles(dt); }
  updatePlaces();
  sound.engine(state.speed / MAX_SPEED, state.boostTimer > 0);
}

// Staged frames for screenshots: real game state, frozen at a good moment.
function stageShot(kind) {
  if (kind === 'cup' || kind === 'podium' || kind === 'night') {
    state.trackChoice = 2;
    state.cup = { raceIndex: 2, points: {}, done: kind === 'podium', scoredFor: 2, standings: [] };
  }
  setupRace();
  state.frozen = true;
  if (kind === 'menu') {
    state.mode = 'menu';
    state.driverChoice = 1;
    setupRace();
    state.mode = 'menu';
    // Attract backdrop: a live-looking pack mid-sweeper behind the menu,
    // not an empty grid. First screen should already look like racing.
    state.position = state.track.length * 0.335;
    state.playerX = -0.2;
    state.speed = MAX_SPEED * 0.9;
    state.lap = 2; playerRacer().lap = 2;
    placeRivalsAround(3, 2);
    for (const racer of state.racers) {
      if (racer.isPlayer) continue;
      racer.z += 11000;
      if (racer.z >= state.track.length) { racer.z -= state.track.length; racer.lap += 1; }
    }
    syncPlayer();
  } else if (kind === 'hero') {
    // Cover frame: sunset sweeper, violet drift charged, four rivals in
    // frame, item crates ahead, comet in hand. Pure racing, no menu.
    state.mode = 'race';
    state.lap = 2; playerRacer().lap = 2;
    state.position = state.track.length * 0.342;
    state.playerX = -0.32;
    state.speed = MAX_SPEED * 1.04;
    state.raceTime = 24.8; state.lapStart = 9.4; state.bestLap = 15.8;
    state.item = 'comet';
    state.drift = { active: true, dir: 1, charge: 2.05 };
    state.driftTier = 3;
    placeRivalsAround(3, 2);
    // Tighten the pack so the battle fills the frame.
    const base = state.track.length + state.position;
    const spots = [
      { d: 2700, x: 0.4 }, { d: 5400, x: -0.45 }, { d: 8800, x: 0.18 },
      { d: -1700, x: 0.66 }, { d: -4800, x: -0.55 }, { d: -8200, x: 0.3 }, { d: -12400, x: -0.25 },
    ];
    state.racers.forEach((racer, i) => {
      if (racer.isPlayer) return;
      const spot = spots[i - 1];
      const total = base + spot.d;
      racer.lap = Math.floor(total / state.track.length) + 1;
      racer.z = ((total % state.track.length) + state.track.length) % state.track.length;
      racer.x = spot.x;
      racer.speed = MAX_SPEED * racer.skill;
      if (i === 2) racer.boostTimer = 1.2;
      if (i === 4) racer.shieldTimer = 4;
    });
    for (let i = 0; i < 34; i++) spawnParticles(i % 3 ? 'smoke' : 'spark', 1, 1.25);
    for (const p of state.particles) { p.age = p.life * Math.random() * 0.55; p.size += Math.random() * 20; }
    say('Violet drift charged. Let go!', 9);
  } else if (kind === 'night') {
    state.mode = 'race';
    state.lap = 3; playerRacer().lap = 3;
    state.position = state.track.length * 0.47;
    state.playerX = 0.22;
    state.speed = MAX_SPEED * 1.08;
    state.boostTimer = 1.3;
    state.driftTier = 2;
    state.raceTime = 44.1; state.lapStart = 29.6; state.bestLap = 15.1;
    state.item = 'chili';
    state.banner = 'FINAL LAP!';
    state.bannerTimer = 9;
    placeRivalsAround(1, 3);
    const base = 2 * state.track.length + state.position;
    const spots = [
      { d: 3600, x: -0.38 }, { d: -1900, x: -0.66 }, { d: -4600, x: 0.5 },
      { d: -7800, x: -0.4 }, { d: -11200, x: 0.25 }, { d: -15000, x: -0.2 }, { d: -19000, x: 0.45 },
    ];
    state.racers.forEach((racer, i) => {
      if (racer.isPlayer) return;
      const spot = spots[i - 1];
      const total = base + spot.d;
      racer.lap = Math.floor(total / state.track.length) + 1;
      racer.z = ((total % state.track.length) + state.track.length) % state.track.length;
      racer.x = spot.x;
      racer.speed = MAX_SPEED * racer.skill;
      if (i === 1) racer.boostTimer = 1.1;
    });
    state.racers.forEach((r, i) => { r.cupPoints = [27, 30, 24, 18, 21, 12, 8, 14][i]; });
    say('Boosting past Mango in the rain!', 9);
  } else if (kind === 'cup') {
    state.mode = 'race';
    state.lap = 2; playerRacer().lap = 2;
    state.position = state.track.length * 0.34;
    state.playerX = -0.18;
    state.speed = MAX_SPEED * 1.02;
    state.boostTimer = 1.2;
    state.raceTime = 31.4; state.lapStart = 15.2; state.bestLap = 15.8;
    state.item = 'chili';
    placeRivalsAround(2, 2);
    syncPlayer();
    const target = state.racers[2];
    state.projectiles.push({
      owner: playerRacer(), target,
      progress: progressOf(playerRacer()) + 1500,
      x: target.x * 0.6, speed: MAX_SPEED * 1.55, age: 0.4,
    });
    state.racers.forEach((r, i) => { r.cupPoints = [24, 27, 21, 14, 17, 9, 6, 11][i]; });
    say('Comet away, hunting Pepper!', 9);
  } else if (kind === 'podium') {
    state.mode = 'finished';
    state.lap = 3; playerRacer().lap = 3;
    state.position = state.track.length - 2600;
    state.playerX = 0.05;
    state.speed = MAX_SPEED * 0.9;
    state.raceTime = 47.6; state.lapStart = 31.8; state.bestLap = 15.8;
    state.lapTimes = [16.1, 15.8, 15.7];
    placeRivalsAround(0, 3);
    syncPlayer();
    state.results = [...state.racers];
    state.results.forEach((r, i) => { r.finishTime = 47.6 + i * 1.7; r.cupPoints = [39, 36, 31, 24, 20, 15, 11, 8][i]; });
    state.cup.standings = state.results.map(r => r.name);
    confetti(140);
    for (const p of state.particles) { p.y = Math.random() * 0.5; }
  } else if (kind === 'grid') {
    state.mode = 'countdown';
    state.countdown = 2.4;
    state.countdownStep = 2;
    state.place = 8;
  } else if (kind === 'race') {
    state.mode = 'race';
    state.lap = 2; playerRacer().lap = 2;
    state.position = state.track.length * 0.34;
    state.playerX = -0.18;
    state.speed = MAX_SPEED * 0.94;
    state.raceTime = 31.4; state.lapStart = 15.2; state.bestLap = 15.8;
    state.item = 'chili';
    placeRivalsAround(2, 2);
    say('Chili boost ready. Press Space.', 9);
  } else if (kind === 'drift') {
    state.mode = 'race';
    state.lap = 2; playerRacer().lap = 2;
    state.position = state.track.length * 0.58;
    state.playerX = 0.34;
    state.speed = MAX_SPEED * 0.88;
    state.raceTime = 38.9; state.lapStart = 15.2; state.bestLap = 15.8;
    state.item = 'bubble';
    state.shieldTimer = 5;
    state.drift = { active: true, dir: 1, charge: 1.5 };
    placeRivalsAround(1, 2);
    for (let i = 0; i < 26; i++) spawnParticles(i % 3 ? 'smoke' : 'spark', 1, 1.2);
    for (const p of state.particles) { p.age = p.life * Math.random() * 0.6; p.size += Math.random() * 22; }
    say('Drift charged. Let go for boost!', 9);
  } else if (kind === 'finish') {
    state.mode = 'race';
    state.lap = 3; playerRacer().lap = 3;
    state.position = state.track.length - 2600;
    state.playerX = 0.05;
    state.speed = MAX_SPEED * 1.05;
    state.boostTimer = 1.4;
    state.raceTime = 47.6; state.lapStart = 31.8; state.bestLap = 15.8;
    state.banner = 'FINISH - FIRST!';
    state.bannerTimer = 9;
    placeRivalsAround(0, 3);
    confetti(120);
    for (const p of state.particles) { p.y = Math.random() * 0.55; }
    say('Crossing first. One more push!', 9);
  }
  syncPlayer();
  updatePlaces();
  if (kind === 'race' || kind === 'cup') state.place = 3;
  if (kind === 'drift' || kind === 'night') state.place = 2;
  if (kind === 'hero') state.place = 4;
  if (kind === 'finish' || kind === 'podium') state.place = 1;
  if (kind === 'grid') state.place = 8;
  // Keep the tower honest with the staged place.
  if (kind === 'hero' || kind === 'night') {
    const order = [...state.racers].sort((a, b) => progressOf(b) - progressOf(a));
    order.forEach((racer, i) => { racer.place = i + 1; });
    state.place = playerRacer().place;
  }
}

function placeRivalsAround(aheadCount, lap) {
  const base = (lap - 1) * state.track.length + state.position;
  state.racers.forEach((racer, i) => {
    if (racer.isPlayer) return;
    const ahead = i <= aheadCount;
    const offset = ahead ? 5400 - i * 1450 : -3200 - (i - aheadCount) * 2400;
    const total = base + offset;
    racer.lap = Math.floor(total / state.track.length) + 1;
    racer.z = ((total % state.track.length) + state.track.length) % state.track.length;
    racer.x = [-0.5, 0.42, -0.25, 0.55, -0.55, 0.2, -0.4][i - 1] || 0;
    racer.speed = MAX_SPEED * racer.skill;
  });
}

function syncPlayer() {
  playerRacer().z = state.position;
  playerRacer().x = state.playerX;
  playerRacer().speed = state.speed;
  playerRacer().lap = state.lap;
}

function handleMenuClick(x, y) {
  const buttons = menuButtons(canvas.width, canvas.height, state);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      sound.unlock(); sound.click();
      if (b.id === 'cup') startCup();
      if (b.id === 'start') { state.cup = null; startCountdown(); }
      if (b.id === 'track') { state.trackChoice = (state.trackChoice + 1) % TRACK_CHOICES.length; setupRace(); }
      if (b.id === 'driver') { state.driverChoice = (state.driverChoice + 1) % DRIVERS.length; setupRace(); }
      if (b.id === 'help') state.showHelp = !state.showHelp;
      if (b.id === 'next') nextCupRace();
      if (b.id === 'again') { if (state.cup && state.cup.done) startCup(); else startCountdown(); }
      if (b.id === 'menu') { state.cup = null; state.mode = 'menu'; setupRace(); }
      if (b.id === 'resume') state.mode = 'race';
      return;
    }
  }
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  if (state.mode === 'menu' || state.mode === 'finished' || state.mode === 'paused') handleMenuClick(x, y);
});
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  state.hoverButton = menuButtons(canvas.width, canvas.height, state)
    .findIndex(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
});

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

setupRace();
if (shotMode) stageShot(shotMode);
else if (demoMode) startCountdown();

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000) * timeScale;
  last = now;

  if (input.pressed('pause')) {
    if (state.mode === 'race') { state.mode = 'paused'; sound.engineOff(); }
    else if (state.mode === 'paused') state.mode = 'race';
  }
  if (input.pressed('restart') && state.mode !== 'menu') startCountdown();
  if (input.pressed('confirm') && state.mode === 'menu') startCup();
  else if (input.pressed('confirm') && state.mode === 'finished') nextCupRace();
  if (input.pressed('mute')) sound.toggleMute();

  if (!state.frozen && state.mode !== 'paused') {
    accumulator += dt;
    const step = 1 / 60;
    let guard = 0;
    while (accumulator >= step && guard < 40) {
      update(step);
      accumulator -= step;
      guard += 1;
    }
  }
  drawFrame(ctx, canvas.width, canvas.height, state, { ordinal, formatTime, items: ITEMS });
  input.endFrame();
}
requestAnimationFrame(frame);

window.__sunsetCayenne = state;
