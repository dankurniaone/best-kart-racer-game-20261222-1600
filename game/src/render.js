// All drawing: sunset sky, pseudo-3D road, karts, scenery, HUD and menus.

import { SEGMENT_LENGTH } from './track.js';
import { TRACK_CHOICES, KART_PAINTS } from './config.js';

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
      { id: 'start', label: '▶  START RACE', x: cx - 210, y: 392, w: 420, h: 62, primary: true },
      { id: 'track', label: `Track: ${TRACK_CHOICES[state.trackChoice].name}`, x: cx - 210, y: 466, w: 420, h: 46 },
      { id: 'paint', label: `Kart paint: ${KART_PAINTS[state.paintChoice].name}`, x: cx - 210, y: 522, w: 420, h: 46 },
      { id: 'help', label: state.showHelp ? 'Hide how to play' : 'How to play', x: cx - 210, y: 578, w: 420, h: 46 },
    ];
  }
  if (state.mode === 'finished') {
    return [
      { id: 'again', label: '↻  RACE AGAIN', x: cx - 190, y: 566, w: 380, h: 56, primary: true },
      { id: 'menu', label: 'Back to menu', x: cx - 190, y: 632, w: 380, h: 46 },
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

  // Low sun with a soft halo.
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

  // Clouds drift with the curves.
  ctx.fillStyle = 'rgba(255,205,190,0.75)';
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

  // Two mountain layers, the far one lighter.
  drawRidge(ctx, width, height, state.hillOffset * 0.35, height * 0.44, 118, 'rgba(110,52,128,0.8)');
  drawRidge(ctx, width, height, state.hillOffset, height * 0.5, 82, 'rgba(58,28,84,0.95)');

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
    // Paved apron on the right: the Cayenne Cut.
    polygon(ctx,
      p1.x + p1.w, p1.y, p1.x + p1.w * 1.92, p1.y,
      p2.x + p2.w * 1.92, p2.y, p2.x + p2.w, p2.y,
      seg.alt ? '#8a7f72' : '#7e7366');
    polygon(ctx,
      p1.x + p1.w * 1.86, p1.y, p1.x + p1.w * 1.98, p1.y,
      p2.x + p2.w * 1.98, p2.y, p2.x + p2.w * 1.86, p2.y, '#17c3b2');
    if (seg.boostPad) {
      ctx.fillStyle = '#ffd23f';
      const cx1 = p1.x + p1.w * 1.42;
      const cx2 = p2.x + p2.w * 1.42;
      polygon(ctx, cx1 - p1.w * 0.3, p1.y, cx1, p1.y - (p1.y - p2.y) * 0.55, cx1 + p1.w * 0.3, p1.y, cx1, p1.y - (p1.y - p2.y) * 0.18, '#ffd23f');
      ctx.fillStyle = 'rgba(255,210,63,0.0)';
      void cx2;
    }
  }

  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y,
    seg.alt ? choice.rumbleA : choice.rumbleB);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y,
    seg.alt ? choice.rumbleA : choice.rumbleB);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    seg.alt ? choice.road : choice.roadAlt);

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
    ctx.fillStyle = `rgba(255,154,92,${(1 - seg.fog) * 0.55})`;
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
    else if (sprite.type === 'lamp') drawLamp(ctx, pos.x, pos.y, size * 1150);
    else if (sprite.type === 'flags') drawFlags(ctx, pos.x, pos.y, size * 900, state.time);
    else if (sprite.type === 'sign') drawSign(ctx, pos.x, pos.y, size * 760, sprite.text);
    ctx.restore();
  }

  for (const box of seg.boxes) {
    if (box.taken) continue;
    const pos = spriteScreen(seg, box.offset, width);
    const size = pos.scale * width / 2 * 560;
    if (size < 4) continue;
    const bob = Math.sin(state.time * 3.2 + seg.index) * size * 0.08;
    drawItemCrate(ctx, pos.x, pos.y - size * 0.75 + bob, size, state.time);
  }

  if (seg.gantry) drawGantry(ctx, width, state, seg);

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
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  roundRect(ctx, -s / 2 + s * 0.08, -s / 2 + s * 0.07, s * 0.84, s * 0.3, s * 0.12);
  ctx.fill();
  text(ctx, '?', 0, s * 0.04, s * 0.72, '#5c2d05');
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
    text(ctx, 'SUNSET CAYENNE GP', (x0 + x1) / 2, bannerY + bannerH / 2, Math.min(34, bandH * 0.62), '#fff6e8');
  }
  void state;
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
  ctx.fillStyle = '#17c3b2';
  roundRect(ctx, x - w / 2, y - h * 1.6, w, h, w * 0.06);
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.025);
  ctx.strokeStyle = '#063f39';
  ctx.stroke();
  if (w > 44) text(ctx, label, x, y - h * 1.1, w * 0.3, '#063f39');
}

// One kart, drawn from behind at (cx, groundY) with body width w.
export function drawKart(ctx, cx, groundY, w, racer, opts = {}) {
  const h = w * 0.78;
  const tilt = opts.tilt || 0;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.rotate(tilt);
  // Shadow.
  ctx.fillStyle = 'rgba(20,8,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.02, w * 0.56, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boost flames.
  if (opts.flames) {
    for (const fx of [-0.22, 0.22]) {
      const flicker = 0.75 + Math.random() * 0.55;
      const grad = ctx.createLinearGradient(0, -h * 0.16, 0, h * 0.34 * flicker);
      grad.addColorStop(0, '#fff3b0');
      grad.addColorStop(0.45, '#ff9a3d');
      grad.addColorStop(1, 'rgba(230,59,59,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(w * fx - w * 0.075, -h * 0.14);
      ctx.lineTo(w * fx + w * 0.075, -h * 0.14);
      ctx.lineTo(w * fx, h * 0.36 * flicker);
      ctx.closePath(); ctx.fill();
    }
  }
  // Rear tires.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1b1b24';
    roundRect(ctx, side * w * 0.42 - w * 0.13, -h * 0.42, w * 0.26, h * 0.42, w * 0.07);
    ctx.fill();
    ctx.fillStyle = '#34343f';
    roundRect(ctx, side * w * 0.42 - w * 0.09, -h * 0.38, w * 0.18, h * 0.3, w * 0.05);
    ctx.fill();
    ctx.fillStyle = '#c9ccd6';
    ctx.beginPath(); ctx.arc(side * w * 0.42, -h * 0.16, w * 0.055, 0, Math.PI * 2); ctx.fill();
    // Front tires peek out.
    ctx.fillStyle = '#1b1b24';
    roundRect(ctx, side * w * 0.34 - w * 0.08, -h * 0.62, w * 0.16, h * 0.26, w * 0.05);
    ctx.fill();
  }
  // Body shell.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.78, 0, -h * 0.05);
  bodyGrad.addColorStop(0, racer.color);
  bodyGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, -h * 0.1);
  ctx.quadraticCurveTo(-w * 0.46, -h * 0.52, -w * 0.3, -h * 0.6);
  ctx.lineTo(w * 0.3, -h * 0.6);
  ctx.quadraticCurveTo(w * 0.46, -h * 0.52, w * 0.44, -h * 0.1);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.44, -h * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = Math.max(1.5, w * 0.016);
  ctx.strokeStyle = 'rgba(20,10,30,0.55)';
  ctx.stroke();
  // Racing stripe and side pods.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-w * 0.055, -h * 0.6, w * 0.11, h * 0.52);
  ctx.fillStyle = racer.dark;
  roundRect(ctx, -w * 0.46, -h * 0.34, w * 0.2, h * 0.18, w * 0.05); ctx.fill();
  roundRect(ctx, w * 0.26, -h * 0.34, w * 0.2, h * 0.18, w * 0.05); ctx.fill();
  // Spoiler.
  ctx.fillStyle = racer.dark;
  ctx.fillRect(-w * 0.3, -h * 0.78, w * 0.07, h * 0.2);
  ctx.fillRect(w * 0.23, -h * 0.78, w * 0.07, h * 0.2);
  roundRect(ctx, -w * 0.42, -h * 0.88, w * 0.84, h * 0.13, w * 0.04);
  ctx.fillStyle = racer.color;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(-w * 0.42, -h * 0.845, w * 0.84, h * 0.028);
  // Exhausts.
  ctx.fillStyle = '#9aa0ae';
  for (const fx of [-0.22, 0.22]) {
    ctx.beginPath(); ctx.ellipse(w * fx, -h * 0.13, w * 0.055, h * 0.045, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2b3a';
    ctx.beginPath(); ctx.ellipse(w * fx, -h * 0.13, w * 0.034, h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9aa0ae';
  }
  // Number plate.
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath(); ctx.arc(0, -h * 0.3, w * 0.115, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = racer.dark;
  ctx.lineWidth = Math.max(1.5, w * 0.02);
  ctx.stroke();
  text(ctx, String(racer.number), 0, -h * 0.295, w * 0.15, '#241433');
  // Driver: suit, arms, helmet.
  ctx.fillStyle = racer.dark;
  roundRect(ctx, -w * 0.17, -h * 0.86, w * 0.34, h * 0.3, w * 0.1);
  ctx.fill();
  ctx.strokeStyle = racer.dark;
  ctx.lineWidth = w * 0.085;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.15, -h * 0.8); ctx.lineTo(-w * 0.24, -h * 0.62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.15, -h * 0.8); ctx.lineTo(w * 0.24, -h * 0.62); ctx.stroke();
  const helmetGrad = ctx.createRadialGradient(-w * 0.05, -h * 1.06, w * 0.03, 0, -h * 0.98, w * 0.2);
  helmetGrad.addColorStop(0, '#ffffff');
  helmetGrad.addColorStop(0.35, racer.helmet);
  helmetGrad.addColorStop(1, racer.dark);
  ctx.fillStyle = helmetGrad;
  ctx.beginPath(); ctx.arc(0, -h * 0.98, w * 0.185, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,10,30,0.5)';
  ctx.lineWidth = Math.max(1.2, w * 0.014);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 1.05, w * 0.032, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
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
    drawKart(ctx, pos.x, pos.y + kartW * 0.04, kartW, racer, { tilt: spin });
    ctx.restore();
    if (kartW > 54 && dz > 0) {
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
  let tilt = 0;
  if (state.drift.active) tilt = state.drift.dir * 0.26;
  if (state.spinTimer > 0) tilt = Math.sin(state.time * 20) * 0.65;
  drawKart(ctx, width / 2 + shakeX, height - 22 - bounce + shakeY, 296, racer, {
    tilt,
    flames: state.boostTimer > 0 || state.crownTimer > 0,
    shield: state.shieldTimer > 0,
    crown: state.crownTimer > 0,
  });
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
    const charge = Math.min(1, state.drift.charge / 1.4);
    panel(ctx, width / 2 - 150, height - 224, 300, 44, 0.72);
    text(ctx, 'DRIFT', width / 2 - 128, height - 202, 19, '#fff6e8', 'left');
    ctx.fillStyle = 'rgba(255,246,232,0.25)';
    roundRect(ctx, width / 2 - 52, height - 210, 180, 16, 8); ctx.fill();
    ctx.fillStyle = charge >= 1 ? '#ffd23f' : '#ff5d8f';
    roundRect(ctx, width / 2 - 52, height - 210, 180 * charge, 16, 8); ctx.fill();
  }

  if (state.slipstream > 0.25 && state.mode === 'race') {
    outlinedText(ctx, 'SLIPSTREAM!', width / 2, height - 252, 30, '#7ef0d4');
  }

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
    panel(ctx, width / 2 - 170, 128, 340, 118, 0.72);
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
    text(ctx, 'ON THE GRID', width / 2, 226, 22, '#fff6e8');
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

function drawMenu(ctx, width, height, state) {
  ctx.fillStyle = 'rgba(20,8,36,0.34)';
  ctx.fillRect(0, 0, width, height);
  outlinedText(ctx, 'SUNSET CAYENNE', width / 2, 104, 84, '#ffd23f');
  outlinedText(ctx, 'GRAND PRIX', width / 2, 182, 84, '#fff6e8');
  text(ctx, 'Eight karts. Three laps. One sneaky cut through the palms.', width / 2, 238, 27, '#ffe9c9');
  const choice = TRACK_CHOICES[state.trackChoice];
  text(ctx, `${choice.name}  ·  ${choice.tag}`, width / 2, 276, 22, 'rgba(255,246,232,0.92)');
  // Racer chips.
  state.racers.forEach((racer, i) => {
    const x = width / 2 - 350 + i * 100;
    ctx.fillStyle = racer.color;
    ctx.strokeStyle = 'rgba(24,12,40,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, 326, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, String(racer.number), x, 327, 24, '#241433');
    text(ctx, racer.name, x, 362, 17, '#fff6e8');
  });
  drawButtons(ctx, width, height, state);
  text(ctx, 'Arrows or WASD drive · Shift drifts · Space uses item · P pauses · M mutes',
    width / 2, height - 26, 20, 'rgba(255,246,232,0.9)');
  if (state.showHelp) {
    panel(ctx, width / 2 - 430, 120, 860, 300, 0.88);
    outlinedText(ctx, 'HOW TO PLAY', width / 2, 158, 40, '#ffd23f');
    const lines = [
      'You start last. Finish first after 3 laps.',
      'Drive: Arrow keys or WASD. Brake before the hairpin.',
      'Drift: hold Shift while steering, let go for a boost.',
      'Gold crates give an item. Space uses it. Back markers draw better items.',
      'Sand slows you down. The teal Cayenne Cut on the sweeper does not,',
      'and its boost pads reward anyone brave enough to run wide.',
      'Ink spins you once. A bubble shield pops instead. The comet crown',
      'makes you fast and untouchable, and rivals bounce off you.',
    ];
    lines.forEach((line, i) => text(ctx, line, width / 2, 204 + i * 27, 22, '#fff6e8'));
  }
}

function drawResults(ctx, width, height, state, helpers) {
  ctx.fillStyle = 'rgba(20,8,36,0.45)';
  ctx.fillRect(0, 0, width, height);
  outlinedText(ctx, state.place === 1 ? '🏆 YOU WIN!' : `FINISHED ${helpers.ordinal(state.place)}`,
    width / 2, 84, 66, state.place === 1 ? '#ffd23f' : '#fff6e8');
  panel(ctx, width / 2 - 330, 128, 660, 416, 0.82);
  state.results.forEach((racer, i) => {
    const y = 168 + i * 47;
    if (racer.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.22)';
      roundRect(ctx, width / 2 - 306, y - 21, 612, 42, 12);
      ctx.fill();
    }
    text(ctx, helpers.ordinal(i + 1), width / 2 - 268, y, 27, i === 0 ? '#ffd23f' : '#fff6e8', 'left');
    ctx.fillStyle = racer.color;
    ctx.beginPath(); ctx.arc(width / 2 - 168, y, 15, 0, Math.PI * 2); ctx.fill();
    text(ctx, racer.name, width / 2 - 138, y, 27, '#fff6e8', 'left');
    text(ctx, helpers.formatTime(racer.finishTime), width / 2 + 268, y, 27, '#7ef0d4', 'right');
  });
  text(ctx, `Your laps: ${state.lapTimes.map(t => helpers.formatTime(t)).join('   ')}`,
    width / 2, 528, 21, 'rgba(255,246,232,0.9)');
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

export function drawFrame(ctx, width, height, state, helpers) {
  drawSky(ctx, width, height, state);
  drawRoad(ctx, width, height, state);
  if (state.boostTimer > 0 || state.crownTimer > 0) {
    ctx.strokeStyle = 'rgba(255,246,232,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      const y = ((i * 173 + state.time * 900) % height);
      const x = side < 0 ? 30 + (i * 37) % 150 : width - 30 - (i * 41) % 150;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - side * 26, y + 74);
      ctx.stroke();
    }
  }
  drawParticles(ctx, width, height, state);
  drawPlayerKart(ctx, width, height, state);
  if (state.mode === 'menu') drawMenu(ctx, width, height, state);
  else if (state.mode === 'finished') { drawHud(ctx, width, height, state, helpers); drawResults(ctx, width, height, state, helpers); }
  else if (state.mode === 'paused') { drawHud(ctx, width, height, state, helpers); drawPaused(ctx, width, height, state); }
  else drawHud(ctx, width, height, state, helpers);
}
