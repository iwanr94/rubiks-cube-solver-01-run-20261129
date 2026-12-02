// pruning.ts — Breadth-first pruning tables for the two-phase search.
// Each table holds the exact distance (in the projected coordinate space)
// from the solved state, so the search heuristic never overestimates.
// Phase 1: (slice, twist) and (slice, flip). Phase 2: (corner perm,
// slice perm) and (UD-edge perm, slice perm). All tables are generated
// at startup from the coordinate move tables, never shipped as data.

import type { CoordTables } from "./coords.ts";

export interface PruningTables {
  sliceTwist: Uint8Array; // [495 * 2187]
  sliceFlip: Uint8Array; // [495 * 2048]
  cpSlice: Uint8Array; // [40320 * 24]
  epSlice: Uint8Array; // [40320 * 24]
}

// BFS over state pairs (a, b): state id = a * strideB + b.
function bfsPairs(
  nA: number,
  strideB: number,
  moveA: Int32Array,
  moveB: Int32Array,
  nMoves: number,
): Uint8Array {
  const n = nA * strideB;
  const dist = new Uint8Array(n).fill(255);
  const queue = new Int32Array(n);
  dist[0] = 0;
  let head = 0;
  let tail = 0;
  queue[tail++] = 0;
  while (head < tail) {
    const s = queue[head++];
    const d = dist[s];
    const a = Math.floor(s / strideB);
    const b = s % strideB;
    const baseA = a * nMoves;
    const baseB = b * nMoves;
    for (let m = 0; m < nMoves; m++) {
      const ns = moveA[baseA + m] * strideB + moveB[baseB + m];
      if (dist[ns] === 255) {
        dist[ns] = d + 1;
        queue[tail++] = ns;
      }
    }
  }
  return dist;
}

export function buildPruningTables(ct: CoordTables): PruningTables {
  const sliceTwist = bfsPairs(495, 2187, ct.sliceMove, ct.twistMove, 18);
  const sliceFlip = bfsPairs(495, 2048, ct.sliceMove, ct.flipMove, 18);
  const cpSlice = bfsPairs(40320, 24, ct.cpMove, ct.espMove, 10);
  const epSlice = bfsPairs(40320, 24, ct.udMove, ct.espMove, 10);
  return { sliceTwist, sliceFlip, cpSlice, epSlice };
}
