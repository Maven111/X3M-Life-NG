import * as THREE from 'three';

/**
 * Navigation & Pathfinding Module for the 3D X3M Ideas HQ Office.
 *
 * Uses a 0.40m 2D grid over the connected walkable world (Exterior Forecourt,
 * Main Studio Floor, BU3->BU4 Lead-In Road + Stairs, and BU4 Annex), inflated by
 * the character footprint radius (0.36m), with 8-directional A* + line-of-sight
 * string pulling for smooth, natural trajectories around all walls & furniture.
 */

export const NAV_CELL_SIZE = 0.4;
export const NAV_MIN_X = -18.8;
export const NAV_MAX_X = 12.8;
export const NAV_MIN_Z = -9.2;
export const NAV_MAX_Z = 19.2;

export const NAV_COLS = Math.ceil((NAV_MAX_X - NAV_MIN_X) / NAV_CELL_SIZE);
export const NAV_ROWS = Math.ceil((NAV_MAX_Z - NAV_MIN_Z) / NAV_CELL_SIZE);

const CHARACTER_RADIUS = 0.36;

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

/**
 * Connected walkable floor zones (shrunk inward slightly by character footprint at walls/edges).
 */
const WALKABLE_ZONES: Rect2D[] = [
  // 1. Exterior Interlocking Forecourt (between compound gate & glass doors)
  { minX: -18.0, maxX: -12.35, minZ: -8.6, maxZ: 8.6 },
  // 2. Compound Gate Portal (opening at x = -17.4, z = 3.7..7.1)
  { minX: -18.2, maxX: -16.8, minZ: 4.15, maxZ: 6.65 },
  // 3. Reception Sliding Glass Door Portal (x = -12.0, z = 4.1..6.7)
  { minX: -12.6, maxX: -11.4, minZ: 4.3, maxZ: 6.5 },
  // 4. Main Studio Interior Floor (Reception + BU1 + BU2 + BU3)
  { minX: -11.55, maxX: 11.55, minZ: -8.55, maxZ: 8.55 },
  // 5. BU3 -> BU4 Lead-In Road & Short Entry Stairs
  { minX: 5.35, maxX: 7.05, minZ: 8.3, maxZ: 12.6 },
  // 6. BU4 Side Break-Away Elevated Floor (y = 0.48)
  { minX: 2.95, maxX: 9.3, minZ: 12.5, maxZ: 18.45 }
];

/**
 * Static solid obstacles derived directly from X3MOfficeScene geometry,
 * expanded by `CHARACTER_RADIUS` (0.36m) so the character never clips.
 */
const SOLID_OBSTACLES: Rect2D[] = [
  // Compound fence at x = -17.4 (north & south of open gate)
  { minX: -17.6 - CHARACTER_RADIUS, maxX: -17.2 + CHARACTER_RADIUS, minZ: -9.5, maxZ: 3.95 + CHARACTER_RADIUS },
  { minX: -17.6 - CHARACTER_RADIUS, maxX: -17.2 + CHARACTER_RADIUS, minZ: 6.85 - CHARACTER_RADIUS, maxZ: 9.5 },

  // Building West Wall at x = -12.0 (north & south of glass doorway)
  { minX: -12.2 - CHARACTER_RADIUS, maxX: -11.8 + CHARACTER_RADIUS, minZ: -9.5, maxZ: 4.05 + CHARACTER_RADIUS },
  { minX: -12.2 - CHARACTER_RADIUS, maxX: -11.8 + CHARACTER_RADIUS, minZ: 6.75 - CHARACTER_RADIUS, maxZ: 9.5 },

  // Exterior Gatehouse, Courtyard Car & Exterior Planters
  rectCenter(-16.1, 8.2, 1.9, 1.7, CHARACTER_RADIUS),
  rectCenter(-14.8, -1.8, 2.05, 4.15, CHARACTER_RADIUS),
  rectCenter(-16.4, -0.6, 0.8, 0.8, CHARACTER_RADIUS),
  rectCenter(-16.4, -5.2, 0.8, 0.8, CHARACTER_RADIUS),
  rectCenter(-13.3, 8.2, 0.7, 0.7, CHARACTER_RADIUS),
  rectCenter(-16.6, 8.5, 0.7, 0.7, CHARACTER_RADIUS),

  // Reception: Branding Wall, Fluted Desk, Receptionist Chair, Visitor Lounge
  rectCenter(-6.8, 1.0, 5.7, 0.34, CHARACTER_RADIUS),
  rectCenter(-6.8, 3.15, 3.6, 1.02, CHARACTER_RADIUS),
  rectCenter(-6.35, 2.33, 0.72, 0.72, CHARACTER_RADIUS),
  // Visitor Lounge (Sofa, Coffee Table, Armchair)
  rectCenter(-6.8, 7.3, 2.45, 0.95, CHARACTER_RADIUS),
  rectCenter(-6.8, 6.2, 1.35, 1.35, CHARACTER_RADIUS),
  rectCenter(-8.6, 6.25, 0.82, 0.82, CHARACTER_RADIUS),
  // Reception Potted Plants
  rectCenter(-10.4, 2.2, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(-3.3, 1.3, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(-9.9, 7.6, 0.7, 0.7, CHARACTER_RADIUS),

  // Central Barista & Pantry Island + Stools
  rectCenter(-0.6, -0.5, 2.45, 1.25, CHARACTER_RADIUS),
  rectCenter(0.75, -0.5, 0.7, 2.1, CHARACTER_RADIUS),

  // BU1 Workstations (around [-6.8, -4.8]) & Planter Divider
  rectCenter(-7.8, -5.85, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(-5.8, -5.85, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(-7.8, -3.75, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(-5.8, -3.75, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(-3.55, -4.8, 0.55, 3.65, CHARACTER_RADIUS),

  // BU2 Workstations (around [5.8, -4.8]), Brainstorm Table & Planter Divider
  rectCenter(3.9, -5.85, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(5.9, -5.85, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(3.9, -3.75, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(5.9, -3.75, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(8.95, -5.1, 2.7, 2.7, CHARACTER_RADIUS), // Round table + 4 chairs
  rectCenter(6.4, -1.55, 4.25, 0.55, CHARACTER_RADIUS),

  // BU3 Workstations (around [5.8, 3.6]), Signpost & Ring Light
  rectCenter(4.3, 2.55, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(6.3, 2.55, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(4.3, 4.65, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(6.3, 4.65, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(2.45, 3.6, 0.35, 0.35, CHARACTER_RADIUS),
  rectCenter(9.0, 3.95, 0.55, 0.55, CHARACTER_RADIUS),

  // Studio Corner Potted Plants
  rectCenter(-10.8, -7.8, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(10.4, -7.8, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(10.4, 7.1, 0.75, 0.75, CHARACTER_RADIUS),
  rectCenter(1.4, 6.8, 0.7, 0.7, CHARACTER_RADIUS),

  // BU4 Workstations (around [6.2, 15.6]) & Plants
  rectCenter(5.0, 14.7, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(7.0, 14.7, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(5.0, 16.75, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(7.0, 16.75, 1.65, 1.35, CHARACTER_RADIUS),
  rectCenter(8.8, 13.2, 0.7, 0.7, CHARACTER_RADIUS),
  rectCenter(8.8, 18.0, 0.7, 0.7, CHARACTER_RADIUS)
];

function isPointWalkableRaw(x: number, z: number): boolean {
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

/**
 * Precomputed static walkability grid (1 = walkable, 0 = blocked).
 */
const NAV_GRID: Uint8Array = (() => {
  const grid = new Uint8Array(NAV_COLS * NAV_ROWS);
  for (let r = 0; r < NAV_ROWS; r++) {
    const z = NAV_MIN_Z + (r + 0.5) * NAV_CELL_SIZE;
    for (let c = 0; c < NAV_COLS; c++) {
      const x = NAV_MIN_X + (c + 0.5) * NAV_CELL_SIZE;
      grid[r * NAV_COLS + c] = isPointWalkableRaw(x, z) ? 1 : 0;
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
 * Returns exact ground Y height at world (x, z), smoothly interpolating up the
 * BU3 -> BU4 entry stairs so the character never floats or sinks.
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
 * Checks straight-line clearance between two world coordinates against the nav grid.
 */
function hasLineOfSight(ax: number, az: number, bx: number, bz: number): boolean {
  const dist = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(2, Math.ceil(dist / (NAV_CELL_SIZE * 0.45)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    if (!isPointWalkableRaw(x, z)) return false;
  }
  return true;
}

function findNearestWalkableCell(c0: number, r0: number, maxRadius = 2): { c: number; r: number } | null {
  if (isCellWalkable(c0, r0)) return { c: c0, r: r0 };
  for (let rad = 1; rad <= maxRadius; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = c0 + dc;
        const nr = r0 + dr;
        if (isCellWalkable(nc, nr)) return { c: nc, r: nr };
      }
    }
  }
  return null;
}

export interface OfficePathResult {
  valid: boolean;
  path: THREE.Vector3[];
  destination: THREE.Vector3;
}

/**
 * Computes an obstacle-free, string-pulled path from `from` to `to` using 8-way A*.
 * Rejects points outside walkable areas or deep inside solid obstacles.
 */
export function findOfficePath(from: THREE.Vector3, to: THREE.Vector3): OfficePathResult {
  const startRaw = toGrid(from.x, from.z);
  const startCell = findNearestWalkableCell(startRaw.c, startRaw.r, 3);
  if (!startCell) {
    return { valid: false, path: [], destination: to.clone() };
  }

  // Only allow small edge snap (1 cell = 0.4m) so clicking on furniture/walls stays rejected
  const targetRaw = toGrid(to.x, to.z);
  const goalCell = isPointWalkableRaw(to.x, to.z)
    ? targetRaw
    : findNearestWalkableCell(targetRaw.c, targetRaw.r, 1);

  if (!goalCell || !isCellWalkable(goalCell.c, goalCell.r)) {
    return { valid: false, path: [], destination: to.clone() };
  }

  const destVec = isPointWalkableRaw(to.x, to.z)
    ? new THREE.Vector3(to.x, getSurfaceHeightAt(to.x, to.z), to.z)
    : toWorld(goalCell.c, goalCell.r);

  // Fast-path straight line when clear and on same elevation plane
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
    // Pop lowest fScore index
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

      // Prevent diagonal corner cutting across adjacent obstacles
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

  // Reconstruct raw path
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

  // String-pull / line-of-sight smoothing for natural straight/diagonal runs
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

