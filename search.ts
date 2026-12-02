// search.ts — Two-phase search (Kociemba's algorithm).
// Outer loop over the phase-1 depth d1, shortest first. For each d1, a
// depth-first search over coordinates only reaches G1 in exactly d1
// moves; at each G1 state the phase-2 search runs with a budget that can
// only improve the best total found so far. The loop stops as soon as d1
// can no longer beat the best total, so the result is the shortest
// two-phase solution. Fully deterministic: no clock, no randomness.

import {
  applyMove,
  moveFace,
  facesOpposite,
  type CubieCube,
} from "./cube.ts";
import {
  coToTwist,
  eoToFlip,
  epToSlice,
  cpToCoord,
  epToUdCoord,
  epToSlicePermCoord,
  PHASE2_MOVE_INDEX,
  type CoordTables,
} from "./coords.ts";
import type { PruningTables } from "./pruning.ts";

export interface SolverTables {
  ct: CoordTables;
  pt: PruningTables;
}

export function h1(twist: number, flip: number, slice: number, pt: PruningTables): number {
  const a = pt.sliceTwist[slice * 2187 + twist];
  const b = pt.sliceFlip[slice * 2048 + flip];
  return a > b ? a : b;
}

export function h2(cp: number, ud: number, esp: number, pt: PruningTables): number {
  const a = pt.cpSlice[cp * 24 + esp];
  const b = pt.epSlice[ud * 24 + esp];
  return a > b ? a : b;
}

// Depth-first phase-2 search. Appends the found moves to `path`.
function phase2Dfs(
  cp: number,
  ud: number,
  esp: number,
  depth: number,
  maxDepth: number,
  prevFace: number,
  path: number[],
  tables: SolverTables,
): boolean {
  const h = h2(cp, ud, esp, tables.pt);
  if (h === 0) return true;
  if (depth + h > maxDepth) return false;
  const ct = tables.ct;
  for (let k = 0; k < 10; k++) {
    const m = PHASE2_MOVE_INDEX[k];
    const f = moveFace(m);
    if (f === prevFace) continue;
    if (prevFace >= 0 && facesOpposite(f, prevFace) && f < prevFace) continue;
    const ncp = ct.cpMove[cp * 10 + k];
    const nud = ct.udMove[ud * 10 + k];
    const nesp = ct.espMove[esp * 10 + k];
    path.push(m);
    if (phase2Dfs(ncp, nud, nesp, depth + 1, maxDepth, f, path, tables)) return true;
    path.pop();
  }
  return false;
}

// Phase-2 search with its own iterative deepening, up to maxDepth.
function phase2Solve(
  cp: number,
  ud: number,
  esp: number,
  maxDepth: number,
  tables: SolverTables,
): number[] | null {
  const start = h2(cp, ud, esp, tables.pt);
  for (let lim = start; lim <= maxDepth; lim++) {
    const path: number[] = [];
    if (phase2Dfs(cp, ud, esp, 0, lim, -1, path, tables)) return path;
  }
  return null;
}

// Depth-first phase-1 search over coordinates only, to exactly depth d1.
// Calls onG1 with the prefix whenever a G1 state is reached at depth d1.
function phase1Dfs(
  twist: number,
  flip: number,
  slice: number,
  depth: number,
  d1: number,
  prevFace: number,
  path: number[],
  tables: SolverTables,
  onG1: (prefix: number[]) => void,
): void {
  const h = h1(twist, flip, slice, tables.pt);
  if (depth + h > d1) return;
  if (depth === d1) {
    if (h === 0) onG1(path);
    return;
  }
  const ct = tables.ct;
  for (let m = 0; m < 18; m++) {
    const f = moveFace(m);
    if (f === prevFace) continue;
    if (prevFace >= 0 && facesOpposite(f, prevFace) && f < prevFace) continue;
    const nt = ct.twistMove[twist * 18 + m];
    const nf = ct.flipMove[flip * 18 + m];
    const ns = ct.sliceMove[slice * 18 + m];
    path.push(m);
    phase1Dfs(nt, nf, ns, depth + 1, d1, f, path, tables, onG1);
    path.pop();
  }
}

export function solveCubie(cube: CubieCube, tables: SolverTables): number[] {
  const twist = coToTwist(cube.co);
  const flip = eoToFlip(cube.eo);
  const slice = epToSlice(cube.ep);
  const h1min = h1(twist, flip, slice, tables.pt);
  let best = Infinity;
  let bestMoves: number[] | null = null;
  for (let d1 = h1min; d1 <= 12; d1++) {
    if (d1 >= best) break;
    const path: number[] = [];
    phase1Dfs(twist, flip, slice, 0, d1, -1, path, tables, (prefix) => {
      // Replay the prefix to get the G1 cubie state, then solve phase 2.
      let state = cube;
      for (const m of prefix) state = applyMove(state, m);
      const cp = cpToCoord(state.cp);
      const ud = epToUdCoord(state.ep);
      const esp = epToSlicePermCoord(state.ep);
      const budget = Math.min(18, best - d1 - 1);
      if (budget < 0) return;
      const p2 = phase2Solve(cp, ud, esp, budget, tables);
      if (p2) {
        const total = d1 + p2.length;
        if (total < best) {
          best = total;
          bestMoves = [...prefix, ...p2];
        }
      }
    });
  }
  if (bestMoves) return bestMoves;
  throw new Error("no solution found");
}
