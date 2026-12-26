export type EraId = 'ancient' | 'classical' | 'discovery' | 'industrial' | 'space';

export type RoomShapeId =
  | 'dominoes'
  | 'gears'
  | 'telegraph'
  | 'dish'
  | 'skyline'
  | 'ziggurat'
  | 'calipers'
  | 'fracture'
  | 'sundial'
  | 'hourglass';

export type SandShapeId = EraId | RoomShapeId;

export interface EraLink {
  label: string;
  href: string;
}

export interface TimelineEra {
  id: EraId;
  indexLabel: string;
  yearLabel: string;
  eraLabel: string;
  monumentName: string;
  coordinates: string;
  caption: string;
  links: EraLink[];
}

export const TIMELINE_ERAS: TimelineEra[] = [
  {
    id: 'ancient',
    indexLabel: '01 / 05',
    yearLabel: '2560 BCE',
    eraLabel: 'Ancient World',
    monumentName: 'Great Pyramid & Hourglass',
    coordinates: '29.9792° N, 31.1342° E',
    caption:
      'Limestone geometry aligned to true north — measuring empires, seasons, and the first grains of recorded time.',
    links: [
      {label: 'Largest Cities', href: '/races/largest-cities'},
      {label: 'Salt Dominoes', href: '/objects/salt'},
      {label: 'Largest Empires', href: '/races/largest-empires'},
    ],
  },
  {
    id: 'classical',
    indexLabel: '02 / 05',
    yearLabel: '80 CE',
    eraLabel: 'Classical Era',
    monumentName: 'The Colosseum',
    coordinates: '41.8902° N, 12.4922° E',
    caption:
      'Volcanic-ash concrete raised four tiers of Roman arches built to hold fifty thousand spectators under canvas sails.',
    links: [
      {label: "Pliny's Vesuvius Letter", href: '/dispatches/pliny-vesuvius'},
      {label: 'Roman Concrete', href: '/objects/concrete'},
      {label: 'Largest Stadiums', href: '/races/largest-stadiums-history'},
    ],
  },
  {
    id: 'discovery',
    indexLabel: '03 / 05',
    yearLabel: '1519',
    eraLabel: 'Age of Discovery',
    monumentName: 'Celestial Astrolabe',
    coordinates: '37.3891° N, 5.9845° W',
    caption:
      'Nested brass rings mapped the ecliptic and horizon — turning starlight into latitude across uncharted oceans.',
    links: [
      {label: 'Magnetic Compass', href: '/objects/compass'},
      {label: "Magellan's Log", href: '/dispatches/magellan-pigafetta-1521'},
      {label: 'Warship Vasa Flaw', href: '/blunders/warship-vasa'},
    ],
  },
  {
    id: 'industrial',
    indexLabel: '04 / 05',
    yearLabel: '1889',
    eraLabel: 'Industrial Age',
    monumentName: 'Iron Lattice Tower',
    coordinates: '48.8584° N, 2.2945° E',
    caption:
      'Eighteen thousand wrought-iron girders curved against wind load, ushering in standardized clocks and steel skylines.',
    links: [
      {label: 'Mechanical Clock', href: '/objects/clock'},
      {label: 'Titanic Marconi Log', href: '/dispatches/titanic-marconi'},
      {label: 'Tallest Structures', href: '/races/tallest-structures'},
    ],
  },
  {
    id: 'space',
    indexLabel: '05 / 05',
    yearLabel: '1969',
    eraLabel: 'Space Age',
    monumentName: 'Saturn V & Orbits',
    coordinates: '28.5729° N, 80.6490° W',
    caption:
      'Three hundred sixty-three feet of staged thrust broke Earth’s gravity to carry three voices across a quarter-million miles.',
    links: [
      {label: 'Apollo 11 Descent', href: '/dispatches/apollo-11-landing'},
      {label: 'Orbital Launches', href: '/races/space-launches-nations'},
      {label: 'Mars Orbiter Flaw', href: '/blunders/mars-climate-orbiter'},
    ],
  },
];

export interface EraCloud {
  positions: Float32Array;
  shades: Float32Array;
}

// Deterministic Mulberry32 PRNG so every era sculpture builds identically & fast
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rotatePoint(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number
): [number, number, number] {
  // X
  let cy = Math.cos(rx);
  let sy = Math.sin(rx);
  let y1 = y * cy - z * sy;
  let z1 = y * sy + z * cy;
  let x1 = x;
  // Y
  cy = Math.cos(ry);
  sy = Math.sin(ry);
  const x2 = x1 * cy + z1 * sy;
  const z2 = -x1 * sy + z1 * cy;
  const y2 = y1;
  // Z
  cy = Math.cos(rz);
  sy = Math.sin(rz);
  return [x2 * cy - y2 * sy, x2 * sy + y2 * cy, z2];
}

function addPyramidPoints(
  pos: Float32Array,
  shades: Float32Array,
  startIdx: number,
  count: number,
  cx: number,
  baseY: number,
  cz: number,
  halfBase: number,
  height: number,
  rng: () => number
) {
  const apex: [number, number, number] = [cx, baseY + height, cz];
  const corners: [number, number, number][] = [
    [cx - halfBase, baseY, cz + halfBase], // front-left
    [cx + halfBase, baseY, cz + halfBase], // front-right
    [cx + halfBase, baseY, cz - halfBase], // back-right
    [cx - halfBase, baseY, cz - halfBase], // back-left
  ];
  // Directional warm sunlight from upper-right-front
  const faceShades = [0.76, 0.94, 0.44, 0.28];

  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const p3 = idx * 3;
    const r = rng();

    if (r < 0.26) {
      // Crisp 4 slanted ridges
      const e = Math.floor(rng() * 4);
      const t = Math.pow(rng(), 0.9);
      const c = corners[e];
      const jitter = 0.022;
      pos[p3] = c[0] + (apex[0] - c[0]) * t + (rng() - 0.5) * jitter;
      pos[p3 + 1] = c[1] + (apex[1] - c[1]) * t + (rng() - 0.5) * jitter;
      pos[p3 + 2] = c[2] + (apex[2] - c[2]) * t + (rng() - 0.5) * jitter;
      shades[idx] = 0.88 + rng() * 0.12;
    } else if (r < 0.42) {
      // Stepped horizontal stone courses
      const face = Math.floor(rng() * 4);
      const course = Math.floor(rng() * 14) / 14;
      const t = Math.min(0.98, course + (rng() - 0.5) * 0.008);
      const c0 = corners[face];
      const c1 = corners[(face + 1) % 4];
      const u = rng();
      const bx = c0[0] + (c1[0] - c0[0]) * u;
      const bz = c0[2] + (c1[2] - c0[2]) * u;
      pos[p3] = bx + (apex[0] - bx) * t + (rng() - 0.5) * 0.015;
      pos[p3 + 1] = baseY + height * t;
      pos[p3 + 2] = bz + (apex[2] - bz) * t + (rng() - 0.5) * 0.015;
      shades[idx] = Math.min(1, faceShades[face] + 0.08 + (rng() - 0.5) * 0.08);
    } else {
      // Filled triangular face
      const face = Math.floor(rng() * 4);
      const c0 = corners[face];
      const c1 = corners[(face + 1) % 4];
      let a = rng();
      let b = rng();
      if (a + b > 1) {
        a = 1 - a;
        b = 1 - b;
      }
      const c = 1 - a - b;
      pos[p3] = c0[0] * a + c1[0] * b + apex[0] * c + (rng() - 0.5) * 0.018;
      pos[p3 + 1] = c0[1] * a + c1[1] * b + apex[1] * c + (rng() - 0.5) * 0.018;
      pos[p3 + 2] = c0[2] * a + c1[2] * b + apex[2] * c + (rng() - 0.5) * 0.018;
      const hNorm = (pos[p3 + 1] - baseY) / height;
      shades[idx] = Math.max(0.15, Math.min(1, faceShades[face] * (0.85 + hNorm * 0.2) + (rng() - 0.5) * 0.14));
    }
  }
}

function buildAncient(count: number): EraCloud {
  const rng = createRng(2560);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const mainCount = Math.floor(count * 0.54);
  const subCount = Math.floor(count * 0.16);
  const hourglassCount = Math.floor(count * 0.12);
  const duneCount = count - mainCount - subCount - hourglassCount;

  // Main Great Pyramid slightly angled toward viewer
  addPyramidPoints(pos, shades, 0, mainCount, 0.22, -1.25, 0.1, 1.56, 1.98, rng);
  // Smaller companion pyramid behind-left
  addPyramidPoints(pos, shades, mainCount, subCount, -1.42, -1.25, -0.78, 0.72, 0.94, rng);

  // Hovering ethereal hourglass above the Great Pyramid apex
  let cursor = mainCount + subCount;
  for (let i = 0; i < hourglassCount; i++) {
    const idx = cursor + i;
    const p3 = idx * 3;
    const r = rng();
    if (r < 0.18) {
      // Falling golden stream of sand into apex
      const ty = rng();
      pos[p3] = 0.22 + (rng() - 0.5) * 0.04;
      pos[p3 + 1] = 0.78 + ty * 0.55;
      pos[p3 + 2] = 0.1 + (rng() - 0.5) * 0.04;
      shades[idx] = 0.92 + rng() * 0.08;
    } else if (r < 0.34) {
      // Top and bottom hourglass caps
      const top = rng() < 0.5;
      const a = rng() * Math.PI * 2;
      const rad = 0.34 + (rng() - 0.5) * 0.03;
      pos[p3] = 0.22 + Math.cos(a) * rad;
      pos[p3 + 1] = top ? 1.72 : 0.92;
      pos[p3 + 2] = 0.1 + Math.sin(a) * rad;
      shades[idx] = 0.85 + rng() * 0.15;
    } else {
      // Double cone glass bulbs
      const v = (rng() - 0.5) * 2; // -1..1
      const yOff = v * 0.39;
      const rad = 0.035 + Math.pow(Math.abs(v), 0.75) * 0.3;
      const a = rng() * Math.PI * 2;
      pos[p3] = 0.22 + Math.cos(a) * rad + (rng() - 0.5) * 0.02;
      pos[p3 + 1] = 1.32 + yOff;
      pos[p3 + 2] = 0.1 + Math.sin(a) * rad + (rng() - 0.5) * 0.02;
      shades[idx] = 0.65 + (Math.cos(a) * 0.15) + rng() * 0.2;
    }
  }

  // Sweeping desert floor plane
  cursor += hourglassCount;
  for (let i = 0; i < duneCount; i++) {
    const idx = cursor + i;
    const p3 = idx * 3;
    const a = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.55) * 2.55;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad * 0.82;
    const dune = Math.sin(x * 1.45 + z * 0.7) * 0.065 + Math.cos(z * 2.1 - x * 0.5) * 0.035;
    pos[p3] = x;
    pos[p3 + 1] = -1.27 + dune;
    pos[p3 + 2] = z;
    shades[idx] = 0.18 + (1 - rad / 2.65) * 0.36 + rng() * 0.1;
  }

  return {positions: pos, shades};
}

function buildClassical(count: number): EraCloud {
  const rng = createRng(80);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const rx = 2.02;
  const rz = 1.54;
  const baseY = -1.08;
  const fullH = 1.88;
  const archesPerTier = 30;

  let i = 0;
  let guard = 0;
  while (i < count && guard < count * 8) {
    guard++;
    const p3 = i * 3;
    const pick = rng();

    if (pick < 0.74) {
      // Outer elliptical facade with 3 carved arcade tiers + ruined stepped side
      const theta = rng() * Math.PI * 2;
      // Stepped ruined profile on the right-back quadrant
      const ruinWave = Math.sin(theta - 0.55);
      let maxH = fullH;
      if (ruinWave > 0.35) {
        const drop = (ruinWave - 0.35) / 0.65;
        maxH = fullH * (0.58 + (1 - drop) * 0.25);
        // Quantize to tier steps for authentic Roman silhouette
        maxH = maxH > fullH * 0.75 ? fullH * 0.77 : fullH * 0.56;
      }

      const yNorm = rng();
      const y = baseY + yNorm * maxH;
      const tier = yNorm * 4.0; // 0..3 open arches, 3..4 solid attic

      if (tier < 3.0) {
        const localY = tier - Math.floor(tier);
        const phase = (theta / (Math.PI * 2)) * archesPerTier;
        const localX = phase - Math.floor(phase); // 0..1 inside bay
        // Skip arch cutout void
        const dx = (localX - 0.5) / 0.31;
        const dy = (localY - 0.44) / 0.34;
        const inLowerVoid = localY < 0.44 && Math.abs(localX - 0.5) < 0.31;
        const inUpperArch = localY >= 0.44 && dx * dx + dy * dy < 1.0;
        if ((inLowerVoid || inUpperArch) && rng() < 0.92) {
          continue;
        }
      } else {
        // Solid attic with subtle cornice bands + small upper windows
        const localY = tier - 3.0;
        const phase = (theta / (Math.PI * 2)) * archesPerTier;
        const localX = phase - Math.floor(phase);
        if (localY > 0.3 && localY < 0.62 && Math.abs(localX - 0.5) < 0.14 && rng() < 0.85) {
          continue;
        }
      }

      const isCornice = Math.abs(tier - Math.round(tier)) < 0.08;
      const bulge = isCornice ? 1.03 : 1.0;
      const radialThick = (rng() - 0.5) * (isCornice ? 0.1 : 0.06);
      const x = Math.cos(theta) * (rx * bulge + radialThick);
      const z = Math.sin(theta) * (rz * bulge + radialThick);
      const [px, py, pz] = rotatePoint(x, y, z, 0.18, -0.25, 0);
      pos[p3] = px;
      pos[p3 + 1] = py;
      pos[p3 + 2] = pz;

      const light = 0.42 + 0.48 * Math.max(0, Math.cos(theta - 0.9));
      shades[i] = Math.min(1, light + (isCornice ? 0.18 : 0) + (rng() - 0.5) * 0.1);
      i++;
    } else if (pick < 0.9) {
      // Inner stepped amphitheater seating tiers
      const theta = rng() * Math.PI * 2;
      const step = Math.floor(rng() * 6) / 5; // 0..1 from arena edge to outer wall
      const innerScale = 0.48 + step * 0.44;
      const x = Math.cos(theta) * rx * innerScale;
      const z = Math.sin(theta) * rz * innerScale;
      const y = baseY + 0.08 + step * 0.85 + (rng() - 0.5) * 0.025;
      const [px, py, pz] = rotatePoint(x, y, z, 0.18, -0.25, 0);
      pos[p3] = px;
      pos[p3 + 1] = py;
      pos[p3 + 2] = pz;
      shades[i] = 0.28 + step * 0.34 + rng() * 0.1;
      i++;
    } else {
      // Arena floor & subtle hypogeum cross walls
      const theta = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * 0.46;
      const x = Math.cos(theta) * rx * rad;
      const z = Math.sin(theta) * rz * rad;
      const y = baseY + 0.04 + (rng() - 0.5) * 0.02;
      const [px, py, pz] = rotatePoint(x, y, z, 0.18, -0.25, 0);
      pos[p3] = px;
      pos[p3 + 1] = py;
      pos[p3 + 2] = pz;
      shades[i] = 0.46 + (1 - rad) * 0.22 + (rng() - 0.5) * 0.08;
      i++;
    }
  }

  return {positions: pos, shades};
}

function buildDiscovery(count: number): EraCloud {
  const rng = createRng(1519);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const sampleRing = (
    idx: number,
    radius: number,
    bandWidth: number,
    thick: number,
    rx: number,
    ry: number,
    rz: number,
    shadeBase: number,
    addTicks: boolean
  ) => {
    const a = rng() * Math.PI * 2;
    const isTick = addTicks && Math.abs((a / (Math.PI * 2)) * 36 - Math.round((a / (Math.PI * 2)) * 36)) < 0.08;
    const r = radius + (rng() - 0.5) * (isTick ? thick * 2.1 : thick);
    const y = (rng() - 0.5) * (isTick ? bandWidth * 1.4 : bandWidth);
    const [x1, y1, z1] = rotatePoint(Math.cos(a) * r, y, Math.sin(a) * r, rx, ry, rz);
    pos[idx * 3] = x1;
    pos[idx * 3 + 1] = y1 + 0.05;
    pos[idx * 3 + 2] = z1;
    shades[idx] = Math.min(1, shadeBase + (isTick ? 0.25 : 0) + (rng() - 0.5) * 0.12);
  };

  for (let i = 0; i < count; i++) {
    const p = i / count;
    if (p < 0.22) {
      // Outer meridian ring (vertical)
      sampleRing(i, 1.56, 0.12, 0.075, Math.PI / 2, 0.2, 0, 0.82, true);
    } else if (p < 0.4) {
      // Equatorial horizon ring
      sampleRing(i, 1.46, 0.1, 0.06, 0.12, 0, 0, 0.72, true);
    } else if (p < 0.58) {
      // Broad tilted ecliptic band (23.5 deg)
      sampleRing(i, 1.34, 0.22, 0.045, 0.45, 0.3, 0.32, 0.88, true);
    } else if (p < 0.72) {
      // Inner colure ring
      sampleRing(i, 1.12, 0.07, 0.04, Math.PI / 2, 1.18, 0.1, 0.56, false);
    } else if (p < 0.82) {
      // Diagonal alidade sighting rule & polar axis rod
      const isAxis = rng() < 0.5;
      const t = (rng() - 0.5) * 3.3;
      if (isAxis) {
        const [x, y, z] = rotatePoint((rng() - 0.5) * 0.035, t, (rng() - 0.5) * 0.035, 0.2, 0.15, -0.41);
        pos[i * 3] = x;
        pos[i * 3 + 1] = y + 0.05;
        pos[i * 3 + 2] = z;
        shades[i] = 0.84 + rng() * 0.14;
      } else {
        const [x, y, z] = rotatePoint(t * 0.9, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.04, 0.12, 0.25, 0.58);
        pos[i * 3] = x;
        pos[i * 3 + 1] = y + 0.05;
        pos[i * 3 + 2] = z;
        shades[i] = 0.9 + rng() * 0.1;
      }
    } else if (p < 0.92) {
      // Central 8-point mariner's compass rose & small globe core
      if (rng() < 0.45) {
        const u = rng();
        const v = rng();
        const theta = u * 2 * Math.PI;
        const phi = Math.acos(2 * v - 1);
        const rad = 0.24 + (rng() - 0.5) * 0.015;
        pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = 0.05 + rad * Math.cos(phi);
        pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
        shades[i] = 0.5 + 0.4 * Math.sin(phi) * Math.cos(theta - 0.6);
      } else {
        const arm = Math.floor(rng() * 8);
        const angle = (arm * Math.PI) / 4;
        const major = arm % 2 === 0;
        const len = major ? 0.95 : 0.62;
        const d = rng() * len;
        const halfW = (1 - d / len) * (major ? 0.13 : 0.09);
        const perp = (rng() - 0.5) * 2 * halfW;
        const x = Math.cos(angle) * d - Math.sin(angle) * perp;
        const z = Math.sin(angle) * d + Math.cos(angle) * perp;
        const [rx1, ry1, rz1] = rotatePoint(x, (rng() - 0.5) * 0.025, z, 0.22, 0.1, 0.1);
        pos[i * 3] = rx1;
        pos[i * 3 + 1] = ry1 + 0.05;
        pos[i * 3 + 2] = rz1;
        shades[i] = major ? 0.94 : 0.68;
      }
    } else {
      // Orbiting celestial star dust
      const u = rng();
      const v = rng();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const rad = 1.72 + rng() * 0.58;
      pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = 0.05 + rad * Math.cos(phi) * 0.8;
      pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      shades[i] = 0.42 + rng() * 0.45;
    }
  }

  return {positions: pos, shades};
}

function buildIndustrial(count: number): EraCloud {
  const rng = createRng(1889);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const baseY = -1.52;
  const height = 3.16; // top ~ 1.64
  const widthAt = (t: number) => 0.065 + 0.98 * Math.pow(1 - t, 2.35);
  const legSigns: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;

    if (p < 0.36) {
      // 4 hyperbolic Eiffel corner spine piers
      const leg = Math.floor(rng() * 4);
      const t = Math.pow(rng(), 0.86);
      const w = widthAt(t);
      const thick = 0.07 + (1 - t) * 0.14;
      const sx = legSigns[leg][0];
      const sz = legSigns[leg][1];
      pos[p3] = sx * (w + (rng() - 0.5) * thick);
      pos[p3 + 1] = baseY + t * height;
      pos[p3 + 2] = sz * (w + (rng() - 0.5) * thick);
      shades[i] = 0.52 + (sx > 0 ? 0.25 : 0) + t * 0.18 + (rng() - 0.5) * 0.1;
    } else if (p < 0.62) {
      // Open iron lattice cross-braces between adjacent legs
      const side = Math.floor(rng() * 4);
      const t = 0.19 + Math.pow(rng(), 1.05) * 0.72;
      const w = widthAt(t);
      const c0 = legSigns[side];
      const c1 = legSigns[(side + 1) % 4];
      const bandPhase = (t * 22) % 1;
      const u = rng() < 0.5 ? bandPhase : 1 - bandPhase;
      pos[p3] = (c0[0] + (c1[0] - c0[0]) * u) * w + (rng() - 0.5) * 0.03;
      pos[p3 + 1] = baseY + t * height + (rng() - 0.5) * 0.02;
      pos[p3 + 2] = (c0[1] + (c1[1] - c0[1]) * u) * w + (rng() - 0.5) * 0.03;
      shades[i] = 0.45 + rng() * 0.32;
    } else if (p < 0.74) {
      // 4 graceful semicircular base arches beneath deck 1
      const side = Math.floor(rng() * 4);
      const a = rng() * Math.PI;
      const c0 = legSigns[side];
      const c1 = legSigns[(side + 1) % 4];
      const spanW = widthAt(0.08) * 0.74;
      const u = 0.5 + Math.cos(a) * 0.5;
      const archY = baseY + Math.sin(a) * 0.56;
      const archThick = (rng() - 0.5) * 0.055;
      const bx = (c0[0] + (c1[0] - c0[0]) * u) * (spanW + 0.12);
      const bz = (c0[1] + (c1[1] - c0[1]) * u) * (spanW + 0.12);
      pos[p3] = bx;
      pos[p3 + 1] = archY + archThick;
      pos[p3 + 2] = bz;
      shades[i] = 0.8 + rng() * 0.18;
    } else if (p < 0.86) {
      // 3 crisp observation decks + top spire
      const pick = rng();
      if (pick < 0.18) {
        // Spire needle
        const st = rng();
        pos[p3] = (rng() - 0.5) * 0.035;
        pos[p3 + 1] = baseY + height + st * 0.38;
        pos[p3 + 2] = (rng() - 0.5) * 0.035;
        shades[i] = 0.94 + rng() * 0.06;
      } else {
        const deckT = pick < 0.56 ? 0.2 : pick < 0.84 ? 0.44 : 0.85;
        const dw = widthAt(deckT) * 1.12;
        const edge = Math.floor(rng() * 4);
        const u = (rng() - 0.5) * 2;
        const thick = (rng() - 0.5) * 0.08;
        if (edge === 0) {
          pos[p3] = u * dw;
          pos[p3 + 2] = dw + thick;
        } else if (edge === 1) {
          pos[p3] = u * dw;
          pos[p3 + 2] = -dw + thick;
        } else if (edge === 2) {
          pos[p3] = dw + thick;
          pos[p3 + 2] = u * dw;
        } else {
          pos[p3] = -dw + thick;
          pos[p3 + 2] = u * dw;
        }
        pos[p3 + 1] = baseY + deckT * height + (rng() - 0.5) * 0.055;
        shades[i] = 0.88 + rng() * 0.12;
      }
    } else {
      // Subtle clockwork gear ring around the base ground plane
      const a = rng() * Math.PI * 2;
      const tooth = Math.sin(a * 24) > 0.2 ? 0.12 : 0;
      const r = 1.44 + (rng() - 0.5) * 0.14 + tooth;
      pos[p3] = Math.cos(a) * r;
      pos[p3 + 1] = baseY - 0.01 + (rng() - 0.5) * 0.02;
      pos[p3 + 2] = Math.sin(a) * r;
      shades[i] = 0.34 + (tooth > 0 ? 0.22 : 0) + rng() * 0.12;
    }
  }

  return {positions: pos, shades};
}

function buildSpace(count: number): EraCloud {
  const rng = createRng(1969);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const tiltX = 0.14;
  const tiltY = 0.1;
  const tiltZ = -0.22; // heroic launch diagonal

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;

    if (p < 0.5) {
      // Saturn V multi-stage rocket body
      const h = rng(); // 0..1 bottom to top
      const yLocal = -1.42 + h * 3.05;
      let rad = 0.31;
      if (h < 0.06) {
        // 5 F-1 engine bells flare
        rad = 0.22 + (0.06 - h) * 1.4;
      } else if (h < 0.44) {
        rad = 0.31;
      } else if (h < 0.62) {
        rad = 0.3;
      } else if (h < 0.67) {
        rad = 0.3 - ((h - 0.62) / 0.05) * 0.095;
      } else if (h < 0.84) {
        rad = 0.205;
      } else if (h < 0.92) {
        // Apollo CSM conical capsule
        rad = 0.205 * (1 - ((h - 0.84) / 0.08) * 0.82);
      } else {
        // Launch escape tower needle
        rad = 0.025;
      }

      const a = rng() * Math.PI * 2;
      const xLocal = Math.cos(a) * rad + (rng() - 0.5) * 0.014;
      const zLocal = Math.sin(a) * rad + (rng() - 0.5) * 0.014;
      const [x, y, z] = rotatePoint(xLocal, yLocal, zLocal, tiltX, tiltY, tiltZ);
      pos[p3] = x - 0.22;
      pos[p3 + 1] = y;
      pos[p3 + 2] = z;

      // Iconic black-and-white roll pattern contrast bands
      const isDarkBand = (h > 0.16 && h < 0.26 && Math.sin(a * 2) > 0) || (h > 0.42 && h < 0.47) || (h > 0.62 && h < 0.66);
      const sun = 0.5 + 0.5 * Math.cos(a - 0.8);
      shades[i] = isDarkBand ? 0.22 + sun * 0.18 : 0.62 + sun * 0.36;
    } else if (p < 0.59) {
      // 4 swept stabilizing fins at rocket base
      const fin = Math.floor(rng() * 4);
      const a = fin * (Math.PI / 2) + Math.PI / 4;
      const u = rng(); // outward
      const v = rng() * (1 - u * 0.72); // height tapered
      const r = 0.3 + u * 0.38;
      const yLocal = -1.24 + v * 0.44;
      const [x, y, z] = rotatePoint(Math.cos(a) * r, yLocal, Math.sin(a) * r, tiltX, tiltY, tiltZ);
      pos[p3] = x - 0.22;
      pos[p3 + 1] = y;
      pos[p3 + 2] = z;
      shades[i] = 0.8 + rng() * 0.18;
    } else if (p < 0.76) {
      // Two intersecting tilted 3D orbital trajectory rings
      const second = rng() < 0.5;
      const a = rng() * Math.PI * 2;
      const rx = second ? 2.1 : 1.85;
      const rz = second ? 1.05 : 1.28;
      const xRaw = Math.cos(a) * rx + (rng() - 0.5) * 0.04;
      const zRaw = Math.sin(a) * rz + (rng() - 0.5) * 0.04;
      const [x, y, z] = rotatePoint(
        xRaw,
        (rng() - 0.5) * 0.03,
        zRaw,
        second ? 0.55 : -0.45,
        0.2,
        second ? -0.35 : 0.52
      );
      pos[p3] = x;
      pos[p3 + 1] = y + 0.02;
      pos[p3 + 2] = z;
      shades[i] = 0.7 + rng() * 0.26;
    } else if (p < 0.9) {
      // Cratered Moon sphere upper-right
      const u = rng();
      const v = rng();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const r = 0.42;
      const mx = r * Math.sin(phi) * Math.cos(theta);
      const my = r * Math.cos(phi);
      const mz = r * Math.sin(phi) * Math.sin(theta);
      pos[p3] = 1.42 + mx;
      pos[p3 + 1] = 0.88 + my;
      pos[p3 + 2] = -0.3 + mz;
      const crescent = Math.max(0.18, (mx / r) * 0.55 + (my / r) * 0.35 + 0.45);
      const crater = Math.sin(mx * 18) * Math.cos(my * 16) > 0.7 ? -0.18 : 0;
      shades[i] = Math.max(0.12, Math.min(1, crescent + crater + (rng() - 0.5) * 0.08));
    } else {
      // Gentle launch exhaust sand plume below engines
      const t = rng();
      const spread = 0.14 + t * 0.95;
      const a = rng() * Math.PI * 2;
      const [x, y, z] = rotatePoint(
        Math.cos(a) * spread * rng(),
        -1.44 - t * 0.55,
        Math.sin(a) * spread * rng(),
        tiltX,
        tiltY,
        tiltZ
      );
      pos[p3] = x - 0.22;
      pos[p3 + 1] = y;
      pos[p3 + 2] = z;
      shades[i] = 0.92 - t * 0.52 + rng() * 0.08;
    }
  }

  return {positions: pos, shades};
}

function buildDominoes(count: number): EraCloud {
  const rng = createRng(1001);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const tiles = [
    {x: -1.62, angle: 0.0},
    {x: -0.82, angle: -0.24},
    {x: -0.02, angle: -0.52},
    {x: 0.78, angle: -0.84},
    {x: 1.56, angle: -1.16},
  ];
  const tileW = 0.22; // thickness along X
  const tileH = 1.65;
  const tileD = 0.88; // depth along Z
  const baseY = -0.95;

  const perTile = Math.floor(count / tiles.length);
  let idx = 0;

  for (let t = 0; t < tiles.length; t++) {
    const tile = tiles[t];
    const limit = t === tiles.length - 1 ? count - idx : perTile;
    for (let i = 0; i < limit; i++) {
      const r = rng();
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let shade = 0.45;

      if (r < 0.28) {
        // Crisp 12 bounding edges
        const edge = Math.floor(rng() * 12);
        const u = rng();
        if (edge < 4) {
          lx = edge % 2 === 0 ? -tileW / 2 : tileW / 2;
          lz = edge < 2 ? -tileD / 2 : tileD / 2;
          ly = u * tileH;
        } else if (edge < 8) {
          lx = edge % 2 === 0 ? -tileW / 2 : tileW / 2;
          ly = edge < 6 ? 0 : tileH;
          lz = (u - 0.5) * tileD;
        } else {
          lz = edge % 2 === 0 ? -tileD / 2 : tileD / 2;
          ly = edge < 10 ? 0 : tileH;
          lx = (u - 0.5) * tileW;
        }
        shade = 0.88;
      } else if (r < 0.36) {
        // Center divider bar across faces
        lx = rng() < 0.5 ? -tileW / 2 - 0.01 : tileW / 2 + 0.01;
        ly = tileH * 0.5 + (rng() - 0.5) * 0.04;
        lz = (rng() - 0.5) * tileD * 0.86;
        shade = 0.92;
      } else if (r < 0.46) {
        // Recessed domino pips on front/back faces
        const faceSign = rng() < 0.5 ? 1 : -1;
        const pipIdx = Math.floor(rng() * 4);
        const pxZ = (pipIdx % 2 === 0 ? -0.18 : 0.18);
        const pyY = pipIdx < 2 ? tileH * 0.74 : tileH * 0.26;
        const a = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * 0.075;
        lx = faceSign * (tileW / 2 + 0.015);
        ly = pyY + Math.sin(a) * rad;
        lz = pxZ + Math.cos(a) * rad;
        shade = 0.12; // deep espresso pip
      } else {
        // Slab faces
        const face = Math.floor(rng() * 6);
        if (face < 2) {
          lx = face === 0 ? -tileW / 2 : tileW / 2;
          ly = rng() * tileH;
          lz = (rng() - 0.5) * tileD;
          shade = face === 0 ? 0.36 : 0.68;
        } else if (face < 4) {
          lx = (rng() - 0.5) * tileW;
          ly = rng() * tileH;
          lz = face === 2 ? -tileD / 2 : tileD / 2;
          shade = face === 2 ? 0.24 : 0.58;
        } else {
          lx = (rng() - 0.5) * tileW;
          ly = face === 4 ? 0 : tileH;
          lz = (rng() - 0.5) * tileD;
          shade = face === 4 ? 0.18 : 0.82;
        }
      }

      // Tip domino around its bottom-right pivot edge
      const px0 = lx - tileW / 2;
      const py0 = ly;
      const c = Math.cos(tile.angle);
      const s = Math.sin(tile.angle);
      const rx = px0 * c - py0 * s + tileW / 2;
      const ry = px0 * s + py0 * c;

      const [wx, wy, wz] = rotatePoint(tile.x + rx, baseY + ry, lz, 0.08, -0.28, 0);
      pos[idx * 3] = wx;
      pos[idx * 3 + 1] = wy;
      pos[idx * 3 + 2] = wz;
      shades[idx] = Math.max(0.05, Math.min(1, shade + (rng() - 0.5) * 0.1));
      idx++;
    }
  }
  return {positions: pos, shades};
}

function addGearPoints(
  pos: Float32Array,
  shades: Float32Array,
  startIdx: number,
  count: number,
  cx: number,
  cy: number,
  cz: number,
  outerR: number,
  innerR: number,
  teeth: number,
  thick: number,
  rng: () => number
) {
  for (let i = 0; i < count; i++) {
    const idx = startIdx + i;
    const p3 = idx * 3;
    const r = rng();
    const a = rng() * Math.PI * 2;
    const toothPhase = Math.sin(a * teeth);
    const toothBump = toothPhase > 0.15 ? outerR * 0.15 : 0;

    if (r < 0.56) {
      // Toothed outer rim
      const rad = outerR * (0.86 + rng() * 0.12) + toothBump;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      const z = (rng() - 0.5) * thick;
      const [wx, wy, wz] = rotatePoint(cx + x, cy + y, cz + z, 0.15, -0.22, 0.04);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[idx] = toothBump > 0 ? 0.78 + (rng() - 0.5) * 0.16 : 0.34 + rng() * 0.25;
    } else if (r < 0.82) {
      // Spokes (5 radial bars)
      const spoke = Math.floor(rng() * 5);
      const sa = (spoke * Math.PI * 2) / 5 + (rng() - 0.5) * 0.16;
      const rad = innerR + rng() * (outerR * 0.86 - innerR);
      const z = (rng() - 0.5) * thick * 0.72;
      const [wx, wy, wz] = rotatePoint(cx + Math.cos(sa) * rad, cy + Math.sin(sa) * rad, cz + z, 0.15, -0.22, 0.04);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[idx] = 0.42 + rng() * 0.25;
    } else {
      // Central axle hub ring
      const rad = innerR * (0.65 + rng() * 0.35);
      const z = (rng() - 0.5) * thick * 1.35;
      const [wx, wy, wz] = rotatePoint(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, cz + z, 0.15, -0.22, 0.04);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[idx] = 0.84 + (rng() - 0.5) * 0.14;
    }
  }
}

function buildGears(count: number): EraCloud {
  const rng = createRng(1002);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const c1 = Math.floor(count * 0.48);
  const c2 = Math.floor(count * 0.28);
  const c3 = count - c1 - c2;

  addGearPoints(pos, shades, 0, c1, -0.32, -0.05, 0.0, 1.05, 0.28, 16, 0.2, rng);
  addGearPoints(pos, shades, c1, c2, 1.15, 0.68, -0.18, 0.68, 0.2, 11, 0.18, rng);
  addGearPoints(pos, shades, c1 + c2, c3, 0.88, -0.92, 0.16, 0.54, 0.16, 9, 0.16, rng);

  return {positions: pos, shades};
}

function buildTelegraph(count: number): EraCloud {
  const rng = createRng(2001);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.24) {
      // Heavy rectangular wooden telegraph base
      const lx = -1.1 + (rng() - 0.5) * 1.45;
      const ly = -0.82 + (rng() - 0.5) * 0.22;
      const lz = (rng() - 0.5) * 0.78;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, 0.16, -0.22, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.22 + (ly > -0.76 ? 0.26 : 0) + rng() * 0.14;
    } else if (p < 0.44) {
      // Pivoted brass lever arm & circular thumb knob
      if (rng() < 0.34) {
        const u = rng();
        const v = rng();
        const th = u * Math.PI * 2;
        const ph = Math.acos(2 * v - 1);
        const rx = 0.2;
        const ry = 0.11;
        const [wx, wy, wz] = rotatePoint(
          -1.62 + rx * Math.sin(ph) * Math.cos(th),
          -0.25 + ry * Math.cos(ph),
          rx * Math.sin(ph) * Math.sin(th),
          0.16,
          -0.22,
          0
        );
        pos[p3] = wx;
        pos[p3 + 1] = wy;
        pos[p3 + 2] = wz;
        shades[i] = 0.65 + rng() * 0.25;
      } else {
        const t = rng();
        const lx = -1.62 + t * 1.2;
        const ly = -0.28 - t * 0.16 + (rng() - 0.5) * 0.09;
        const lz = (rng() - 0.5) * 0.12;
        const [wx, wy, wz] = rotatePoint(lx, ly, lz, 0.16, -0.22, 0);
        pos[p3] = wx;
        pos[p3 + 1] = wy;
        pos[p3 + 2] = wz;
        shades[i] = 0.8 + (rng() - 0.5) * 0.16;
      }
    } else if (p < 0.54) {
      // Brass fulcrum post & contact anvil
      const postX = rng() < 0.5 ? -0.92 : -1.52;
      const ly = -0.72 + rng() * 0.38;
      const a = rng() * Math.PI * 2;
      const rad = 0.09;
      const [wx, wy, wz] = rotatePoint(postX + Math.cos(a) * rad, ly, Math.sin(a) * rad, 0.16, -0.22, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.72 + rng() * 0.2;
    } else {
      // 4 expanding 3D concentric radio wave arcs sweeping rightward
      const waveIdx = Math.floor(rng() * 4);
      const rad = 0.65 + waveIdx * 0.54;
      const a = (rng() - 0.5) * 1.55; // centered pointing +X
      const phi = (rng() - 0.5) * 0.55;
      const ox = -0.3 + Math.cos(a) * rad;
      const oy = -0.2 + Math.sin(a) * rad * 0.88;
      const oz = Math.sin(phi) * 0.26 * (waveIdx + 1) * 0.35;
      const [wx, wy, wz] = rotatePoint(ox, oy, oz, 0.12, -0.18, 0.06);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.25 + (waveIdx / 3) * 0.65 + (rng() - 0.5) * 0.08;
    }
  }
  return {positions: pos, shades};
}

function buildDish(count: number): EraCloud {
  const rng = createRng(2002);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const tiltX = -0.45;
  const tiltZ = -0.38;

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.54) {
      // Parabolic dish reflector bowl + crisp rim
      const isRim = rng() < 0.22;
      const r = isRim ? 1.38 + (rng() - 0.5) * 0.04 : Math.sqrt(rng()) * 1.38;
      const a = rng() * Math.PI * 2;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const ly = r * r * 0.34 - 0.35;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, tiltX, -0.18, tiltZ);
      pos[p3] = wx - 0.12;
      pos[p3 + 1] = wy + 0.12;
      pos[p3 + 2] = wz;
      shades[i] = isRim ? 0.9 : 0.22 + (r / 1.38) * 0.45 + Math.cos(a - 0.8) * 0.12;
    } else if (p < 0.68) {
      // 3 tripod struts converging to focal feed horn
      const leg = Math.floor(rng() * 3);
      const a = (leg * Math.PI * 2) / 3 + 0.4;
      const t = rng();
      const sr = (1 - t) * 1.15;
      const lx = Math.cos(a) * sr;
      const lz = Math.sin(a) * sr;
      const ly = (1 - t) * (1.15 * 1.15 * 0.34 - 0.35) + t * 0.88;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, tiltX, -0.18, tiltZ);
      pos[p3] = wx - 0.12;
      pos[p3 + 1] = wy + 0.12;
      pos[p3 + 2] = wz;
      shades[i] = 0.78 + rng() * 0.18;
    } else if (p < 0.82) {
      // Pedestal mount below dish
      const h = rng();
      const a = rng() * Math.PI * 2;
      const rad = 0.2 + (1 - h) * 0.42;
      pos[p3] = -0.3 + Math.cos(a) * rad;
      pos[p3 + 1] = -1.32 + h * 0.88;
      pos[p3 + 2] = Math.sin(a) * rad;
      shades[i] = 0.28 + (1 - h) * 0.2;
    } else {
      // Outgoing deep-space signal rings
      const ring = Math.floor(rng() * 3);
      const a = rng() * Math.PI * 2;
      const rad = 0.24 + ring * 0.32;
      const ly = 0.96 + ring * 0.36;
      const [wx, wy, wz] = rotatePoint(Math.cos(a) * rad, ly, Math.sin(a) * rad, tiltX, -0.18, tiltZ);
      pos[p3] = wx - 0.12;
      pos[p3 + 1] = wy + 0.12;
      pos[p3 + 2] = wz;
      shades[i] = 0.86 - ring * 0.14;
    }
  }
  return {positions: pos, shades};
}

function buildSkyline(count: number): EraCloud {
  const rng = createRng(3001);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const bars = [
    {x: -1.62, h: 0.65, w: 0.44},
    {x: -0.82, h: 1.05, w: 0.46},
    {x: 0.0, h: 1.56, w: 0.48},
    {x: 0.82, h: 2.15, w: 0.5},
    {x: 1.62, h: 2.68, w: 0.52},
  ];
  const baseY = -1.25;

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.84) {
      const bIdx = Math.min(4, Math.floor(rng() * 5));
      const b = bars[bIdx];
      const hw = b.w / 2;
      const edge = rng() < 0.32;
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let shade = 0.32 + bIdx * 0.11;

      if (edge) {
        const e = Math.floor(rng() * 4);
        lx = b.x + (e % 2 === 0 ? -hw : hw);
        lz = e < 2 ? -hw : hw;
        ly = baseY + rng() * b.h;
        shade = 0.86;
      } else {
        const face = Math.floor(rng() * 5);
        if (face < 2) {
          lx = b.x + (rng() - 0.5) * b.w;
          ly = baseY + rng() * b.h;
          lz = face === 0 ? hw : -hw;
          shade = face === 0 ? 0.58 : 0.22;
        } else if (face < 4) {
          lx = b.x + (face === 2 ? hw : -hw);
          ly = baseY + rng() * b.h;
          lz = (rng() - 0.5) * b.w;
          shade = face === 2 ? 0.78 : 0.28;
        } else {
          lx = b.x + (rng() - 0.5) * b.w;
          ly = baseY + b.h;
          lz = (rng() - 0.5) * b.w;
          shade = 0.9;
        }
      }
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, 0.12, -0.32, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = shade;
    } else if (p < 0.9) {
      // Tallest spire crown on #1 tower
      const t = rng();
      const [wx, wy, wz] = rotatePoint(1.62 + (rng() - 0.5) * 0.04, baseY + 2.68 + t * 0.42, (rng() - 0.5) * 0.04, 0.12, -0.32, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.92;
    } else {
      // Ground datum baseline ticks
      const lx = (rng() - 0.5) * 4.4;
      const lz = (rng() - 0.5) * 1.4;
      const [wx, wy, wz] = rotatePoint(lx, baseY, lz, 0.12, -0.32, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.18 + rng() * 0.14;
    }
  }
  return {positions: pos, shades};
}

function buildZiggurat(count: number): EraCloud {
  const rng = createRng(3002);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const tiers = [
    {halfX: 1.95, halfZ: 1.55, y0: -1.18, h: 0.62},
    {halfX: 1.48, halfZ: 1.18, y0: -0.56, h: 0.58},
    {halfX: 1.02, halfZ: 0.82, y0: 0.02, h: 0.54},
    {halfX: 0.58, halfZ: 0.46, y0: 0.56, h: 0.48},
  ];

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.84) {
      const tierIdx = Math.floor(rng() * tiers.length);
      const t = tiers[tierIdx];
      const face = Math.floor(rng() * 5);
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let shade = 0.4;

      if (face === 0) {
        lx = (rng() - 0.5) * 2 * t.halfX;
        ly = t.y0 + rng() * t.h;
        lz = t.halfZ;
        shade = 0.55;
      } else if (face === 1) {
        lx = (rng() - 0.5) * 2 * t.halfX;
        ly = t.y0 + rng() * t.h;
        lz = -t.halfZ;
        shade = 0.24;
      } else if (face === 2) {
        lx = t.halfX;
        ly = t.y0 + rng() * t.h;
        lz = (rng() - 0.5) * 2 * t.halfZ;
        shade = 0.78;
      } else if (face === 3) {
        lx = -t.halfX;
        ly = t.y0 + rng() * t.h;
        lz = (rng() - 0.5) * 2 * t.halfZ;
        shade = 0.28;
      } else {
        lx = (rng() - 0.5) * 2 * t.halfX;
        ly = t.y0 + t.h;
        lz = (rng() - 0.5) * 2 * t.halfZ;
        shade = 0.85;
      }
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, 0.22, -0.34, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = shade;
    } else {
      // Grand central front staircase ramp
      const s = rng();
      const lx = (rng() - 0.5) * 0.44;
      const ly = -1.18 + s * 1.72;
      const lz = 2.05 - s * 1.45;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, 0.22, -0.34, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.92;
    }
  }
  return {positions: pos, shades};
}

function buildCalipers(count: number): EraCloud {
  const rng = createRng(4001);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const pivotY = 1.25;
  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.14) {
      // Hinged pivot brass wheel + top knob
      const a = rng() * Math.PI * 2;
      const r = 0.24 * (0.4 + rng() * 0.6);
      const [wx, wy, wz] = rotatePoint(Math.cos(a) * r, pivotY + Math.sin(a) * r, (rng() - 0.5) * 0.14, 0.08, -0.18, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.85;
    } else if (p < 0.62) {
      // Two slender arched caliper legs
      const side = rng() < 0.5 ? -1 : 1;
      const t = rng(); // 0 top pivot -> 1 bottom tip
      const spread = Math.sin(t * Math.PI * 0.62) * 1.15;
      const thick = 0.04 + (1 - t) * 0.11;
      const lx = side * (spread + (rng() - 0.5) * thick);
      const ly = pivotY - 0.1 - t * 2.45;
      const lz = (rng() - 0.5) * 0.12;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, 0.08, -0.18, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = side > 0 ? 0.68 + rng() * 0.2 : 0.28 + rng() * 0.22;
    } else {
      // Calibrated semicircular protractor arc + fine degree ticks
      const a = Math.PI + rng() * Math.PI; // bottom half arc
      const isTick = Math.abs((a / Math.PI) * 24 - Math.round((a / Math.PI) * 24)) < 0.12;
      const rad = 1.48 + (rng() - 0.5) * (isTick ? 0.2 : 0.07);
      const [wx, wy, wz] = rotatePoint(Math.cos(a) * rad, 0.25 + Math.sin(a) * rad, (rng() - 0.5) * 0.06, 0.08, -0.18, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = isTick ? 0.94 : 0.45 + rng() * 0.2;
    }
  }
  return {positions: pos, shades};
}

function buildFracture(count: number): EraCloud {
  const rng = createRng(4002);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.4) {
      // Central Mars / planet sphere
      const u = rng();
      const v = rng();
      const th = u * Math.PI * 2;
      const ph = Math.acos(2 * v - 1);
      const r = 0.72;
      const mx = r * Math.sin(ph) * Math.cos(th);
      const my = r * Math.cos(ph);
      const mz = r * Math.sin(ph) * Math.sin(th);
      pos[p3] = mx;
      pos[p3 + 1] = my;
      pos[p3 + 2] = mz;
      shades[i] = 0.25 + 0.55 * Math.max(0, mx / r * 0.6 + my / r * 0.4 + 0.4);
    } else if (p < 0.7) {
      // Intended smooth elliptical orbit ring
      const a = rng() * Math.PI * 2;
      const [wx, wy, wz] = rotatePoint(Math.cos(a) * 1.65, (rng() - 0.5) * 0.04, Math.sin(a) * 1.25, 0.42, 0.15, -0.22);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.4 + rng() * 0.2;
    } else if (p < 0.88) {
      // Deflected / fractured trajectory arc splitting outward
      const t = rng();
      const a = 0.2 + t * 1.4;
      const deflect = t * t * 0.92;
      const [wx, wy, wz] = rotatePoint(
        Math.cos(a) * (1.65 - deflect * 0.6),
        deflect * 0.62,
        Math.sin(a) * (1.25 + deflect * 0.85),
        0.42,
        0.15,
        -0.22
      );
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.94;
    } else {
      // Prominent flaw marker burst node at divergence point
      const a = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * 0.24;
      const [wx, wy, wz] = rotatePoint(1.62 + Math.cos(a) * rad, Math.sin(a) * rad, 0.25, 0.42, 0.15, -0.22);
      pos[p3] = wx;
      pos[p3 + 1] = wy;
      pos[p3 + 2] = wz;
      shades[i] = 0.98;
    }
  }
  return {positions: pos, shades};
}

function buildSundial(count: number): EraCloud {
  const rng = createRng(5001);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  const rx = 0.58;
  const ry = -0.25;
  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.4) {
      // Thick circular bronze dial plate rim + outer degree border
      const isOuter = rng() < 0.6;
      const a = rng() * Math.PI * 2;
      const r = isOuter ? 1.56 + (rng() - 0.5) * 0.14 : 1.15 + (rng() - 0.5) * 0.05;
      const ly = (rng() - 0.5) * (isOuter ? 0.14 : 0.04);
      const [wx, wy, wz] = rotatePoint(Math.cos(a) * r, ly, Math.sin(a) * r, rx, ry, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy - 0.18;
      pos[p3 + 2] = wz;
      shades[i] = isOuter ? 0.55 + Math.cos(a - 0.7) * 0.22 : 0.8;
    } else if (p < 0.72) {
      // 12 radial hour lines etched on face
      const hour = Math.floor(rng() * 12);
      const a = (hour * Math.PI * 2) / 12;
      const r = 0.22 + rng() * 1.24;
      const [wx, wy, wz] = rotatePoint(Math.cos(a) * r, 0.05, Math.sin(a) * r, rx, ry, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy - 0.18;
      pos[p3 + 2] = wz;
      shades[i] = hour % 3 === 0 ? 0.2 : 0.36;
    } else {
      // Triangular vertical gnomon casting upward
      let u = rng();
      let v = rng();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const lx = (rng() - 0.5) * 0.045;
      const ly = 0.06 + v * 1.38;
      const lz = -0.35 + u * 1.18;
      const [wx, wy, wz] = rotatePoint(lx, ly, lz, rx, ry, 0);
      pos[p3] = wx;
      pos[p3 + 1] = wy - 0.18;
      pos[p3 + 2] = wz;
      shades[i] = 0.88;
    }
  }
  return {positions: pos, shades};
}

function buildHourglass(count: number): EraCloud {
  const rng = createRng(5002);
  const pos = new Float32Array(count * 3);
  const shades = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = i / count;
    const p3 = i * 3;
    if (p < 0.18) {
      // Top & bottom molded caps
      const top = rng() < 0.5;
      const a = rng() * Math.PI * 2;
      const r = 0.92 + (rng() - 0.5) * 0.12;
      pos[p3] = Math.cos(a) * r;
      pos[p3 + 1] = top ? 1.36 + (rng() - 0.5) * 0.1 : -1.36 + (rng() - 0.5) * 0.1;
      pos[p3 + 2] = Math.sin(a) * r;
      shades[i] = 0.35 + (top ? 0.22 : 0);
    } else if (p < 0.32) {
      // 3 slender vertical frame columns
      const col = Math.floor(rng() * 3);
      const a = (col * Math.PI * 2) / 3 + 0.35;
      pos[p3] = Math.cos(a) * 0.92 + (rng() - 0.5) * 0.04;
      pos[p3 + 1] = (rng() - 0.5) * 2.7;
      pos[p3 + 2] = Math.sin(a) * 0.92 + (rng() - 0.5) * 0.04;
      shades[i] = 0.26;
    } else if (p < 0.72) {
      // Double-cone glass silhouette
      const v = (rng() - 0.5) * 2;
      const rad = 0.07 + Math.pow(Math.abs(v), 0.72) * 0.74;
      const a = rng() * Math.PI * 2;
      pos[p3] = Math.cos(a) * rad;
      pos[p3 + 1] = v * 1.24;
      pos[p3 + 2] = Math.sin(a) * rad;
      shades[i] = 0.5 + 0.28 * Math.cos(a - 0.6);
    } else if (p < 0.84) {
      // Falling golden stream of sand through neck
      pos[p3] = (rng() - 0.5) * 0.05;
      pos[p3 + 1] = -0.68 + rng() * 0.85;
      pos[p3 + 2] = (rng() - 0.5) * 0.05;
      shades[i] = 0.92;
    } else {
      // Conical sand mound filling lower bulb
      const h = rng();
      const rad = (1 - h) * 0.68 * Math.sqrt(rng());
      const a = rng() * Math.PI * 2;
      pos[p3] = Math.cos(a) * rad;
      pos[p3 + 1] = -1.24 + h * 0.62;
      pos[p3 + 2] = Math.sin(a) * rad;
      shades[i] = 0.76 + h * 0.2;
    }
  }
  return {positions: pos, shades};
}

export function generateSandCloud(shapeId: SandShapeId, count: number): EraCloud {
  switch (shapeId) {
    case 'ancient':
      return buildAncient(count);
    case 'classical':
      return buildClassical(count);
    case 'discovery':
      return buildDiscovery(count);
    case 'industrial':
      return buildIndustrial(count);
    case 'space':
      return buildSpace(count);
    case 'dominoes':
      return buildDominoes(count);
    case 'gears':
      return buildGears(count);
    case 'telegraph':
      return buildTelegraph(count);
    case 'dish':
      return buildDish(count);
    case 'skyline':
      return buildSkyline(count);
    case 'ziggurat':
      return buildZiggurat(count);
    case 'calipers':
      return buildCalipers(count);
    case 'fracture':
      return buildFracture(count);
    case 'sundial':
      return buildSundial(count);
    case 'hourglass':
      return buildHourglass(count);
  }
}

export const generateEraCloud = generateSandCloud;
