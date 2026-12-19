import * as THREE from 'three';

/**
 * Navigation, Sliding Collision & Zone Detection for 3D X3M Ideas HQ.
 *
 * - 0.35m grid over all connected walkable spaces (Exterior Forecourt, Reception,
 *   BU1, BU2, BU3, BU3->BU4 Lead-In Road + Stairs, and BU4 Annex).
 * - Solid obstacles (walls, desks, chairs, planters, lounge, cars) are inflated by
 *   `CHARACTER_RADIUS` (0.42m) so the character never clips through furniture.
 * - Clicking anywhere (even directly on a desk/obstacle) smoothly snaps to the nearest
 *   valid walkable point beside it so movement NEVER fails with "area blocked".
 * - Provides `resolveSlidingMovement` for smooth WASD / Arrow-key navigation.
 */

export type OfficeZoneKey =
  | 'reception'
  | 'bu1'
  | 'bu2'
  | 'bu3'
  | 'bu4'
  | 'barista'
  | 'gate';

export const NAV_CELL_SIZE = 0.35;
export const NAV_MIN_X = -23.5;
export const NAV_MAX_X = 12.8;
export const NAV_MIN_Z = -9.5;
export const NAV_MAX_Z = 19.2;

export const NAV_COLS = Math.ceil((NAV_MAX_X - NAV_MIN_X) / NAV_CELL_SIZE);
export const NAV_ROWS = Math.ceil((NAV_MAX_Z - NAV_MIN_Z) / NAV_CELL_SIZE);

const CHARACTER_RADIUS = 0.34;

interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function rectCenter(cx: number, cz: number, w: number, d: number, pad = 0): Rect2D {
  return {
    minX: cx - w / 2 - pad,
    maxX: cx + w / 2 + pad,
    minZ: cz - d / 2 - pad,
    maxZ: cz + d / 2 + pad
  };
}

function pointInRect(x: number, z: number, r: Rect2D): boolean {
  return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
}

const WALKABLE_ZONES: Rect2D[] = [
  // 1. Exterior Interlocking Forecourt
  { minX: -18.0, maxX: -12.35, minZ: -8.55, maxZ: 8.55 },
  // 2. Compound Gate Portal
  { minX: -18.2, maxX: -16.8, minZ: 4.15, maxZ: 6.65 },
  // 3. Reception Sliding Glass Door Portal
  { minX: -12.6, maxX: -11.4, minZ: 4.3, maxZ: 6.5 },
  // 4. Main Studio Interior Floor (Reception + BU1 + BU2 + BU3)
  { minX: -11.55, maxX: 11.55, minZ: -8.55, maxZ: 8.55 },
  // 5. BU3 -> BU4 Lead-In Road & Short Entry Stairs
  { minX: 5.35, maxX: 7.05, minZ: 8.3, maxZ: 12.6 },
  // 6. BU4 Side Break-Away Elevated Floor (y = 0.48)
  { minX: 2.95, maxX: 9.25, minZ: 12.5, maxZ: 18.45 },
  // 7. Outer Lagos Road & Sidewalk (accessible when stepping out / strolling)
  { minX: -22.8, maxX: -17.6, minZ: -8.8, maxZ: 17.5 },
  // 8. South Entrance Apron & Car Park Surround (around interlocked 2-car park)
  { minX: -18.0, maxX: 1.5, minZ: 8.95, maxZ: 17.5 }
];

/**
 * Exact clickable footprints of the X3M Ideas office space & buildings
 * (Main Studio Building, BU3 -> BU4 Lead-In Walkway/Stairs, BU4 Annex, and Inner Compound).
 * Clicking/tapping anywhere outside these footprints (roads, surrounding terrain,
 * neighbouring buildings, trees, rooftops) is strictly ignored.
 */
const OFFICE_INTERACTIVE_FOOTPRINTS: Rect2D[] = [
  // Main Studio Building Interior (Reception, BU1, BU2, BU3) + Interior Walls
  { minX: -12.1, maxX: 12.0, minZ: -8.9, maxZ: 8.9 },
  // Inner X3M Compound Forecourt (between gate and front door)
  { minX: -17.5, maxX: -12.0, minZ: -8.7, maxZ: 8.7 },
  // BU3 -> BU4 Lead-In Walkway & Entry Stairs
  { minX: 5.1, maxX: 7.3, minZ: 8.3, maxZ: 12.7 },
  // BU4 Side Break-Away Annex Building
  { minX: 2.6, maxX: 9.6, minZ: 12.4, maxZ: 18.7 }
];

export function isPointInsideOfficeSpace(x: number, z: number, y = 0): boolean {
  if (y < -0.5 || y > 3.6) return false;
  return OFFICE_INTERACTIVE_FOOTPRINTS.some((r) => pointInRect(x, z, r));
}

const SOLID_OBSTACLES: Rect2D[] = [
  // Compound fence at x = -17.4 (north & south of open gate)
  { minX: -17.6 - CHARACTER_RADIUS, maxX: -17.2 + CHARACTER_RADIUS, minZ: -9.5, maxZ: 3.95 + CHARACTER_RADIUS },
  { minX: -17.6 - CHARACTER_RADIUS, maxX: -17.2 + CHARACTER_RADIUS, minZ: 6.85 - CHARACTER_RADIUS, maxZ: 9.5 },

  // Building West Wall at x = -12.0 (north & south of glass doorway)
  { minX: -12.2 - CHARACTER_RADIUS, maxX: -11.8 + CHARACTER_RADIUS, minZ: -9.5, maxZ: 4.05 + CHARACTER_RADIUS },
  { minX: -12.2 - CHARACTER_RADIUS, maxX: -11.8 + CHARACTER_RADIUS, minZ: 6.75 - CHARACTER_RADIUS, maxZ: 9.5 },

  // Building South Wall at z = 8.75 (separating main building from car park, open at BU3 -> BU4 doorway x = 5.35..7.05)
  { minX: -12.0, maxX: 5.15, minZ: 8.55 - CHARACTER_RADIUS, maxZ: 8.95 + CHARACTER_RADIUS },
  { minX: 7.25, maxX: 12.0, minZ: 8.55 - CHARACTER_RADIUS, maxZ: 8.95 + CHARACTER_RADIUS },

  // Outer Road Streetlamps, Danfo Minibus & 2-Car Park Vehicles/Wheel-Stops
  rectCenter(-19.0, -8.5, 0.35, 0.35, CHARACTER_RADIUS),
  rectCenter(-19.0, 1.0, 0.35, 0.35, CHARACTER_RADIUS),
  rectCenter(-19.0, 10.5, 0.35, 0.35, CHARACTER_RADIUS),
  rectCenter(-21.2, -8.2, 1.85, 4.05, CHARACTER_RADIUS),
  rectCenter(-7.75, 12.7, 2.05, 4.15, CHARACTER_RADIUS),
  rectCenter(-4.65, 12.7, 2.05, 4.15, CHARACTER_RADIUS),
  rectCenter(-7.75, 10.5, 1.7, 0.25, CHARACTER_RADIUS),
  rectCenter(-4.65, 10.5, 1.7, 0.25, CHARACTER_RADIUS),

  // Exterior Gatehouse, Courtyard Car & Exterior Planters
  rectCenter(-16.1, 8.2, 1.9, 1.7, CHARACTER_RADIUS),
  rectCenter(-14.8, -1.8, 2.05, 4.15, CHARACTER_RADIUS),
  rectCenter(-16.4, -0.6, 0.8, 0.8, CHARACTER_RADIUS),
  rectCenter(-16.4, -5.2, 0.8, 0.8, CHARACTER_RADIUS),
  rectCenter(-13.3, 8.2, 0.7, 0.7, CHARACTER_RADIUS),
  rectCenter(-16.6, 8.5, 0.7, 0.7, CHARACTER_RADIUS),

  // Reception: Branding Wall, Fluted Desk, Receptionist Chair, Visitor Lounge
  rectCenter(-6.8, 1.0, 5.75, 0.4, CHARACTER_RADIUS),
  rectCenter(-6.8, 3.15, 3.65, 1.08, CHARACTER_RADIUS),
  rectCenter(-6.35, 2.33, 0.76, 0.76, CHARACTER_RADIUS),
  // Visitor Lounge (Sofa & Coffee Table)
  rectCenter(-6.8, 7.3, 2.45, 0.95, CHARACTER_RADIUS),
  rectCenter(-6.8, 6.2, 1.35, 1.35, CHARACTER_RADIUS),
  // Reception Potted Plants & Festive Christmas Tree near Visitor Sofa
  rectCenter(-10.4, 2.2, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(-3.3, 1.3, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(-9.9, 7.6, 0.7, 0.7, CHARACTER_RADIUS),
  rectCenter(-3.35, 7.25, 0.95, 0.95, CHARACTER_RADIUS),

  // Snooker Table between BU1 & BU2 (at [-0.6, -4.4])
  rectCenter(-0.6, -4.4, 1.54, 2.72, CHARACTER_RADIUS),
  // Water Dispenser near BU3 at edge of reception/circulation floor
  rectCenter(1.28, 4.9, 0.44, 0.44, CHARACTER_RADIUS),

  // BU1 Workstations (around [-6.8, -4.8]) & Planter Divider
  rectCenter(-7.8, -5.85, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(-5.8, -5.85, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(-7.8, -3.75, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(-5.8, -3.75, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(-3.55, -4.8, 0.6, 3.7, CHARACTER_RADIUS),

  // BU2 Workstations (around [5.8, -4.8]), Brainstorm Table & Planter Divider
  rectCenter(3.9, -5.85, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(5.9, -5.85, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(3.9, -3.75, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(5.9, -3.75, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(8.95, -5.1, 2.75, 2.75, CHARACTER_RADIUS),
  rectCenter(6.4, -1.55, 4.3, 0.6, CHARACTER_RADIUS),

  // BU3 Workstations (around [5.8, 3.6]), Signpost & Ring Light
  rectCenter(4.3, 2.55, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(6.3, 2.55, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(4.3, 4.65, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(6.3, 4.65, 1.72, 1.42, CHARACTER_RADIUS),
  rectCenter(2.45, 3.6, 0.4, 0.4, CHARACTER_RADIUS),
  rectCenter(9.0, 3.95, 0.6, 0.6, CHARACTER_RADIUS),

  // Studio Corner Potted Plants
  rectCenter(-10.8, -7.8, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(10.4, -7.8, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(10.4, 7.1, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(1.4, 6.8, 0.7, 0.7, CHARACTER_RADIUS),

  // BU4 Workstations (around [6.2, 15.6]) & Plants
  rectCenter(5.0, 14.7, 1.56, 1.2, CHARACTER_RADIUS),
  rectCenter(7.0, 14.7, 1.56, 1.2, CHARACTER_RADIUS),
  rectCenter(5.0, 16.75, 1.56, 1.2, CHARACTER_RADIUS),
  rectCenter(7.0, 16.75, 1.56, 1.2, CHARACTER_RADIUS),
  rectCenter(8.8, 13.2, 0.45, 0.45, CHARACTER_RADIUS),
  rectCenter(8.8, 18.0, 0.45, 0.45, CHARACTER_RADIUS)
];

export function isPointWalkable(x: number, z: number): boolean {
  let inZone = false;
  for (let i = 0; i < WALKABLE_ZONES.length; i++) {
    if (pointInRect(x, z, WALKABLE_ZONES[i])) {
      inZone = true;
      break;
    }
  }
  if (!inZone) return false;

  for (let i = 0; i < SOLID_OBSTACLES.length; i++) {
    if (pointInRect(x, z, SOLID_OBSTACLES[i])) return false;
  }
  return true;
}

const NAV_GRID: Uint8Array = (() => {
  const grid = new Uint8Array(NAV_COLS * NAV_ROWS);
  for (let r = 0; r < NAV_ROWS; r++) {
    const z = NAV_MIN_Z + (r + 0.5) * NAV_CELL_SIZE;
    for (let c = 0; c < NAV_COLS; c++) {
      const x = NAV_MIN_X + (c + 0.5) * NAV_CELL_SIZE;
      grid[r * NAV_COLS + c] = isPointWalkable(x, z) ? 1 : 0;
    }
  }
  return grid;
})();

function toGrid(x: number, z: number): { c: number; r: number } {
  const c = Math.max(0, Math.min(NAV_COLS - 1, Math.floor((x - NAV_MIN_X) / NAV_CELL_SIZE)));
  const r = Math.max(0, Math.min(NAV_ROWS - 1, Math.floor((z - NAV_MIN_Z) / NAV_CELL_SIZE)));
  return { c, r };
}

function toWorld(c: number, r: number): THREE.Vector3 {
  const x = NAV_MIN_X + (c + 0.5) * NAV_CELL_SIZE;
  const z = NAV_MIN_Z + (r + 0.5) * NAV_CELL_SIZE;
  return new THREE.Vector3(x, getSurfaceHeightAt(x, z), z);
}

function isCellWalkable(c: number, r: number): boolean {
  if (c < 0 || c >= NAV_COLS || r < 0 || r >= NAV_ROWS) return false;
  return NAV_GRID[r * NAV_COLS + c] === 1;
}

/**
 * Exact floor elevation at world (x, z), smoothly ramping up the BU3 -> BU4 stairs.
 */
export function getSurfaceHeightAt(x: number, z: number): number {
  if (x >= 4.7 && x <= 7.7) {
    if (z >= 12.25) return 0.48;
    if (z > 11.35 && z < 12.25) {
      const t = (z - 11.35) / (12.25 - 11.35);
      return Math.max(0, Math.min(0.48, t * 0.48));
    }
  }
  if (x >= 2.3 && x <= 10.1 && z >= 12.25 && z <= 19.1) {
    return 0.48;
  }
  return 0;
}

/**
 * Sliding collision resolution for keyboard (WASD / Arrow) movement so the player
 * never clips through furniture, desks, or walls and glides cleanly along edges.
 */
export function resolveSlidingMovement(
  currX: number,
  currZ: number,
  nextX: number,
  nextZ: number
): { x: number; z: number } {
  if (isPointWalkable(nextX, nextZ)) {
    return { x: nextX, z: nextZ };
  }
  if (isPointWalkable(nextX, currZ)) {
    return { x: nextX, z: currZ };
  }
  if (isPointWalkable(currX, nextZ)) {
    return { x: currX, z: nextZ };
  }
  return { x: currX, z: currZ };
}

/**
 * Checks straight-line clearance between two points with side-margin checks so
 * diagonal smoothing never grazes furniture corners.
 */
function hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.001) return true;
  const px = (-dz / dist) * 0.16;
  const pz = (dx / dist) * 0.16;
  const steps = Math.max(3, Math.ceil(dist / 0.12));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + dx * t;
    const z = az + dz * t;
    if (!isPointWalkable(x, z)) return false;
    if (!isPointWalkable(x + px, z + pz)) return false;
    if (!isPointWalkable(x - px, z - pz)) return false;
  }
  return true;
}

function findClosestWalkableCellToPoint(worldX: number, worldZ: number, maxRadius = 24): { c: number; r: number } | null {
  const { c: c0, r: r0 } = toGrid(worldX, worldZ);
  if (isCellWalkable(c0, r0)) return { c: c0, r: r0 };

  let best: { c: number; r: number } | null = null;
  let bestDistSq = Infinity;

  for (let dr = -maxRadius; dr <= maxRadius; dr++) {
    for (let dc = -maxRadius; dc <= maxRadius; dc++) {
      const nc = c0 + dc;
      const nr = r0 + dr;
      if (!isCellWalkable(nc, nr)) continue;
      const wx = NAV_MIN_X + (nc + 0.5) * NAV_CELL_SIZE;
      const wz = NAV_MIN_Z + (nr + 0.5) * NAV_CELL_SIZE;
      const dSq = (wx - worldX) * (wx - worldX) + (wz - worldZ) * (wz - worldZ);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = { c: nc, r: nr };
      }
    }
  }
  if (best) return best;

  // Full-grid fallback so clicking anywhere in the 3D scene always snaps cleanly
  for (let nr = 0; nr < NAV_ROWS; nr++) {
    for (let nc = 0; nc < NAV_COLS; nc++) {
      if (!isCellWalkable(nc, nr)) continue;
      const wx = NAV_MIN_X + (nc + 0.5) * NAV_CELL_SIZE;
      const wz = NAV_MIN_Z + (nr + 0.5) * NAV_CELL_SIZE;
      const dSq = (wx - worldX) * (wx - worldX) + (wz - worldZ) * (wz - worldZ);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = { c: nc, r: nr };
      }
    }
  }
  return best;
}

export interface AssignedDeskInfo {
  unitCode: 'BU1' | 'BU2' | 'BU3' | 'BU4';
  deskPos: [number, number, number];
  seatPos: [number, number, number];
  seatRotY: number;
  standPos: [number, number, number];
}

/**
 * Every player has a dedicated assigned workstation desk inside their Business Unit.
 */
export function getAssignedDeskInfo(unitCode?: string): AssignedDeskInfo {
  const unit = (unitCode || 'BU2').toUpperCase();
  if (unit === 'BU1') {
    return {
      unitCode: 'BU1',
      deskPos: [-5.8, 0, -3.75],
      seatPos: [-5.8, 0, -4.37],
      seatRotY: 0,
      standPos: [-5.8, 0, -2.5]
    };
  }
  if (unit === 'BU3') {
    return {
      unitCode: 'BU3',
      deskPos: [4.3, 0, 4.65],
      seatPos: [4.3, 0, 4.03],
      seatRotY: 0,
      standPos: [4.3, 0, 5.9]
    };
  }
  if (unit === 'BU4') {
    return {
      unitCode: 'BU4',
      deskPos: [5.0, 0.48, 16.75],
      seatPos: [5.0, 0.48, 16.13],
      seatRotY: 0,
      standPos: [3.4, 0.48, 15.6]
    };
  }
  return {
    unitCode: 'BU2',
    deskPos: [3.9, 0, -3.75],
    seatPos: [3.9, 0, -4.37],
    seatRotY: 0,
    standPos: [3.9, 0, -2.5]
  };
}

/**
 * Classifies which interactive office area a clicked 3D world point belongs to.
 */
export function classifyClickedZone(x: number, z: number): OfficeZoneKey | null {
  if (x < -12.0) return 'gate';
  if (x >= 2.2 && x <= 10.4 && z >= 11.4 && z <= 19.2) return 'bu4';
  if (x >= -2.5 && x <= 2.2 && z >= -2.5 && z <= 1.5) return 'barista';
  if (x >= -11.8 && x <= -2.4 && z >= 0.4 && z <= 8.8) return 'reception';
  if (x >= -11.8 && x <= -2.4 && z >= -8.8 && z <= -1.0) return 'bu1';
  if (x >= 1.5 && x <= 11.8 && z >= -8.8 && z <= -1.0) return 'bu2';
  if (x >= 1.5 && x <= 11.8 && z >= 0.4 && z <= 8.8) return 'bu3';
  return null;
}

export interface OfficePathResult {
  valid: boolean;
  path: THREE.Vector3[];
  destination: THREE.Vector3;
}

/**
 * Computes an obstacle-free A* path from `from` to any clicked point `to`.
 * Automatically snaps obstacle/furniture clicks to the nearest valid standing
 * tile right next to the clicked object so the character always moves smoothly.
 */
export function findOfficePath(from: THREE.Vector3, to: THREE.Vector3): OfficePathResult {
  const startCell = isPointWalkable(from.x, from.z)
    ? toGrid(from.x, from.z)
    : findClosestWalkableCellToPoint(from.x, from.z, 8);
  if (!startCell) {
    return { valid: false, path: [], destination: to.clone() };
  }

  const targetExactWalkable = isPointWalkable(to.x, to.z);
  const rawGoalCell = toGrid(to.x, to.z);
  const goalCell =
    targetExactWalkable && isCellWalkable(rawGoalCell.c, rawGoalCell.r)
      ? rawGoalCell
      : findClosestWalkableCellToPoint(to.x, to.z, 24);

  if (!goalCell || !isCellWalkable(goalCell.c, goalCell.r)) {
    return { valid: false, path: [], destination: to.clone() };
  }

  const destVec = targetExactWalkable
    ? new THREE.Vector3(to.x, getSurfaceHeightAt(to.x, to.z), to.z)
    : toWorld(goalCell.c, goalCell.r);

  if (hasLineOfSight(from.x, from.z, destVec.x, destVec.z)) {
    return {
      valid: true,
      path: [destVec],
      destination: destVec
    };
  }

  const total = NAV_COLS * NAV_ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  const startIdx = startCell.r * NAV_COLS + startCell.c;
  const goalIdx = goalCell.r * NAV_COLS + goalCell.c;

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goalCell.c - startCell.c, goalCell.r - startCell.r);

  const open: number[] = [startIdx];
  inOpen[startIdx] = 1;

  const dirs: Array<[number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, -1, Math.SQRT2]
  ];

  let found = false;
  while (open.length > 0) {
    let bestPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
    }
    const curr = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[curr] = 0;

    if (curr === goalIdx) {
      found = true;
      break;
    }

    closed[curr] = 1;
    const cc = curr % NAV_COLS;
    const cr = Math.floor(curr / NAV_COLS);

    for (let d = 0; d < dirs.length; d++) {
      const [dc, dr, cost] = dirs[d];
      const nc = cc + dc;
      const nr = cr + dr;
      if (!isCellWalkable(nc, nr)) continue;

      if (dc !== 0 && dr !== 0) {
        if (!isCellWalkable(cc + dc, cr) || !isCellWalkable(cc, cr + dr)) continue;
      }

      const nIdx = nr * NAV_COLS + nc;
      if (closed[nIdx]) continue;

      const tentativeG = gScore[curr] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(goalCell.c - nc, goalCell.r - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!found) {
    return { valid: false, path: [], destination: to.clone() };
  }

  const rawPoints: THREE.Vector3[] = [];
  let trace = goalIdx;
  while (trace !== -1 && trace !== startIdx) {
    const tc = trace % NAV_COLS;
    const tr = Math.floor(trace / NAV_COLS);
    rawPoints.push(toWorld(tc, tr));
    trace = cameFrom[trace];
  }
  rawPoints.reverse();
  if (rawPoints.length > 0) {
    rawPoints[rawPoints.length - 1] = destVec;
  } else {
    rawPoints.push(destVec);
  }

  const smoothed: THREE.Vector3[] = [];
  let anchor = from.clone();
  let i = 0;
  while (i < rawPoints.length) {
    let furthest = i;
    for (let j = rawPoints.length - 1; j > i; j--) {
      if (hasLineOfSight(anchor.x, anchor.z, rawPoints[j].x, rawPoints[j].z)) {
        furthest = j;
        break;
      }
    }
    const nextPt = rawPoints[furthest];
    smoothed.push(nextPt);
    anchor = nextPt;
    i = furthest + 1;
  }

  return {
    valid: true,
    path: smoothed,
    destination: destVec
  };
}
