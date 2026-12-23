// Circuit building: segments with curves and hills, scenery, item crates,
// boost pads and the Cayenne Cut shortcut. Pure data, no drawing here.

export const SEGMENT_LENGTH = 200;
const RUMBLE = 3;

function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

export function buildTrack(choice) {
  const segments = [];
  let lastY = 0;

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      y1: lastY,
      y2: y,
      alt: Math.floor(n / RUMBLE) % 2 === 0,
      sprites: [],
      boxes: [],
      gantry: false,
      shortcut: false,
      boostPad: false,
      padUsed: false,
      fog: 0,
    });
    lastY = y;
  }

  function addRoad(enter, hold, leave, curve, dy) {
    const startY = lastY;
    const endY = startY + dy * SEGMENT_LENGTH;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) {
      addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    }
    for (let n = 0; n < hold; n++) {
      addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    }
    for (let n = 0; n < leave; n++) {
      addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
    }
  }

  // Each cup circuit drives differently, not just in different colours.
  // Cayenne is fast and flowing, Dusk is tight, Lagoon Night strings
  // harbour esses together and saves its hairpin for the last sector.
  if (choice.id === 'lagoon') {
    addRoad(25, 25, 25, 0, 0); // wet harbour straight
    addRoad(26, 26, 26, -3.0, 4);
    addRoad(26, 26, 26, 3.6, -4);
    addRoad(22, 22, 22, 0, 2);
    addRoad(34, 34, 34, 4.8, 10); // neon sweeper, shortcut apron outside
    addRoad(24, 24, 24, -2.6, -8);
    addRoad(28, 28, 28, 4.4, 6);
    addRoad(28, 28, 28, -4.4, -6); // esses by the lamps
    addRoad(24, 24, 24, 0, 0);
    addRoad(30, 30, 30, -5.6, 8); // harbour hairpin
    addRoad(30, 30, 30, 3.4, -10);
    addRoad(26, 26, 26, -4.6, 2); // final kink under the gantry lights
  } else {
    const tight = choice.id === 'dusk' ? 1.25 : 1;
    addRoad(25, 25, 25, 0, 0); // start straight, grandstands either side
    addRoad(30, 30, 30, 2.2 * tight, 8);
    addRoad(30, 30, 30, -3.4 * tight, 14);
    addRoad(25, 25, 25, 0, -10);
    addRoad(35, 35, 35, 4.6 * tight, 18); // the long cayenne sweeper
    addRoad(25, 25, 25, -2.0 * tight, -16);
    addRoad(20, 20, 20, 0, 6);
    addRoad(30, 30, 30, -5.2 * tight, 10); // hairpin by the lighthouse rocks
    addRoad(30, 30, 30, 3.0 * tight, -18);
    addRoad(25, 25, 25, 0, -4);
    addRoad(35, 35, 35, -4.2 * tight, 12);
    addRoad(30, 30, 30, 5.4 * tight, -8); // final kink before the gantry
  }
  // Close the loop flat so the last hill meets the first segment.
  const flat = 40;
  for (let n = 0; n < flat; n++) {
    addSegment(0, easeInOut(lastY, 0, n / flat));
  }

  const total = segments.length;
  const length = total * SEGMENT_LENGTH;

  // Start and finish gantry plus checkered paint.
  segments[2].gantry = true;
  segments[0].startLine = true;
  segments[1].startLine = true;

  // Item crate rows, spaced so every lap has real choices.
  const crateRows = [0.09, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9];
  for (const frac of crateRows) {
    const seg = segments[Math.floor(total * frac)];
    for (const offset of [-0.62, 0, 0.62]) {
      seg.boxes.push({ offset, taken: false, respawn: 0 });
    }
  }

  // The Cayenne Cut: a paved apron on the outside of the long sweeper.
  // Riding it skips the sand slowdown and crosses two boost pads, but it
  // runs wide, so a clean drift on the tarmac can still beat it.
  const cutStart = Math.floor(total * 0.4);
  const cutEnd = Math.floor(total * 0.5);
  for (let i = cutStart; i < cutEnd; i++) {
    segments[i].shortcut = true;
    if (i === cutStart + 4 || i === cutStart + 16 || i === cutStart + 42) segments[i].boostPad = true;
  }
  // Golden arch over the apron entry, so the shortcut reads from a long
  // way back, plus a roadside sign for anyone still deciding.
  segments[cutStart].shortcutArch = true;
  segments[cutStart - 3].sprites.push({ type: 'sign', offset: 2.05, scale: 1.35, text: 'SHORTCUT →', solid: false, width: 0.4 });
  // A crate row inside the Cut: the wide line pays in items as well as pads.
  for (const offset of [-0.62, 0, 1.42]) {
    segments[cutStart + 6].boxes.push({ offset, taken: false, respawn: 0 });
  }

  // Scenery. Deterministic pattern so every visit looks the same.
  const billboards = choice.id === 'lagoon'
    ? ['LAGOON GP', 'WET LINE', 'NEON BAY', 'COMET!', 'LAST LAP?', 'GO GO GO']
    : choice.id === 'dusk'
      ? ['DUSK LOOP', 'DRIFT!', 'VIOLET SKY', 'CHILI BOOST', 'LAP 3?', 'GO GO GO']
      : ['CAYENNE GP', 'CHILI BOOST', 'DRIFT!', 'PALM BAY', 'LAP 3?', 'GO GO GO'];
  let board = 0;
  for (let i = 6; i < total; i++) {
    const seg = segments[i];
    if (i < 70 && i % 9 === 0) {
      seg.sprites.push({ type: 'grandstand', offset: -2.6, scale: 1.5, solid: false, width: 1.2 });
      seg.sprites.push({ type: 'grandstand', offset: 2.6, scale: 1.5, solid: false, width: 1.2 });
    } else if (i % 11 === 0) {
      const side = (i / 11) % 2 === 0 ? -1 : 1;
      seg.sprites.push({ type: 'billboard', offset: side * 2.1, scale: 1.15, text: billboards[board++ % billboards.length], solid: false, width: 0.8 });
    } else if (i % 4 === 0) {
      seg.sprites.push({ type: 'palm', offset: -1.55 - ((i * 7) % 5) * 0.22, scale: 0.95 + ((i * 3) % 4) * 0.12, solid: true, width: 0.3 });
    } else if (i % 4 === 2) {
      seg.sprites.push({ type: 'palm', offset: 1.55 + ((i * 5) % 5) * 0.22, scale: 0.9 + ((i * 7) % 4) * 0.12, solid: true, width: 0.3 });
    }
    if (i % 17 === 5) seg.sprites.push({ type: 'rock', offset: -1.8, scale: 0.8, solid: true, width: 0.45 });
    if (i % 19 === 9) seg.sprites.push({ type: 'lamp', offset: 1.35, scale: 1, solid: false, width: 0.25 });
    if (i % 23 === 12) seg.sprites.push({ type: 'flags', offset: -1.45, scale: 1, solid: false, width: 0.3 });
    // Trackside furniture that sells speed at the edges: painted tire
    // stacks on corner exits, cones on the apron, bunting near the grid.
    if (Math.abs(seg.curve) > 3.2 && i % 6 === 0) {
      const outside = seg.curve > 0 ? -1 : 1;
      seg.sprites.push({ type: 'tires', offset: outside * 1.32, scale: 1, solid: true, width: 0.34 });
    }
    if (i % 13 === 4) seg.sprites.push({ type: 'cone', offset: (i % 26 === 4 ? -1 : 1) * 1.22, scale: 1, solid: false, width: 0.2 });
    if (i < 90 && i % 15 === 7) seg.sprites.push({ type: 'bunting', offset: 0, scale: 1, solid: false, width: 0.1 });
  }

  // Minimap outline: integrate the curve into a closed-ish loop, then scale.
  const points = [];
  let angle = 0;
  let mx = 0;
  let my = 0;
  for (const seg of segments) {
    angle += seg.curve * 0.0035;
    mx += Math.sin(angle) * 2;
    my -= Math.cos(angle) * 2;
    if (seg.index % 4 === 0) points.push({ x: mx, y: my, index: seg.index });
  }
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  for (const p of points) {
    p.nx = (p.x - minX) / Math.max(1, maxX - minX);
    p.ny = (p.y - minY) / Math.max(1, maxY - minY);
  }

  return { segments, length, choice, minimap: points, cutStart, cutEnd };
}
