// All drawing: sunset sky, pseudo-3D road, karts, scenery, HUD and menus.

import { SEGMENT_LENGTH } from './track.js';
import { TRACK_CHOICES, DRIVERS } from './config.js';

const ROAD_WIDTH = 2100;
const CAMERA_HEIGHT = 1150;
const CAMERA_DEPTH = 0.84;
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
const DRAW_DISTANCE = 165;
const FOG_DENSITY = 4.2;

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * width / 2);
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * height / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * width / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = 'rgba(24,10,38,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function menuButtons(width, height, state) {
  const cx = width / 2;
  if (state.mode === 'menu') {
    return [
      { id: 'cup', label: '🏆  START GRAND PRIX CUP', x: cx - 250, y: 470, w: 500, h: 60, primary: true },
      { id: 'driver', label: `Driver: ${DRIVERS[state.driverChoice].name}, ${DRIVERS[state.driverChoice].title}`, x: cx - 250, y: 542, w: 500, h: 44 },
      { id: 'start', label: `Single: ${TRACK_CHOICES[state.trackChoice].short || TRACK_CHOICES[state.trackChoice].name}`, x: cx - 250, y: 594, w: 310, h: 44 },
      { id: 'track', label: 'Next track ›', x: cx + 72, y: 594, w: 178, h: 44 },
      { id: 'help', label: state.showHelp ? 'Hide help' : 'How to play', x: cx - 110, y: 646, w: 220, h: 40 },
    ];
  }
  if (state.mode === 'finished') {
    if (state.cup && !state.cup.done) {
      return [
        { id: 'next', label: `▶  CUP RACE ${state.cup.raceIndex + 2} OF 3: ${TRACK_CHOICES[state.cup.raceIndex + 1].name}`, x: cx - 290, y: 588, w: 580, h: 54, primary: true },
        { id: 'menu', label: 'Quit cup to menu', x: cx - 160, y: 650, w: 320, h: 42 },
      ];
    }
    return [
      { id: 'again', label: state.cup ? '🏆  NEW CUP' : '↻  RACE AGAIN', x: cx - 190, y: 588, w: 380, h: 54, primary: true },
      { id: 'menu', label: 'Back to menu', x: cx - 190, y: 650, w: 380, h: 42 },
    ];
  }
  if (state.mode === 'paused') {
    return [
      { id: 'resume', label: '▶  RESUME', x: cx - 180, y: 330, w: 360, h: 58, primary: true },
      { id: 'again', label: 'Restart race', x: cx - 180, y: 400, w: 360, h: 50 },
      { id: 'menu', label: 'Quit to menu', x: cx - 180, y: 460, w: 360, h: 50 },
    ];
  }
  return [];
}

function drawSky(ctx, width, height, state) {
  const choice = state.track.choice;
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  grad.addColorStop(0, choice.skyTop);
  grad.addColorStop(0.55, choice.skyMid);
  grad.addColorStop(1, choice.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (choice.night) {
    // Stars and a harbour moon instead of the sunset.
    ctx.fillStyle = 'rgba(234,252,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 173 - state.skyOffset * width) % width + width) % width;
      const sy = (i * 67) % Math.floor(height * 0.42);
      ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
    }
    const moonX = width * 0.78 - (state.skyOffset * width) % width;
    const moonY = height * 0.18;
    const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 150);
    glow.addColorStop(0, 'rgba(190,240,255,0.75)');
    glow.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - 160, moonY - 160, 320, 320);
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.arc(moonX, moonY, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,210,235,0.6)';
    ctx.beginPath(); ctx.arc(moonX - 14, moonY - 8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(moonX + 12, moonY + 14, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Low sun with a soft halo, sunset circuits only.
  if (!choice.night) {
  const sunX = width * 0.72 - (state.skyOffset * width) % width;
  const sunY = height * 0.4;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,214,120,0.95)');
  halo.addColorStop(0.35, 'rgba(255,150,80,0.45)');
  halo.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd977';
  ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,170,90,0.55)';
  for (let i = 0; i < 4; i++) ctx.fillRect(sunX - 52, sunY + 8 + i * 13, 104, 4);
  }

  // Clouds drift with the curves.
  ctx.fillStyle = choice.night ? 'rgba(90,130,180,0.4)' : 'rgba(255,205,190,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - state.skyOffset * width * 1.6) % (width + 260) + width + 260) % (width + 260) - 130;
    const cy = 52 + (i % 3) * 46;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 5, 52 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 46 * s, cy + 6, 46 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hot-air balloons and birds: the vista reads as a festival race day.
  if (!choice.night) {
    const balloonCols = [['#e63b3b', '#ffd23f'], ['#17c3b2', '#fff6e8'], ['#9b5de5', '#ff5d8f']];
    for (let i = 0; i < 3; i++) {
      const bx = ((i * 431 + 180 - state.skyOffset * width * 0.7) % (width + 300) + width + 300) % (width + 300) - 150;
      const by = 92 + i * 58 + Math.sin(state.time * 0.5 + i * 2) * 7;
      const br = 30 - i * 5;
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = balloonCols[i][s % 2];
        ctx.beginPath();
        ctx.ellipse(bx, by, br * (1 - Math.abs(s - 2) * 0.22), br * 1.12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(40,20,50,0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - br * 0.5, by + br * 0.85); ctx.lineTo(bx - 7, by + br + 16);
      ctx.moveTo(bx + br * 0.5, by + br * 0.85); ctx.lineTo(bx + 7, by + br + 16);
      ctx.stroke();
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(bx - 8, by + br + 15, 16, 11);
    }
    ctx.strokeStyle = 'rgba(43,16,85,0.75)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 197 + state.time * 26 - state.skyOffset * width) % (width + 120) + width + 120) % (width + 120) - 60;
      const by = 70 + (i % 3) * 34 + Math.sin(state.time * 2 + i) * 4;
      const flap = 5 + Math.sin(state.time * 7 + i * 1.7) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap);
      ctx.quadraticCurveTo(bx - 4, by + 2, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 2, bx + 11, by - flap);
      ctx.stroke();
    }
  }

  // Two mountain layers, the far one lighter, with a lighthouse on the near ridge.
  drawRidge(ctx, width, height, state.hillOffset * 0.35, height * 0.44, 118, 'rgba(110,52,128,0.8)');
  drawRidge(ctx, width, height, state.hillOffset, height * 0.5, 82, choice.night ? 'rgba(10,32,64,0.95)' : 'rgba(58,28,84,0.95)');
  const lhX = ((width * 0.14 - state.hillOffset * width) % (width + 240) + width + 240) % (width + 240) - 120;
  const lhY = height * 0.5;
  ctx.fillStyle = choice.night ? '#dfe9f5' : '#fff6e8';
  polygon(ctx, lhX - 13, lhY, lhX + 13, lhY, lhX + 8, lhY - 86, lhX - 8, lhY - 86, ctx.fillStyle);
  ctx.fillStyle = '#e63b3b';
  ctx.fillRect(lhX - 11, lhY - 34, 22, 15);
  ctx.fillRect(lhX - 9, lhY - 64, 18, 13);
  ctx.fillStyle = '#2b2b3a';
  ctx.fillRect(lhX - 10, lhY - 100, 20, 15);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(lhX, lhY - 92, 6, 0, Math.PI * 2); ctx.fill();
  if (choice.night) {
    const beam = ctx.createLinearGradient(lhX, lhY - 92, lhX + 340, lhY - 40);
    beam.addColorStop(0, 'rgba(255,233,168,0.5)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lhX, lhY - 92);
    ctx.lineTo(lhX + 340, lhY - 78);
    ctx.lineTo(lhX + 340, lhY - 6);
    ctx.closePath(); ctx.fill();
  }

  // Sea glints on the horizon line.
  ctx.fillStyle = choice.sea;
  ctx.fillRect(0, height * 0.525, width, 7);
  ctx.fillStyle = 'rgba(255,220,160,0.8)';
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 97 - state.hillOffset * width * 2) % width + width) % width;
    ctx.fillRect(gx, height * 0.528, 22, 2);
  }
}

function drawRidge(ctx, width, height, offset, baseY, amp, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + amp);
  const shift = ((offset * width) % 320 + 320) % 320;
  for (let x = -320; x <= width + 320; x += 80) {
    const peak = Math.abs(Math.sin((x + shift * 0) * 0.011 + offset * 9)) * amp;
    ctx.lineTo(x - shift + 40, baseY + amp - peak - 18);
    ctx.lineTo(x - shift + 80, baseY + amp - peak * 0.35);
  }
  ctx.lineTo(width, baseY + amp + 60);
  ctx.lineTo(0, baseY + amp + 60);
  ctx.closePath();
  ctx.fill();
}

function drawRoad(ctx, width, height, state) {
  const track = state.track;
  const segments = track.segments;
  const total = segments.length;
  const baseIndex = Math.floor(state.position / SEGMENT_LENGTH) % total;
  const basePercent = (state.position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerIndex = Math.floor((state.position + PLAYER_Z) / SEGMENT_LENGTH) % total;
  const playerPercent = ((state.position + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSeg = segments[playerIndex];
  const playerY = playerSeg.y1 + (playerSeg.y2 - playerSeg.y1) * playerPercent;
  const maxYBase = height;

  let maxY = maxYBase;
  let x = 0;
  let dx = -(segments[baseIndex].curve * basePercent);

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = segments[(baseIndex + n) % total];
    seg.looped = baseIndex + n >= total;
    seg.fog = Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DISTANCE, 2)) ;
    seg.clip = maxY;
    const camZ = state.position - (seg.looped ? track.length : 0);
    seg.p1 = seg.p1 || { world: {}, camera: {}, screen: {} };
    seg.p2 = seg.p2 || { world: {}, camera: {}, screen: {} };
    seg.p1.world = { x: 0, y: seg.y1, z: seg.index * SEGMENT_LENGTH };
    seg.p2.world = { x: 0, y: seg.y2, z: (seg.index + 1) * SEGMENT_LENGTH };
    project(seg.p1, state.playerX * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, camZ, width, height);
    project(seg.p2, state.playerX * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, camZ, width, height);
    x += dx;
    dx += seg.curve;

    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.visible = false;
      continue;
    }
    seg.visible = true;
    renderSegment(ctx, width, state, seg);
    maxY = seg.p1.screen.y;
  }

  // Sprites, crates, slicks and rival karts, far to near.
  for (let n = DRAW_DISTANCE - 1; n > 0; n--) {
    const seg = segments[(baseIndex + n) % total];
    if (!seg.visible) continue;
    drawSegmentObjects(ctx, width, height, state, seg);
  }
  drawRivals(ctx, width, height, state, baseIndex);
  drawProjectiles(ctx, width, height, state);
}

// Comet Chasers in flight: a glowing head, a tapering tail, and a ring
// around the kart it is hunting so the hit reads before it lands.
function drawProjectiles(ctx, width, height, state) {
  const total = state.track.segments.length;
  const playerProgress = (state.lap - 1) * state.track.length + state.position;
  for (const shot of state.projectiles || []) {
    const dz = shot.progress - playerProgress;
    if (dz < -800 || dz > DRAW_DISTANCE * SEGMENT_LENGTH * 0.92) continue;
    const z = ((shot.progress % state.track.length) + state.track.length) % state.track.length;
    const seg = state.track.segments[Math.floor(z / SEGMENT_LENGTH) % total];
    if (!seg.p1 || !seg.visible) continue;
    const pos = spriteScreen(seg, shot.x, width);
    const size = Math.max(8, pos.scale * width / 2 * 215);
    const cy = pos.y - size * 0.85;
    const tail = ctx.createLinearGradient(pos.x, cy + size * 1.5, pos.x, cy);
    tail.addColorStop(0, 'rgba(255,120,40,0)');
    tail.addColorStop(1, 'rgba(255,190,70,0.85)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(pos.x - size * 0.32, cy + size * 0.2);
    ctx.lineTo(pos.x + size * 0.32, cy + size * 0.2);
    ctx.lineTo(pos.x, cy + size * 1.6);
    ctx.closePath(); ctx.fill();
    const glow = ctx.createRadialGradient(pos.x, cy, 2, pos.x, cy, size * 0.85);
    glow.addColorStop(0, '#fff6d8');
    glow.addColorStop(0.4, '#ffb703');
    glow.addColorStop(1, 'rgba(251,133,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(pos.x, cy, size * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.arc(pos.x, cy, size * 0.3, 0, Math.PI * 2); ctx.fill();
    if (size > 26) outlinedText(ctx, '☄', pos.x, cy - size * 0.75, Math.min(30, size * 0.55), '#ffd23f');
    void height;
  }
}

function renderSegment(ctx, width, state, seg) {
  const choice = state.track.choice;
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const r1 = p1.w / 7;
  const r2 = p2.w / 7;
  const lane1 = p1.w / 34;
  const lane2 = p2.w / 34;

  ctx.fillStyle = seg.alt ? choice.groundA : choice.groundB;
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);

  if (seg.shortcut) {
    // The Cayenne Cut: a golden-edged apron on the right of the sweeper.
    // Gold paint on both edges and chevron pads say shortcut at a glance,
    // even in a thumbnail.
    polygon(ctx,
      p1.x + p1.w, p1.y, p1.x + p1.w * 1.92, p1.y,
      p2.x + p2.w * 1.92, p2.y, p2.x + p2.w, p2.y,
      seg.alt ? '#6e6257' : '#63584d');
    polygon(ctx,
      p1.x + p1.w, p1.y, p1.x + p1.w * 1.09, p1.y,
      p2.x + p2.w * 1.09, p2.y, p2.x + p2.w, p2.y, '#ffd23f');
    polygon(ctx,
      p1.x + p1.w * 1.83, p1.y, p1.x + p1.w * 1.94, p1.y,
      p2.x + p2.w * 1.94, p2.y, p2.x + p2.w * 1.83, p2.y, '#ffd23f');
    if (seg.boostPad) {
      // Triple chevrons across the apron, pointing up the road.
      const depth = Math.max(2, p1.y - p2.y);
      for (let c = 0; c < 3; c++) {
        const t = c / 3;
        const cy = p1.y - depth * (0.15 + t * 0.62);
        const cx = p1.x + p1.w * 1.46;
        const half = p1.w * (0.34 - t * 0.05);
        const rise = depth * 0.34 + p1.w * 0.05;
        ctx.strokeStyle = c === 1 ? '#fff6e8' : '#ffd23f';
        ctx.lineWidth = Math.max(1.5, p1.w * 0.055);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - half, cy);
        ctx.lineTo(cx, cy - rise);
        ctx.lineTo(cx + half, cy);
        ctx.stroke();
      }
    }
  }

  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y,
    seg.alt ? choice.rumbleA : choice.rumbleB);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y,
    seg.alt ? choice.rumbleA : choice.rumbleB);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    seg.alt ? choice.road : choice.roadAlt);
  // Bright edge lines so the track boundary reads at any size, plus a
  // darker wheel-polished band where the racing line runs.
  const edge1 = Math.max(1, p1.w * 0.022);
  const edge2 = Math.max(1, p2.w * 0.022);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + edge1, p1.y, p2.x - p2.w + edge2, p2.y, p2.x - p2.w, p2.y,
    choice.night ? 'rgba(126,240,212,0.9)' : 'rgba(255,246,232,0.95)');
  polygon(ctx, p1.x + p1.w - edge1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - edge2, p2.y,
    choice.night ? 'rgba(126,240,212,0.9)' : 'rgba(255,246,232,0.95)');
  if (seg.alt) {
    polygon(ctx, p1.x - p1.w * 0.55, p1.y, p1.x + p1.w * 0.55, p1.y,
      p2.x + p2.w * 0.55, p2.y, p2.x - p2.w * 0.55, p2.y, 'rgba(0,0,0,0.10)');
  }

  if (seg.startLine) {
    const cols = 10;
    for (let c = 0; c < cols; c++) {
      const fx1 = p1.x - p1.w + (2 * p1.w * c) / cols;
      const fx2 = p1.x - p1.w + (2 * p1.w * (c + 1)) / cols;
      const gx1 = p2.x - p2.w + (2 * p2.w * c) / cols;
      const gx2 = p2.x - p2.w + (2 * p2.w * (c + 1)) / cols;
      polygon(ctx, fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y, c % 2 ? '#17141f' : '#fff6e8');
    }
  } else if (seg.alt) {
    for (const laneX of [-0.34, 0.34]) {
      polygon(ctx,
        p1.x + p1.w * laneX - lane1, p1.y, p1.x + p1.w * laneX + lane1, p1.y,
        p2.x + p2.w * laneX + lane2, p2.y, p2.x + p2.w * laneX - lane2, p2.y,
        'rgba(255,246,232,0.85)');
    }
  }

  if (seg.fog < 0.98) {
    ctx.fillStyle = choice.night
      ? `rgba(20,70,120,${(1 - seg.fog) * 0.6})`
      : `rgba(255,154,92,${(1 - seg.fog) * 0.55})`;
    ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  }
}

function spriteScreen(seg, offset, width) {
  const scale = seg.p1.screen.scale;
  return {
    x: seg.p1.screen.x + scale * offset * ROAD_WIDTH * width / 2,
    y: seg.p1.screen.y,
    scale,
  };
}

function drawSegmentObjects(ctx, width, height, state, seg) {
  for (const sprite of seg.sprites) {
    const pos = spriteScreen(seg, sprite.offset, width);
    const size = pos.scale * width / 2 * sprite.scale;
    if (pos.y > seg.clip + size * 3) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, seg.clip);
    ctx.clip();
    if (sprite.type === 'palm') drawPalm(ctx, pos.x, pos.y, size * 1500);
    else if (sprite.type === 'billboard') drawBillboard(ctx, pos.x, pos.y, size * 1250, sprite.text);
    else if (sprite.type === 'grandstand') drawGrandstand(ctx, pos.x, pos.y, size * 2100);
    else if (sprite.type === 'rock') drawRock(ctx, pos.x, pos.y, size * 620);
    else if (sprite.type === 'lamp' && size * 1150 < 400) drawLamp(ctx, pos.x, pos.y, size * 1150);
    else if (sprite.type === 'flags') drawFlags(ctx, pos.x, pos.y, size * 900, state.time);
    else if (sprite.type === 'sign') drawSign(ctx, pos.x, pos.y, size * 760, sprite.text);
    else if (sprite.type === 'tires') drawTireStack(ctx, pos.x, pos.y, Math.min(size * 430, 190));
    else if (sprite.type === 'cone') drawCone(ctx, pos.x, pos.y, Math.min(size * 300, 130));
    else if (sprite.type === 'bunting') drawBunting(ctx, seg, width, size);
    ctx.restore();
  }

  for (const box of seg.boxes) {
    if (box.taken) continue;
    const pos = spriteScreen(seg, box.offset, width);
    const size = pos.scale * width / 2 * 440;
    if (size < 4) continue;
    const bob = Math.sin(state.time * 3.2 + seg.index) * size * 0.08;
    drawItemCrate(ctx, pos.x, pos.y - size * 0.75 + bob, size, state.time);
  }

  if (seg.gantry) drawGantry(ctx, width, state, seg);
  if (seg.shortcutArch) drawShortcutArch(ctx, width, state, seg);

  for (const slick of state.slicks) {
    const segIndex = Math.floor(((slick.z % state.track.length) + state.track.length) % state.track.length / SEGMENT_LENGTH);
    if (segIndex !== seg.index) continue;
    const pos = spriteScreen(seg, slick.x, width);
    const w = pos.scale * width / 2 * 620;
    ctx.fillStyle = 'rgba(18,14,28,0.88)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, w / 2, Math.max(2, w / 9), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,90,200,0.5)';
    ctx.beginPath();
    ctx.ellipse(pos.x - w * 0.12, pos.y - 1, w / 5, Math.max(1, w / 22), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItemCrate(ctx, cx, cy, size, time) {
  const s = size;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.15);
  glow.addColorStop(0, 'rgba(255,210,63,0.55)');
  glow.addColorStop(1, 'rgba(255,210,63,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - s * 1.2, cy - s * 1.2, s * 2.4, s * 2.4);
  const wobble = Math.sin(time * 2.4) * 0.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(wobble);
  const grad = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  grad.addColorStop(0, '#ffe066');
  grad.addColorStop(0.55, '#ffb703');
  grad.addColorStop(1, '#fb8500');
  ctx.fillStyle = grad;
  roundRect(ctx, -s / 2, -s / 2, s, s, s * 0.16);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, s * 0.055);
  ctx.strokeStyle = '#7a3b06';
  ctx.stroke();
  // Lid band and corner bolts, so it reads as a crate and not a flat square.
  ctx.fillStyle = 'rgba(122,59,6,0.85)';
  ctx.fillRect(-s / 2, -s * 0.34, s, s * 0.13);
  ctx.fillStyle = '#fff3d6';
  for (const bx of [-0.38, 0.38]) {
    for (const by of [-0.38, 0.38]) {
      ctx.beginPath(); ctx.arc(s * bx, s * by, Math.max(1.2, s * 0.045), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  roundRect(ctx, -s / 2 + s * 0.08, -s / 2 + s * 0.05, s * 0.84, s * 0.2, s * 0.1);
  ctx.fill();
  // White diamond behind the question mark, the item-crate tell.
  ctx.fillStyle = 'rgba(255,246,232,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.16);
  ctx.lineTo(s * 0.27, s * 0.14);
  ctx.lineTo(0, s * 0.44);
  ctx.lineTo(-s * 0.27, s * 0.14);
  ctx.closePath(); ctx.fill();
  text(ctx, '?', 0, s * 0.15, s * 0.44, '#c9184a');
  ctx.restore();
}

function drawGantry(ctx, width, state, seg) {
  const left = spriteScreen(seg, -1.28, width);
  const right = spriteScreen(seg, 1.28, width);
  const scale = seg.p1.screen.scale;
  const postH = scale * width / 2 * 1750;
  if (postH < 24) return;
  ctx.fillStyle = '#2b2b3a';
  ctx.fillRect(left.x - postH * 0.03, left.y - postH, postH * 0.06, postH);
  ctx.fillRect(right.x - postH * 0.03, right.y - postH, postH * 0.06, postH);
  const bannerY = left.y - postH;
  const bannerH = postH * 0.3;
  const x0 = left.x;
  const x1 = right.x;
  // Checkered banner with the race name on a solid band.
  const cols = 16;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (c + r) % 2 ? '#17141f' : '#fff6e8';
      ctx.fillRect(x0 + (x1 - x0) * c / cols, bannerY + bannerH * r / 2, (x1 - x0) / cols + 1, bannerH / 2);
    }
  }
  ctx.fillStyle = '#c9184a';
  const bandH = bannerH * 0.78;
  ctx.fillRect(x0 + (x1 - x0) * 0.14, bannerY + bannerH * 0.11, (x1 - x0) * 0.72, bandH);
  if (bannerH > 17) {
    const label = state.track.choice.id === 'lagoon' ? 'LAGOON NIGHT GP'
      : state.track.choice.id === 'dusk' ? 'PALM DUSK LOOP' : 'SUNSET CAYENNE GP';
    text(ctx, label, (x0 + x1) / 2, bannerY + bannerH / 2, Math.min(34, bandH * 0.62), '#fff6e8');
  }
}

// Golden arch over the shortcut apron entry. The beam carries the word
// SHORTCUT and down-chevrons, so the wide line advertises itself long
// before you reach the split.
function drawShortcutArch(ctx, width, state, seg) {
  const left = spriteScreen(seg, 1.02, width);
  const right = spriteScreen(seg, 1.9, width);
  const scale = seg.p1.screen.scale;
  const postH = scale * width / 2 * 1450;
  if (postH < 20) return;
  const beamH = Math.max(10, postH * 0.24);
  const topY = left.y - postH;
  // Glow pass, then posts and beam.
  ctx.fillStyle = 'rgba(255,210,63,0.28)';
  ctx.fillRect(left.x - postH * 0.07, topY - beamH * 0.25, right.x - left.x + postH * 0.14, beamH * 1.5);
  const gold = ctx.createLinearGradient(0, topY, 0, topY + beamH);
  gold.addColorStop(0, '#ffe066');
  gold.addColorStop(0.55, '#ffb703');
  gold.addColorStop(1, '#e07b00');
  ctx.fillStyle = gold;
  ctx.fillRect(left.x - postH * 0.035, topY, postH * 0.07, postH);
  ctx.fillRect(right.x - postH * 0.035, topY, postH * 0.07, postH);
  roundRect(ctx, left.x - postH * 0.06, topY, right.x - left.x + postH * 0.12, beamH, beamH * 0.3);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, postH * 0.016);
  ctx.strokeStyle = '#7a3b06';
  ctx.stroke();
  const beamW = right.x - left.x;
  if (beamW > 64) {
    text(ctx, 'SHORTCUT', (left.x + right.x) / 2, topY + beamH / 2,
      Math.min(beamH * 0.72, beamW * 0.13), '#5c2d05');
  }
  // Chevrons hanging under the beam, pulsing toward the apron.
  const pulse = 0.65 + Math.sin(state.time * 6) * 0.35;
  ctx.strokeStyle = `rgba(255,210,63,${pulse})`;
  ctx.lineWidth = Math.max(2, postH * 0.035);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const cx = left.x + beamW * (0.28 + i * 0.22);
    const cy = topY + beamH + postH * 0.05;
    const half = beamW * 0.07;
    ctx.beginPath();
    ctx.moveTo(cx - half, cy);
    ctx.lineTo(cx, cy + postH * 0.09);
    ctx.lineTo(cx + half, cy);
    ctx.stroke();
  }
}

function drawPalm(ctx, x, y, h) {
  if (h < 6) return;
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = Math.max(1.5, h * 0.045);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + h * 0.08, y - h * 0.55, x + h * 0.2, y - h);
  ctx.stroke();
  const topX = x + h * 0.2;
  const topY = y - h;
  ctx.strokeStyle = '#1e7d46';
  ctx.lineWidth = Math.max(1.2, h * 0.032);
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI * (0.08 + i * 0.14);
    const len = h * 0.46;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(angle) * len * 0.6, topY - Math.sin(angle) * len * 0.55,
      topX + Math.cos(angle) * len, topY - Math.sin(angle) * len * 0.28 + h * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.arc(topX - h * 0.04, topY + h * 0.05, h * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(topX + h * 0.05, topY + h * 0.06, h * 0.04, 0, Math.PI * 2); ctx.fill();
}

function drawBillboard(ctx, x, y, w, label) {
  if (w < 14) return;
  const h = w * 0.52;
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x - w * 0.04, y - h * 0.55, w * 0.08, h * 0.55);
  const grad = ctx.createLinearGradient(x, y - h * 1.55, x, y - h * 0.55);
  grad.addColorStop(0, '#ff5d8f');
  grad.addColorStop(1, '#c9184a');
  ctx.fillStyle = grad;
  roundRect(ctx, x - w / 2, y - h * 1.55, w, h, w * 0.05);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.strokeStyle = '#fff6e8';
  ctx.stroke();
  if (w > 56) text(ctx, label, x, y - h * 1.05, w * 0.17, '#fff6e8');
}

function drawGrandstand(ctx, x, y, w) {
  if (w < 24) return;
  const h = w * 0.44;
  ctx.fillStyle = '#5b4a7a';
  polygon(ctx, x - w / 2, y, x + w / 2, y, x + w * 0.38, y - h, x - w * 0.38, y - h, '#5b4a7a');
  const crowd = ['#ffd23f', '#ff5d8f', '#22b8cf', '#fff6e8', '#58c94e', '#ff7a1a'];
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 22; i++) {
      const fx = x - w * 0.42 + (w * 0.84 * i) / 21 + (row % 2) * w * 0.012;
      const fy = y - h * 0.14 - row * h * 0.16;
      ctx.fillStyle = crowd[(i * 3 + row * 5) % crowd.length];
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(1.2, w * 0.013), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#2b1055';
  polygon(ctx, x - w * 0.46, y - h, x + w * 0.46, y - h, x + w * 0.36, y - h * 1.22, x - w * 0.36, y - h * 1.22, '#2b1055');
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x - w * 0.46, y - h - Math.max(2, w * 0.012), w * 0.92, Math.max(2, w * 0.012));
}

function drawRock(ctx, x, y, w) {
  if (w < 8) return;
  polygon(ctx, x - w / 2, y, x - w * 0.18, y - w * 0.62, x + w * 0.22, y - w * 0.48, x + w / 2, y, '#6b5a6e');
  polygon(ctx, x - w * 0.18, y - w * 0.62, x + w * 0.22, y - w * 0.48, x + w * 0.08, y, x - w * 0.2, y, '#85748a');
}

function drawLamp(ctx, x, y, h) {
  if (h < 10) return;
  ctx.strokeStyle = '#2b2b3a';
  ctx.lineWidth = Math.max(1.5, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.lineTo(x - h * 0.22, y - h);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x - h * 0.24, y - h, Math.max(2, h * 0.045), 0, Math.PI * 2); ctx.fill();
}

function drawFlags(ctx, x, y, h, time) {
  if (h < 10) return;
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = Math.max(1.2, h * 0.02);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  const colors = ['#e63b3b', '#ffd23f', '#22b8cf'];
  for (let i = 0; i < 3; i++) {
    const fy = y - h + i * h * 0.2;
    const wave = Math.sin(time * 5 + i) * h * 0.03;
    polygon(ctx, x, fy, x + h * 0.34, fy + h * 0.07 + wave, x, fy + h * 0.15, x, fy, colors[i]);
  }
}

function drawSign(ctx, x, y, w, label) {
  if (w < 16) return;
  const h = w * 0.42;
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x - w * 0.03, y - h * 0.6, w * 0.06, h * 0.6);
  ctx.fillStyle = '#ffb703';
  roundRect(ctx, x - w / 2, y - h * 1.6, w, h, w * 0.06);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.025);
  ctx.strokeStyle = '#7a3b06';
  ctx.stroke();
  if (w > 44) text(ctx, label, x, y - h * 1.1, Math.min(w * 0.3, w * 1.5 / label.length), '#5c2d05');
}

function drawTireStack(ctx, x, y, w) {
  if (w < 8) return;
  const cols = ['#e63b3b', '#fff6e8', '#22b8cf'];
  for (let i = 0; i < 3; i++) {
    const ty = y - i * w * 0.3;
    ctx.fillStyle = '#1b1b24';
    ctx.beginPath(); ctx.ellipse(x, ty - w * 0.16, w / 2, w * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.ellipse(x, ty - w * 0.24, w / 2, w * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b24';
    ctx.beginPath(); ctx.ellipse(x, ty - w * 0.24, w * 0.24, w * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCone(ctx, x, y, h) {
  if (h < 6) return;
  ctx.fillStyle = 'rgba(20,8,30,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y, h * 0.34, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  polygon(ctx, x - h * 0.26, y, x + h * 0.26, y, x + h * 0.07, y - h, x - h * 0.07, y - h, '#ff6b1a');
  ctx.fillStyle = '#fff6e8';
  polygon(ctx, x - h * 0.17, y - h * 0.42, x + h * 0.17, y - h * 0.42, x + h * 0.12, y - h * 0.66, x - h * 0.12, y - h * 0.66, '#fff6e8');
  ctx.fillStyle = '#d94f04';
  ctx.fillRect(x - h * 0.32, y - h * 0.06, h * 0.64, h * 0.06);
}

// Pennant strings strung across the road near the start.
function drawBunting(ctx, seg, width, size) {
  const left = spriteScreen(seg, -1.45, width);
  const right = spriteScreen(seg, 1.45, width);
  const topY = left.y - size * 1050;
  if (left.y - topY < 26 || right.x - left.x > 1050) return;
  const cols = ['#e63b3b', '#ffd23f', '#17c3b2', '#ff5d8f', '#fff6e8'];
  ctx.strokeStyle = 'rgba(255,246,232,0.85)';
  ctx.lineWidth = Math.max(1.2, size * 14);
  ctx.beginPath();
  ctx.moveTo(left.x, topY);
  ctx.quadraticCurveTo((left.x + right.x) / 2, topY + (left.y - topY) * 0.16, right.x, topY);
  ctx.stroke();
  const n = 13;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = left.x + (right.x - left.x) * t;
    const py = topY + Math.sin(t * Math.PI) * (left.y - topY) * 0.08;
    const fw = (right.x - left.x) / n * 0.42;
    const fh = (left.y - topY) * 0.14;
    polygon(ctx, px - fw, py, px + fw, py, px, py + fh, px, py, cols[i % cols.length]);
  }
}

function drawCrest(ctx, w, h, racer) {
  const top = -h * 1.07;
  ctx.fillStyle = racer.helmet;
  ctx.strokeStyle = 'rgba(20,10,30,0.55)';
  ctx.lineWidth = Math.max(1.2, w * 0.014);
  if (racer.crest === 'flame') {
    ctx.beginPath();
    ctx.moveTo(-w * 0.045, top + h * 0.07);
    ctx.quadraticCurveTo(-w * 0.06, top - h * 0.03, w * 0.008, top - h * 0.1);
    ctx.quadraticCurveTo(w * 0.06, top - h * 0.02, w * 0.045, top + h * 0.07);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (racer.crest === 'horns') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.1, top + h * 0.06);
      ctx.quadraticCurveTo(side * w * 0.24, top - h * 0.02, side * w * 0.26, top - h * 0.18);
      ctx.quadraticCurveTo(side * w * 0.16, top - h * 0.08, side * w * 0.16, top + h * 0.08);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (racer.crest === 'ears') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.05, top + h * 0.07);
      ctx.lineTo(side * w * 0.13, top - h * 0.2);
      ctx.lineTo(side * w * 0.19, top + h * 0.07);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (racer.crest === 'fin' || racer.crest === 'wave') {
    ctx.beginPath();
    ctx.moveTo(-w * 0.03, top + h * 0.09);
    ctx.quadraticCurveTo(0, top - h * 0.24, w * 0.14, top - h * 0.1);
    ctx.quadraticCurveTo(w * 0.05, top - h * 0.02, w * 0.05, top + h * 0.09);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (racer.crest === 'leaf') {
    ctx.beginPath();
    ctx.ellipse(w * 0.06, top - h * 0.08, w * 0.05, h * 0.13, 0.6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (racer.crest === 'star') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? w * 0.045 : w * 0.1;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(a) * r;
      const py = top - h * 0.08 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

// One kart, drawn from behind at (cx, groundY) with body width w.
// Low and wide, big rear tires, small helmet: it has to read as a kart
// at thumbnail size, not as a blob with a ball on top.
export function drawKart(ctx, cx, groundY, w, racer, opts = {}) {
  const h = w * 0.72;
  const tilt = opts.tilt || 0;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.rotate(tilt);
  // Contact shadow, darkest under the tires.
  ctx.fillStyle = 'rgba(16,6,26,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.015, w * 0.62, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(16,6,26,0.35)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * w * 0.44, -h * 0.01, w * 0.17, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Boost flames: white core, orange body, red tip. Tier 3 burns violet.
  if (opts.flames) {
    for (const fx of [-0.2, 0.2]) {
      const flicker = 0.8 + Math.random() * 0.5;
      const grad = ctx.createLinearGradient(0, -h * 0.16, 0, h * 0.34 * flicker);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.3, opts.flameColor || '#ffd23f');
      grad.addColorStop(0.65, opts.flameMid || '#ff7a1a');
      grad.addColorStop(1, opts.flameMid ? 'rgba(23,195,178,0)' : 'rgba(230,59,59,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(w * fx - w * 0.09, -h * 0.14);
      ctx.quadraticCurveTo(w * fx - w * 0.045, h * 0.14 * flicker, w * fx, h * 0.42 * flicker);
      ctx.quadraticCurveTo(w * fx + w * 0.045, h * 0.14 * flicker, w * fx + w * 0.09, -h * 0.14);
      ctx.closePath(); ctx.fill();
    }
  }
  // Drift feel: tire smoke boiling off the rear pair and flame jets from
  // the exhausts, coloured by the boost tier being charged. Blue, orange,
  // violet, the same colours the drift bar uses.
  if (opts.drifting) {
    const tierCols = ['#c9d4e8', '#4cc9f0', '#ff9a3d', '#c77dff'];
    const tier = Math.max(0, Math.min(3, opts.driftTier || 0));
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const puff = 0.5 + Math.random() * 0.7;
        ctx.fillStyle = `rgba(238,234,246,${0.34 - i * 0.08})`;
        ctx.beginPath();
        ctx.ellipse(side * w * (0.46 + i * 0.07), -h * 0.02 + i * h * 0.05,
          w * 0.13 * puff + i * w * 0.05, h * 0.07 * puff + i * h * 0.03, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const flicker = 0.75 + Math.random() * 0.55;
      const jetLen = h * (0.3 + tier * 0.14) * flicker;
      const jet = ctx.createLinearGradient(0, -h * 0.12, 0, -h * 0.12 + jetLen);
      jet.addColorStop(0, '#ffffff');
      jet.addColorStop(0.35, tierCols[tier]);
      jet.addColorStop(1, 'rgba(255,122,26,0)');
      ctx.fillStyle = jet;
      ctx.beginPath();
      ctx.moveTo(side * w * 0.2 - w * 0.075, -h * 0.12);
      ctx.quadraticCurveTo(side * w * 0.2 - w * 0.04, -h * 0.12 + jetLen * 0.6, side * w * 0.2, -h * 0.12 + jetLen);
      ctx.quadraticCurveTo(side * w * 0.2 + w * 0.04, -h * 0.12 + jetLen * 0.6, side * w * 0.2 + w * 0.075, -h * 0.12);
      ctx.closePath(); ctx.fill();
    }
  }
  // Front tires first, tucked inside the rear pair, then the big rears
  // with tread blocks, a pale sidewall ring and a coloured hub.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#14141c';
    roundRect(ctx, side * w * 0.36 - w * 0.075, -h * 0.58, w * 0.15, h * 0.3, w * 0.05);
    ctx.fill();
    ctx.fillStyle = '#26262f';
    roundRect(ctx, side * w * 0.36 - w * 0.045, -h * 0.54, w * 0.09, h * 0.2, w * 0.03);
    ctx.fill();
  }
  for (const side of [-1, 1]) {
    const tx = side * w * 0.44;
    ctx.fillStyle = '#121218';
    roundRect(ctx, tx - w * 0.14, -h * 0.46, w * 0.28, h * 0.46, w * 0.08);
    ctx.fill();
    ctx.fillStyle = '#2c2c36';
    roundRect(ctx, tx - w * 0.105, -h * 0.425, w * 0.21, h * 0.37, w * 0.06);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = Math.max(1.2, w * 0.016);
    for (let i = 0; i < 4; i++) {
      const ty = -h * 0.4 + i * h * 0.1;
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.1, ty);
      ctx.lineTo(tx + w * 0.1, ty + h * 0.035);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,246,232,0.75)';
    ctx.lineWidth = Math.max(1.2, w * 0.018);
    ctx.beginPath();
    ctx.ellipse(tx, -h * 0.17, w * 0.072, h * 0.085, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(tx, -h * 0.17, w * 0.048, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b24';
    ctx.beginPath(); ctx.arc(tx, -h * 0.17, w * 0.02, 0, Math.PI * 2); ctx.fill();
  }
  // Nose cone peeking between the front tires, then the low wide shell.
  ctx.fillStyle = racer.dark;
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.5);
  ctx.quadraticCurveTo(0, -h * 0.66, w * 0.2, -h * 0.5);
  ctx.lineTo(w * 0.16, -h * 0.34);
  ctx.lineTo(-w * 0.16, -h * 0.34);
  ctx.closePath(); ctx.fill();
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.62, 0, -h * 0.04);
  bodyGrad.addColorStop(0, racer.color);
  bodyGrad.addColorStop(0.55, racer.color);
  bodyGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, -h * 0.08);
  ctx.quadraticCurveTo(-w * 0.43, -h * 0.42, -w * 0.31, -h * 0.52);
  ctx.quadraticCurveTo(0, -h * 0.6, w * 0.31, -h * 0.52);
  ctx.quadraticCurveTo(w * 0.43, -h * 0.42, w * 0.4, -h * 0.08);
  ctx.quadraticCurveTo(0, h * 0.015, -w * 0.4, -h * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.016);
  ctx.strokeStyle = 'rgba(20,10,30,0.6)';
  ctx.stroke();
  // Gloss sweep and twin racing stripes down the back.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.18, -h * 0.44, w * 0.16, h * 0.07, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(-w * 0.1, -h * 0.545, w * 0.07, h * 0.47);
  ctx.fillRect(w * 0.03, -h * 0.545, w * 0.07, h * 0.47);
  // Side pods with intake mouths.
  for (const side of [-1, 1]) {
    ctx.fillStyle = racer.dark;
    roundRect(ctx, side * w * 0.36 - w * 0.11, -h * 0.36, w * 0.22, h * 0.2, w * 0.06); ctx.fill();
    ctx.fillStyle = 'rgba(10,6,18,0.85)';
    roundRect(ctx, side * w * 0.36 - w * 0.075, -h * 0.325, w * 0.15, h * 0.1, w * 0.04); ctx.fill();
  }
  // Rear wing on two struts, with endplates and the number on it.
  ctx.fillStyle = '#22222e';
  ctx.fillRect(-w * 0.24, -h * 0.72, w * 0.055, h * 0.24);
  ctx.fillRect(w * 0.185, -h * 0.72, w * 0.055, h * 0.24);
  const wingGrad = ctx.createLinearGradient(0, -h * 0.86, 0, -h * 0.7);
  wingGrad.addColorStop(0, racer.color);
  wingGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = wingGrad;
  roundRect(ctx, -w * 0.4, -h * 0.85, w * 0.8, h * 0.15, w * 0.035);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.016);
  ctx.strokeStyle = 'rgba(20,10,30,0.6)';
  ctx.stroke();
  ctx.fillStyle = racer.dark;
  roundRect(ctx, -w * 0.435, -h * 0.885, w * 0.055, h * 0.21, w * 0.02); ctx.fill();
  roundRect(ctx, w * 0.38, -h * 0.885, w * 0.055, h * 0.21, w * 0.02); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w * 0.4, -h * 0.815, w * 0.8, h * 0.03);
  if (w > 70) text(ctx, String(racer.number), 0, -h * 0.775, w * 0.11, '#fff6e8');
  // Exhaust pipes, angled out.
  for (const fx of [-0.2, 0.2]) {
    ctx.fillStyle = '#aeb4c2';
    ctx.beginPath(); ctx.ellipse(w * fx, -h * 0.12, w * 0.062, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14141c';
    ctx.beginPath(); ctx.ellipse(w * fx, -h * 0.12, w * 0.042, h * 0.034, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Number plate low on the back.
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath(); ctx.arc(0, -h * 0.26, w * 0.105, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = racer.dark;
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.stroke();
  text(ctx, String(racer.number), 0, -h * 0.255, w * 0.14, '#241433');
  // Seat back, driver torso, arms out to the wheel, scarf in the wind.
  ctx.fillStyle = '#22222e';
  roundRect(ctx, -w * 0.19, -h * 0.78, w * 0.38, h * 0.34, w * 0.09);
  ctx.fill();
  ctx.fillStyle = racer.dark;
  roundRect(ctx, -w * 0.155, -h * 0.82, w * 0.31, h * 0.32, w * 0.09);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w * 0.035, -h * 0.82, w * 0.07, h * 0.3);
  ctx.strokeStyle = racer.dark;
  ctx.lineWidth = w * 0.075;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.14, -h * 0.74); ctx.quadraticCurveTo(-w * 0.26, -h * 0.68, -w * 0.27, -h * 0.56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.14, -h * 0.74); ctx.quadraticCurveTo(w * 0.26, -h * 0.68, w * 0.27, -h * 0.56); ctx.stroke();
  ctx.fillStyle = racer.helmet;
  ctx.beginPath(); ctx.arc(-w * 0.27, -h * 0.55, w * 0.038, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.27, -h * 0.55, w * 0.038, 0, Math.PI * 2); ctx.fill();
  const scarfWave = Math.sin((opts.time || 0) * 9 + w) * h * 0.03;
  ctx.fillStyle = racer.helmet;
  ctx.beginPath();
  ctx.moveTo(-w * 0.05, -h * 0.86);
  ctx.quadraticCurveTo(-w * 0.3, -h * 0.8 + scarfWave, -w * 0.4, -h * 0.68 + scarfWave);
  ctx.quadraticCurveTo(-w * 0.24, -h * 0.72, -w * 0.04, -h * 0.78);
  ctx.closePath(); ctx.fill();
  // Helmet, smaller than before, with a centre stripe and shine.
  const helmetGrad = ctx.createRadialGradient(-w * 0.045, -h * 1.0, w * 0.02, 0, -h * 0.94, w * 0.16);
  helmetGrad.addColorStop(0, '#ffffff');
  helmetGrad.addColorStop(0.32, racer.helmet);
  helmetGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = helmetGrad;
  ctx.beginPath(); ctx.arc(0, -h * 0.94, w * 0.145, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,10,30,0.55)';
  ctx.lineWidth = Math.max(1.2, w * 0.014);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.97, w * 0.026, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.06, -h * 1.0, w * 0.035, h * 0.045, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Helmet crest: each driver reads by silhouette, not just colour.
  drawCrest(ctx, w, h, racer);
  // Shield bubble.
  if (opts.shield) {
    ctx.fillStyle = 'rgba(140,220,255,0.22)';
    ctx.strokeStyle = 'rgba(190,240,255,0.85)';
    ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.55, w * 0.58, h * 0.68, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-w * 0.3, -h * 0.95, w * 0.12, h * 0.07, -0.6, 0, Math.PI * 2); ctx.fill();
  }
  if (opts.crown) {
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = Math.max(1.2, w * 0.014);
    const cy = -h * 1.24;
    ctx.beginPath();
    ctx.moveTo(-w * 0.16, cy);
    ctx.lineTo(-w * 0.16, cy - h * 0.13);
    ctx.lineTo(-w * 0.08, cy - h * 0.05);
    ctx.lineTo(0, cy - h * 0.17);
    ctx.lineTo(w * 0.08, cy - h * 0.05);
    ctx.lineTo(w * 0.16, cy - h * 0.13);
    ctx.lineTo(w * 0.16, cy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawRivals(ctx, width, height, state, baseIndex) {
  const total = state.track.segments.length;
  const playerProgress = (state.lap - 1) * state.track.length + state.position;
  const visible = [];
  for (const racer of state.racers) {
    if (racer.isPlayer) continue;
    const progress = (racer.lap - 1) * state.track.length + racer.z;
    const dz = progress - playerProgress;
    if (dz < -1400 || dz > DRAW_DISTANCE * SEGMENT_LENGTH * 0.92) continue;
    visible.push({ racer, dz });
  }
  visible.sort((a, b) => b.dz - a.dz);
  for (const { racer, dz } of visible) {
    const segIndex = Math.floor(racer.z / SEGMENT_LENGTH) % total;
    const seg = state.track.segments[segIndex];
    if (!seg.p1 || !seg.visible) continue;
    const pos = spriteScreen(seg, racer.x, width);
    const kartW = pos.scale * width / 2 * 880;
    if (kartW < 7) continue;
    const spin = racer.spinTimer > 0 ? Math.sin(state.time * 22) * 0.5 : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, Math.max(seg.clip, pos.y + 4));
    ctx.clip();
    drawKart(ctx, pos.x, pos.y + kartW * 0.04, kartW, racer, {
      tilt: spin,
      flames: racer.boostTimer > 0,
      shield: racer.shieldTimer > 0,
      time: state.time,
    });
    ctx.restore();
    if (kartW > 80 && dz > 0) {
      outlinedText(ctx, racer.name, pos.x, pos.y - kartW * 1.02, Math.min(21, kartW * 0.2), '#fff6e8');
    }
    void baseIndex; void height;
  }
}

function drawPlayerKart(ctx, width, height, state) {
  const racer = state.racers[0];
  const bounce = Math.abs(Math.sin(state.time * 26)) * (state.speed / 12600) * 5;
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 9 * state.shake : 0;
  let tilt = state.steerLean || 0;
  if (state.drift.active) tilt = state.drift.dir * 0.19;
  if (state.spinTimer > 0) tilt = Math.sin(state.time * 20) * 0.65;
  const tier = state.driftTier || 0;
  const slinging = state.slingshotTimer > 0;
  // The kart swells a touch during a slingshot launch. Cheap FOV kick.
  const kartW = 262 * (slinging ? 1.07 : 1);
  const driftTierNow = state.drift.active
    ? (state.drift.charge >= 1.9 ? 3 : state.drift.charge >= 1.15 ? 2 : state.drift.charge >= 0.55 ? 1 : 0)
    : tier;
  drawKart(ctx, width / 2 + shakeX, height - 56 - bounce + shakeY, kartW, racer, {
    tilt,
    flames: state.boostTimer > 0 || state.crownTimer > 0,
    flameColor: slinging ? '#7ef0d4' : tier >= 3 ? '#c77dff' : tier >= 2 ? '#ff9a3d' : '#4cc9f0',
    flameMid: slinging ? '#22b8cf' : null,
    drifting: state.drift.active,
    driftTier: driftTierNow,
    shield: state.shieldTimer > 0,
    crown: state.crownTimer > 0,
    time: state.time,
  });
}

// Wind rings streaming from your kart into the rival ahead while the
// slingshot draft charges. Rings shrink as they travel, so the tow reads
// as air being pulled past you toward the kart in front.
function drawDraftRings(ctx, width, height, state) {
  const draft = state.draft;
  if (!draft || !draft.active || !draft.target || state.mode !== 'race') return;
  if (draft.charge < 0.06 && state.slingshotTimer <= 0) return;
  const total = state.track.segments.length;
  const target = draft.target;
  const seg = state.track.segments[Math.floor(target.z / SEGMENT_LENGTH) % total];
  if (!seg.p1 || !seg.visible) return;
  const pos = spriteScreen(seg, target.x, width);
  const kartW = pos.scale * width / 2 * 880;
  const fromX = width / 2;
  const fromY = height - 222;
  const toX = pos.x;
  const toY = pos.y - kartW * 0.42;
  const strength = state.slingshotTimer > 0 ? 1 : 0.35 + draft.charge * 0.65;
  // Converging wind streaks either side of the ring stream.
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const t0 = ((i / 3 + state.time * 1.4) % 1);
      const t1 = Math.min(1, t0 + 0.22);
      const spread = (1 - t0) * 92 + 24;
      ctx.strokeStyle = `rgba(126,240,212,${0.38 * strength * (1 - t0)})`;
      ctx.lineWidth = 3 - t0 * 1.8;
      ctx.beginPath();
      ctx.moveTo(fromX + side * spread, fromY + (toY - fromY) * t0 + i * 14 - 14);
      ctx.lineTo(fromX + (toX - fromX) * t1 + side * ((1 - t1) * 92 + 24),
        fromY + (toY - fromY) * t1 + i * 14 - 14);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = (i / 4 + state.time * 0.7) % 1;
    const cx = fromX + (toX - fromX) * t;
    const cy = fromY + (toY - fromY) * t;
    const rx = 96 * (1 - t) + Math.max(18, kartW * 0.5) * t;
    const gold = draft.charge >= 0.98 || state.slingshotTimer > 0;
    ctx.strokeStyle = gold
      ? `rgba(255,210,63,${0.75 * strength * (1 - t * 0.4)})`
      : `rgba(126,240,212,${0.7 * strength * (1 - t * 0.4)})`;
    ctx.lineWidth = 4.5 - t * 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, rx * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Speed lines at the frame edges. A slingshot launch gets the full set,
// cyan-tinted, so the FOV kick lands even in a still frame.
function drawSpeedLines(ctx, width, height, state) {
  if (state.mode !== 'race') return;
  const slinging = state.slingshotTimer > 0;
  const intensity = slinging ? 1 : state.boostTimer > 0 || state.crownTimer > 0 ? 0.65
    : state.speed > 11200 ? 0.35 : 0;
  if (!intensity) return;
  const cx = width / 2;
  const cy = height * 0.46;
  ctx.lineCap = 'round';
  const lines = Math.round(8 + intensity * 13);
  for (let i = 0; i < lines; i++) {
    const seed = i * 137.5 + Math.floor(state.time * 18) * 61.7;
    const angle = (seed % 360) * Math.PI / 180;
    const r0 = height * (0.36 + ((seed * 7) % 34) / 100);
    const len = (46 + intensity * 90) * (0.6 + ((seed * 13) % 50) / 100);
    const x0 = cx + Math.cos(angle) * r0 * 1.45;
    const y0 = cy + Math.sin(angle) * r0;
    if (x0 < -40 || x0 > width + 40 || y0 < -30 || y0 > height + 30) continue;
    const x1 = x0 + Math.cos(angle) * len * 1.5;
    const y1 = y0 + Math.sin(angle) * len;
    ctx.strokeStyle = slinging
      ? `rgba(126,240,212,${0.4 * intensity})`
      : `rgba(255,246,232,${0.3 * intensity})`;
    ctx.lineWidth = 2 + intensity * 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

function drawParticles(ctx, width, height, state) {
  for (const p of state.particles) {
    const x = p.x * width;
    const y = p.y * height;
    const fade = 1 - p.age / p.life;
    if (p.kind === 'confetti') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.age * 7 + p.hue);
      ctx.fillStyle = `hsl(${p.hue} 90% 62% / ${fade})`;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else if (p.kind === 'smoke' || p.kind === 'dust') {
      ctx.fillStyle = p.kind === 'smoke'
        ? `rgba(235,230,240,${0.4 * fade})`
        : `rgba(232,176,106,${0.5 * fade})`;
      ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,210,63,${fade})`;
      ctx.beginPath(); ctx.arc(x, y, Math.max(2, p.size * 0.32), 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'flame') {
      ctx.fillStyle = `rgba(255,${120 + Math.floor(90 * fade)},40,${0.75 * fade})`;
      ctx.beginPath(); ctx.arc(x, y, p.size * fade + 3, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'bubble') {
      ctx.strokeStyle = `rgba(170,230,255,${fade})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, p.size * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function panel(ctx, x, y, w, h, alpha = 0.97) {
  ctx.fillStyle = `rgba(24,12,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,246,232,0.35)';
  ctx.stroke();
}

function drawMinimap(ctx, x, y, w, h, state) {
  panel(ctx, x, y, w, h, 0.8);
  const pts = state.track.minimap;
  ctx.strokeStyle = 'rgba(255,246,232,0.9)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = x + 16 + p.nx * (w - 32);
    const py = y + 14 + p.ny * (h - 28);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(24,12,40,0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // The shortcut stretch in gold, start line as a white tick.
  const cutPts = pts.filter(p => p.index >= (state.track.cutStart || 0) && p.index <= (state.track.cutEnd || 0));
  if (cutPts.length > 1) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    cutPts.forEach((p, i) => {
      const px = x + 16 + p.nx * (w - 32);
      const py = y + 14 + p.ny * (h - 28);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 16 + pts[0].nx * (w - 32), y + 14 + pts[0].ny * (h - 28), 3.5, 0, Math.PI * 2);
  ctx.fill();
  for (const racer of [...state.racers].reverse()) {
    const frac = racer.z / state.track.length;
    const idx = Math.min(pts.length - 1, Math.floor(frac * pts.length));
    const p = pts[idx];
    const px = x + 16 + p.nx * (w - 32);
    const py = y + 14 + p.ny * (h - 28);
    ctx.fillStyle = racer.color;
    ctx.strokeStyle = racer.isPlayer ? '#ffffff' : 'rgba(24,12,40,0.8)';
    ctx.lineWidth = racer.isPlayer ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(px, py, racer.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

function playerCupPoints(state) {
  const me = state.racers.find(r => r.isPlayer);
  return me ? me.cupPoints : 0;
}

// Live order down the left edge: who is ahead, who is hunting you, and
// where the cup points sit. Small enough to read at a glance.
function drawPositionsTower(ctx, state) {
  const order = [...state.racers].sort((a, b) => (a.place || 8) - (b.place || 8));
  panel(ctx, 22, 134, 150, 8 * 27 + 14, 0.72);
  order.forEach((racer, i) => {
    const y = 156 + i * 27;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.3)';
      roundRect(ctx, 28, y - 12, 138, 24, 8);
      ctx.fill();
    }
    text(ctx, String(i + 1), 44, y, 18, i === 0 ? '#ffd23f' : '#fff6e8');
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(66, y, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, racer.name, 82, y, 17, racer.isPlayer ? '#ffd23f' : '#fff6e8', 'left');
  });
}

// Slingshot draft meter: who you are drafting, how full the charge is,
// and a gold SLINGSHOT callout the moment it launches.
function drawDraftMeter(ctx, width, height, state) {
  if (state.mode !== 'race') return;
  const draft = state.draft || { charge: 0 };
  const slinging = state.slingshotTimer > 0;
  if (!slinging && draft.charge < 0.04) return;
  const y = state.drift.active ? height - 288 : height - 242;
  const frac = slinging ? 1 : Math.min(1, draft.charge);
  panel(ctx, width / 2 - 190, y, 380, 48, 0.8);
  const label = slinging
    ? 'SLINGSHOT!'
    : `SLINGSHOT DRAFT · ${draft.target ? draft.target.name : ''} · ${Math.round(frac * 100)}%`;
  text(ctx, label, width / 2, y + 15, slinging ? 24 : 19, slinging || frac > 0.85 ? '#ffd23f' : '#7ef0d4');
  ctx.fillStyle = 'rgba(255,246,232,0.25)';
  roundRect(ctx, width / 2 - 160, y + 29, 320, 12, 6); ctx.fill();
  const grad = ctx.createLinearGradient(width / 2 - 160, 0, width / 2 + 160, 0);
  grad.addColorStop(0, '#17c3b2');
  grad.addColorStop(0.7, '#7ef0d4');
  grad.addColorStop(1, '#ffd23f');
  ctx.fillStyle = grad;
  if (frac > 0.01) { roundRect(ctx, width / 2 - 160, y + 29, 320 * frac, 12, 6); ctx.fill(); }
  // Chevron ticks along the bar, pointing at the launch.
  ctx.strokeStyle = 'rgba(24,12,40,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 1; i <= 3; i++) {
    const cx = width / 2 - 160 + 320 * (i / 4);
    ctx.beginPath();
    ctx.moveTo(cx - 5, y + 31);
    ctx.lineTo(cx + 3, y + 35);
    ctx.lineTo(cx - 5, y + 39);
    ctx.stroke();
  }
}

function drawHud(ctx, width, height, state, helpers) {
  const { ordinal, formatTime, items } = helpers;
  // Place and lap, top left.
  panel(ctx, 22, 20, 238, 104);
  outlinedText(ctx, ordinal(state.place), 92, 62, 58, state.place === 1 ? '#ffd23f' : '#fff6e8');
  text(ctx, 'of 8', 168, 74, 24, 'rgba(255,246,232,0.85)', 'left');
  text(ctx, `LAP ${Math.min(state.lap, 3)}/3`, 140, 108, 27, '#7ef0d4');

  // Race clock, top center.
  panel(ctx, width / 2 - 150, 20, 300, 76);
  text(ctx, formatTime(state.raceTime), width / 2, 50, 36, '#fff6e8');
  text(ctx, `BEST LAP ${formatTime(state.bestLap)}`, width / 2, 82, 19, 'rgba(255,246,232,0.8)');

  drawMinimap(ctx, width - 212, 20, 190, 150, state);
  drawPositionsTower(ctx, state);
  if (state.cup) {
    const label = `CUP RACE ${state.cup.raceIndex + 1}/3 · ${state.track.choice.name} · YOU ${playerCupPoints(state)} PTS`;
    ctx.font = '800 18px "Trebuchet MS", Arial, sans-serif';
    const w = ctx.measureText(label).width + 40;
    panel(ctx, width / 2 - w / 2, height - 44, w, 34, 0.82);
    text(ctx, label, width / 2, height - 26, 18, '#ffd23f');
  }

  // Item slot, bottom left.
  panel(ctx, 22, height - 148, 196, 126);
  text(ctx, 'ITEM', 120, height - 128, 19, 'rgba(255,246,232,0.8)');
  if (state.itemRoulette > 0) {
    const keys = Object.keys(items);
    const shown = items[keys[Math.floor(state.time * 14) % keys.length]];
    text(ctx, shown.icon, 120, height - 82, 52, '#fff6e8');
  } else if (state.item) {
    text(ctx, items[state.item].icon, 120, height - 88, 50, '#fff6e8');
    text(ctx, items[state.item].name, 120, height - 48, 20, '#ffd23f');
    text(ctx, 'SPACE to use', 120, height - 30, 15, 'rgba(255,246,232,0.75)');
  } else {
    text(ctx, '?', 120, height - 84, 46, 'rgba(255,246,232,0.4)');
    text(ctx, 'grab a gold crate', 120, height - 42, 17, 'rgba(255,246,232,0.75)');
  }

  // Speed, bottom right.
  const kmh = Math.round(state.speed / 12600 * 168);
  panel(ctx, width - 238, height - 148, 216, 126);
  outlinedText(ctx, String(kmh), width - 150, height - 92, 56, state.boostTimer > 0 ? '#ffd23f' : '#fff6e8');
  text(ctx, 'km/h', width - 70, height - 78, 22, 'rgba(255,246,232,0.85)', 'left');
  ctx.fillStyle = 'rgba(255,246,232,0.25)';
  roundRect(ctx, width - 214, height - 52, 168, 14, 7); ctx.fill();
  ctx.fillStyle = state.boostTimer > 0 ? '#ff9a3d' : '#17c3b2';
  roundRect(ctx, width - 214, height - 52, 168 * Math.min(1, state.speed / (12600 * 1.32)), 14, 7); ctx.fill();

  if (state.drift.active) {
    // Three boost tiers, each with its own colour: blue, orange, violet.
    // The bar fills to the next tier and the label says what letting go pays.
    const c = state.drift.charge;
    const tier = c >= 1.9 ? 3 : c >= 1.15 ? 2 : c >= 0.55 ? 1 : 0;
    const tierCols = ['#8d99ae', '#4cc9f0', '#ff9a3d', '#c77dff'];
    const tierNames = ['DRIFT…', 'BLUE BOOST READY', 'ORANGE BOOST READY', 'VIOLET BOOST! LET GO'];
    const frac = Math.min(1, c / 1.9);
    panel(ctx, width / 2 - 190, height - 228, 380, 48, 0.78);
    text(ctx, tierNames[tier], width / 2, height - 214, 19, tierCols[tier]);
    ctx.fillStyle = 'rgba(255,246,232,0.25)';
    roundRect(ctx, width / 2 - 160, height - 200, 320, 13, 7); ctx.fill();
    ctx.fillStyle = tierCols[tier];
    if (frac > 0.01) { roundRect(ctx, width / 2 - 160, height - 200, 320 * frac, 13, 7); ctx.fill(); }
    for (const mark of [0.55 / 1.9, 1.15 / 1.9]) {
      ctx.fillStyle = 'rgba(24,12,40,0.9)';
      ctx.fillRect(width / 2 - 160 + 320 * mark - 2, height - 202, 4, 17);
    }
  }

  drawDraftMeter(ctx, width, height, state);

  if (state.message && state.messageTimer > 0 && !state.banner) {
    ctx.font = '800 25px "Trebuchet MS", Arial, sans-serif';
    const w = ctx.measureText(state.message).width + 52;
    panel(ctx, width / 2 - w / 2, 108, w, 48, 0.9);
    text(ctx, state.message, width / 2, 133, 25, '#fff6e8');
  }

  if (state.banner) {
    outlinedText(ctx, state.banner, width / 2, 142, 64, '#ffd23f');
  }

  if (state.mode === 'countdown') {
    panel(ctx, width / 2 - 290, 128, 580, 118, 0.72);
    const lit = state.countdown > 2.6 ? 1 : state.countdown > 1.6 ? 2 : 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < lit ? '#e63b3b' : 'rgba(255,246,232,0.22)';
      ctx.beginPath();
      ctx.arc(width / 2 - 92 + i * 92, 176, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(24,12,40,0.8)';
      ctx.stroke();
    }
    text(ctx, state.rocketArmed ? 'ROCKET ARMED!' : 'ON THE GRID · throttle on the last light = rocket start', width / 2, 226, 20, state.rocketArmed ? '#ffd23f' : '#fff6e8');
  }
}

function drawButtons(ctx, width, height, state) {
  const buttons = menuButtons(width, height, state);
  buttons.forEach((b, i) => {
    const hover = state.hoverButton === i;
    const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    if (b.primary) {
      grad.addColorStop(0, hover ? '#ffb703' : '#fb8500');
      grad.addColorStop(1, hover ? '#fb8500' : '#e36414');
    } else {
      grad.addColorStop(0, hover ? 'rgba(90,50,130,0.95)' : 'rgba(52,28,84,0.92)');
      grad.addColorStop(1, 'rgba(34,16,58,0.92)');
    }
    ctx.fillStyle = grad;
    roundRect(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hover ? '#fff6e8' : 'rgba(255,246,232,0.45)';
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.primary ? 30 : 23, '#fff6e8');
  });
}

function drawStatBar(ctx, x, y, label, value) {
  text(ctx, label, x, y, 17, 'rgba(255,246,232,0.9)', 'left');
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < value ? '#ffd23f' : 'rgba(255,246,232,0.22)';
    roundRect(ctx, x + 74 + i * 24, y - 7, 19, 14, 4);
    ctx.fill();
  }
}

function drawMenu(ctx, width, height, state) {
  ctx.fillStyle = 'rgba(20,8,36,0.58)';
  ctx.fillRect(0, 0, width, height);
  outlinedText(ctx, 'SUNSET CAYENNE', width / 2, 72, 72, '#ffd23f');
  outlinedText(ctx, 'GRAND PRIX CUP', width / 2, 138, 72, '#fff6e8');
  text(ctx, 'Three circuits. Eight karts. Points every race. One trophy.', width / 2, 188, 26, '#ffe9c9');
  // The three cup circuits, left to right in race order.
  TRACK_CHOICES.forEach((choice, i) => {
    const x = width / 2 - 330 + i * 230;
    panel(ctx, x - 104, 212, 208, 74, 0.78);
    text(ctx, `RACE ${i + 1}`, x, 232, 16, '#7ef0d4');
    text(ctx, choice.short, x, 256, 19, '#fff6e8');
    text(ctx, choice.id === 'lagoon' ? 'rain · neon · esses' : choice.id === 'dusk' ? 'tight bends · violet' : 'sunset · the Cut', x, 276, 15, 'rgba(255,246,232,0.8)');
  });
  // Driver card: the kart you will actually drive, with its trade-offs.
  const driver = DRIVERS[state.driverChoice];
  panel(ctx, width / 2 - 330, 302, 660, 152, 0.85);
  drawKart(ctx, width / 2 - 218, 442, 168, { ...driver, number: 7 }, {});
  text(ctx, `${driver.name}`, width / 2 - 88, 330, 34, '#ffd23f', 'left');
  text(ctx, driver.title, width / 2 + 52, 332, 20, 'rgba(255,246,232,0.85)', 'left');
  drawStatBar(ctx, width / 2 - 88, 366, 'SPEED', driver.speed);
  drawStatBar(ctx, width / 2 + 112, 366, 'ACCEL', driver.accel);
  drawStatBar(ctx, width / 2 - 88, 398, 'DRIFT', driver.drift);
  drawStatBar(ctx, width / 2 + 112, 398, 'LUCK', driver.luck);
  text(ctx, 'Click Driver to swap. Stats change how it drives.',
    width / 2 - 88, 432, 16, 'rgba(255,246,232,0.78)', 'left');
  drawButtons(ctx, width, height, state);
  text(ctx, 'Arrows or WASD drive · Shift drifts · Space uses item · P pauses · M mutes',
    width / 2, height - 16, 18, 'rgba(255,246,232,0.9)');
  if (state.showHelp) {
    panel(ctx, width / 2 - 470, 96, 940, 404, 0.92);
    outlinedText(ctx, 'HOW TO PLAY', width / 2, 140, 40, '#ffd23f');
    const lines = [
      'Cup: three circuits, 3 laps each, points for every place. Most points lifts the trophy.',
      'You start last. Get on the throttle as the last light falls for a rocket start.',
      'Drive: Arrow keys or WASD. Brake before the hairpin.',
      'Drift: hold Shift while steering, let go for a boost.',
      'Gold crates give an item. Space uses it. Back markers draw better items.',
      'The Comet Chaser homes in on the kart ahead and spins it once.',
      'Rivals fire comets too. You get a warning, and a bubble shield pops instead.',
      'Slingshot draft: tuck in behind a rival to charge the meter,',
      'then the launch throws you past. Rivals draft you back.',
      'Sand slows you down. The golden SHORTCUT arch on each sweeper does not,',
      'and its chevron boost pads reward anyone brave enough to run wide.',
    ];
    lines.forEach((line, i) => text(ctx, line, width / 2, 186 + i * 29, 21, '#fff6e8'));
  }
}

function drawPodium(ctx, width, state) {
  // Top three karts on blocks, winner in the middle and highest.
  const order = [state.results[1], state.results[0], state.results[2]];
  const heights = [64, 104, 44];
  const labels = ['2nd', '1st', '3rd'];
  order.forEach((racer, i) => {
    if (!racer) return;
    const x = width / 2 - 470 + i * 150;
    const baseY = 402;
    ctx.fillStyle = i === 1 ? '#c9184a' : '#3a2a5e';
    roundRect(ctx, x - 62, baseY - heights[i], 124, heights[i], 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,232,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, labels[i], x, baseY - heights[i] / 2, 30, '#fff6e8');
    drawKart(ctx, x, baseY - heights[i] - 4, i === 1 ? 150 : 126, racer, { crown: i === 1 });
    text(ctx, racer.name, x, baseY + 24, 21, racer.isPlayer ? '#ffd23f' : '#fff6e8');
  });
}

function drawResults(ctx, width, height, state, helpers) {
  ctx.fillStyle = 'rgba(20,8,36,0.5)';
  ctx.fillRect(0, 0, width, height);
  const cupDone = state.cup && state.cup.done;
  const cupWinner = cupDone && state.cup.standings && state.cup.standings[0] === state.racers[0].name;
  outlinedText(ctx,
    cupDone ? (cupWinner ? '🏆 CUP CHAMPION!' : '🏆 CUP FINAL STANDINGS')
      : state.place === 1 ? '🏆 YOU WIN THE RACE!' : `FINISHED ${helpers.ordinal(state.place)}`,
    width / 2, 62, 58, state.place === 1 || cupWinner ? '#ffd23f' : '#fff6e8');
  if (state.cup) {
    text(ctx, cupDone ? 'Three circuits done. Final points decide the trophy.'
      : `Cup race ${state.cup.raceIndex + 1} of 3 done. Points so far on the right.`,
    width / 2, 104, 22, '#ffe9c9');
  }
  drawPodium(ctx, width, state);
  // Full table on the right: race order, times and cup points.
  panel(ctx, width / 2 - 40, 128, 560, 392, 0.85);
  text(ctx, state.cup ? 'RACE RESULT · CUP PTS' : 'RACE RESULT', width / 2 + 240, 152, 19, '#7ef0d4');
  state.results.forEach((racer, i) => {
    const y = 188 + i * 40;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.22)';
      roundRect(ctx, width / 2 - 20, y - 18, 520, 36, 10);
      ctx.fill();
    }
    text(ctx, helpers.ordinal(i + 1), width / 2 + 2, y, 24, i === 0 ? '#ffd23f' : '#fff6e8', 'left');
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(width / 2 + 78, y, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, racer.name, width / 2 + 104, y, 24, '#fff6e8', 'left');
    text(ctx, helpers.formatTime(racer.finishTime), width / 2 + 372, y, 23, '#7ef0d4', 'right');
    if (state.cup) text(ctx, `${racer.cupPoints} pts`, width / 2 + 492, y, 23, '#ffd23f', 'right');
  });
  text(ctx, `Your laps: ${state.lapTimes.map(t => helpers.formatTime(t)).join('   ')}`,
    width / 2 + 240, 498, 20, 'rgba(255,246,232,0.9)');
  drawButtons(ctx, width, height, state);
}

function drawPaused(ctx, width, height, state) {
  ctx.fillStyle = 'rgba(20,8,36,0.55)';
  ctx.fillRect(0, 0, width, height);
  outlinedText(ctx, 'PAUSED', width / 2, 238, 68, '#fff6e8');
  drawButtons(ctx, width, height, state);
  text(ctx, 'Arrows or WASD drive · Shift drifts · Space item · R restart',
    width / 2, height - 40, 20, 'rgba(255,246,232,0.9)');
}

function drawRain(ctx, width, height, state) {
  ctx.strokeStyle = 'rgba(190,230,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const x = ((i * 131 + state.time * 260) % (width + 80)) - 40;
    const y = ((i * 89 + state.time * 980) % (height + 60)) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 26);
  }
  ctx.stroke();
  // Wet sheen down the middle of the harbour straight.
  const sheen = ctx.createLinearGradient(0, height * 0.45, 0, height);
  sheen.addColorStop(0, 'rgba(120,220,255,0)');
  sheen.addColorStop(1, 'rgba(120,220,255,0.13)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, height * 0.45, width, height * 0.55);
}

export function drawFrame(ctx, width, height, state, helpers) {
  drawSky(ctx, width, height, state);
  drawRoad(ctx, width, height, state);
  drawDraftRings(ctx, width, height, state);
  if (state.track.choice.rain) drawRain(ctx, width, height, state);
  drawSpeedLines(ctx, width, height, state);
  drawParticles(ctx, width, height, state);
  if (state.mode !== 'finished' && state.mode !== 'menu') drawPlayerKart(ctx, width, height, state);
  // Soft vignette pulls the eye to the road.
  const vig = ctx.createRadialGradient(width / 2, height * 0.52, height * 0.42, width / 2, height * 0.52, height * 0.95);
  vig.addColorStop(0, 'rgba(10,4,20,0)');
  vig.addColorStop(1, 'rgba(10,4,20,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
  if (state.mode === 'menu') drawMenu(ctx, width, height, state);
  else if (state.mode === 'finished') { drawResults(ctx, width, height, state, helpers); }
  else if (state.mode === 'paused') { drawHud(ctx, width, height, state, helpers); drawPaused(ctx, width, height, state); }
  else drawHud(ctx, width, height, state, helpers);
}
