// coords.ts — Two-phase coordinates and their move tables.
// Phase 1: twist (corner orientation, 2187), flip (edge orientation, 2048),
// slice (positions of the 4 middle-layer edges, 495). Phase 2 (inside the
// subgroup where all orientations are 0 and slice edges stay in the slice):
// corner permutation (40320), UD-edge permutation (40320), slice-edge
// permutation (24). Every table here is generated from the move tables in
// cube.ts, never copied from anywhere else.

import { MOVES } from "./cube.ts";

export function binom(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

export function coToTwist(co: number[]): number {
  let t = 0;
  for (let i = 6; i >= 0; i--) t = t * 3 + co[i];
  return t;
}

export function twistToCo(t: number): number[] {
  const co = [0, 0, 0, 0, 0, 0, 0, 0];
  let s = 0;
  for (let i = 0; i < 7; i++) {
    co[i] = t % 3;
    s += co[i];
    t = Math.floor(t / 3);
  }
  co[7] = (3 - (s % 3)) % 3;
  return co;
}

export function eoToFlip(eo: number[]): number {
  let f = 0;
  for (let i = 10; i >= 0; i--) f = f * 2 + eo[i];
  return f;
}

export function flipToEo(f: number): number[] {
  const eo = new Array(12).fill(0);
  let s = 0;
  for (let i = 0; i < 11; i++) {
    eo[i] = f & 1;
    s += eo[i];
    f >>= 1;
  }
  eo[11] = s % 2;
  return eo;
}

// Combinatorial rank of the 4 positions holding slice edges (cubies 8..11).
// The solved set {8,9,10,11} ranks 0.
export function epToSlice(ep: number[]): number {
  const pos: number[] = [];
  for (let p = 0; p < 12; p++) if (ep[p] >= 8) pos.push(p);
  let r = 0;
  for (let k = 0; k < 4; k++) r += binom(11 - pos[3 - k], k + 1);
  return r;
}

export function sliceToPositions(s: number): number[] {
  const q = [0, 0, 0, 0];
  let r = s;
  for (let k = 3; k >= 0; k--) {
    let v = k;
    while (binom(v + 1, k + 1) <= r) v++;
    q[k] = v;
    r -= binom(v, k + 1);
  }
  return [11 - q[3], 11 - q[2], 11 - q[1], 11 - q[0]];
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

// Lehmer code of a permutation (0..n!-1).
export function permToCoord(p: number[]): number {
  const n = p.length;
  let c = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) s++;
    c = c * (n - i) + s;
  }
  return c;
}

export function coordToPerm(c: number, n: number): number[] {
  const p: number[] = [];
  const avail: number[] = [];
  for (let i = 0; i < n; i++) avail.push(i);
  let x = c;
  for (let i = 0; i < n; i++) {
    const f = factorial(n - 1 - i);
    const s = Math.floor(x / f);
    x %= f;
    p.push(avail.splice(s, 1)[0]);
  }
  return p;
}

export function cpToCoord(cp: number[]): number {
  return permToCoord(cp);
}

export function coordToCp(c: number): number[] {
  return coordToPerm(c, 8);
}

export function epToUdCoord(ep: number[]): number {
  return permToCoord(ep.slice(0, 8));
}

export function udCoordToEp(c: number): number[] {
  const p = coordToPerm(c, 8);
  return [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], 8, 9, 10, 11];
}

export function epToSlicePermCoord(ep: number[]): number {
  return permToCoord([ep[8] - 8, ep[9] - 8, ep[10] - 8, ep[11] - 8]);
}

export function slicePermCoordToEp(c: number): number[] {
  const p = coordToPerm(c, 4);
  return [0, 1, 2, 3, 4, 5, 6, 7, p[0] + 8, p[1] + 8, p[2] + 8, p[3] + 8];
}

// Phase-2 moves only (quarter turns of U/D, half turns of R/L/F/B):
// indices into the 18-move list.
export const PHASE2_MOVE_INDEX = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];

export interface CoordTables {
  twistMove: Int32Array; // [2187 * 18]
  flipMove: Int32Array; // [2048 * 18]
  sliceMove: Int32Array; // [495 * 18]
  cpMove: Int32Array; // [40320 * 10] phase-2 moves
  udMove: Int32Array; // [40320 * 10] phase-2 moves
  espMove: Int32Array; // [24 * 10] phase-2 moves
}

export function buildCoordTables(): CoordTables {
  const twistMove = new Int32Array(2187 * 18);
  for (let t = 0; t < 2187; t++) {
    const co = twistToCo(t);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m];
      const nc = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let i = 0; i < 8; i++) nc[i] = (co[mv.cp[i]] + mv.co[i]) % 3;
      twistMove[t * 18 + m] = coToTwist(nc);
    }
  }

  const flipMove = new Int32Array(2048 * 18);
  for (let f = 0; f < 2048; f++) {
    const eo = flipToEo(f);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m];
      const ne = new Array(12).fill(0);
      for (let i = 0; i < 12; i++) ne[i] = (eo[mv.ep[i]] + mv.eo[i]) % 2;
      flipMove[f * 18 + m] = eoToFlip(ne);
    }
  }

  const sliceMove = new Int32Array(495 * 18);
  for (let s = 0; s < 495; s++) {
    const pos = sliceToPositions(s);
    const posSet = new Set(pos);
    const ep = new Array(12);
    let si = 0;
    let ui = 0;
    for (let p = 0; p < 12; p++) {
      if (posSet.has(p)) { ep[p] = 8 + si; si++; } else { ep[p] = ui; ui++; }
    }
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m];
      const ne = new Array(12);
      for (let i = 0; i < 12; i++) ne[i] = ep[mv.ep[i]];
      sliceMove[s * 18 + m] = epToSlice(ne);
    }
  }

  const cpMove = new Int32Array(40320 * 10);
  for (let c = 0; c < 40320; c++) {
    const cp = coordToCp(c);
    for (let k = 0; k < 10; k++) {
      const mv = MOVES[PHASE2_MOVE_INDEX[k]];
      const nc = new Array(8);
      for (let i = 0; i < 8; i++) nc[i] = cp[mv.cp[i]];
      cpMove[c * 10 + k] = permToCoord(nc);
    }
  }

  const udMove = new Int32Array(40320 * 10);
  for (let c = 0; c < 40320; c++) {
    const ep = udCoordToEp(c);
    for (let k = 0; k < 10; k++) {
      const mv = MOVES[PHASE2_MOVE_INDEX[k]];
      const ne = new Array(12);
      for (let i = 0; i < 12; i++) ne[i] = ep[mv.ep[i]];
      udMove[c * 10 + k] = epToUdCoord(ne);
    }
  }

  const espMove = new Int32Array(24 * 10);
  for (let c = 0; c < 24; c++) {
    const ep = slicePermCoordToEp(c);
    for (let k = 0; k < 10; k++) {
      const mv = MOVES[PHASE2_MOVE_INDEX[k]];
      const ne = new Array(12);
      for (let i = 0; i < 12; i++) ne[i] = ep[mv.ep[i]];
      espMove[c * 10 + k] = epToSlicePermCoord(ne);
    }
  }

  return { twistMove, flipMove, sliceMove, cpMove, udMove, espMove };
}
