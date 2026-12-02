// cube.ts — Cubie-cube state, the 18 moves, and facelet parsing.
// Standard Kociemba scheme (corners URF UFL ULB UBR DFR DLF DBL DRB,
// edges UR UF UL UB DR DF DL DB FR FL BL BR). A facelet string lists the
// faces U R F D L B, 9 facelets each, row-major as seen in the net.

export interface CubieCube {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

export function solvedCube(): CubieCube {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function isSolved(c: CubieCube): boolean {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

export const MOVE_NAMES = [
  "U", "U2", "U'", "R", "R2", "R'", "F", "F2", "F'",
  "D", "D2", "D'", "L", "L2", "L'", "B", "B2", "B'",
];

export function moveFace(m: number): number {
  return (m / 3) | 0;
}

export function facesOpposite(a: number, b: number): boolean {
  return ((a + 3) % 6) === b;
}

export interface MoveTable {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

// Clockwise quarter turns. cp[i] / ep[i] name the position whose cubie
// moves to position i; co[i] / eo[i] name the twist added there.
const BASE_CP: number[][] = [
  [3, 0, 1, 2, 4, 5, 6, 7], // U
  [4, 1, 2, 0, 7, 5, 6, 3], // R
  [1, 5, 2, 3, 0, 4, 6, 7], // F
  [0, 1, 2, 3, 5, 6, 7, 4], // D
  [0, 2, 6, 3, 4, 1, 5, 7], // L
  [0, 1, 3, 7, 4, 5, 2, 6], // B
];

const BASE_CO: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0], // U
  [2, 0, 0, 1, 1, 0, 0, 2], // R
  [1, 2, 0, 0, 2, 1, 0, 0], // F
  [0, 0, 0, 0, 0, 0, 0, 0], // D
  [0, 1, 2, 0, 0, 2, 1, 0], // L
  [0, 0, 1, 2, 0, 0, 2, 1], // B
];

const BASE_EP: number[][] = [
  [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], // U
  [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], // R
  [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], // F
  [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], // D
  [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], // L
  [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], // B
];

const BASE_EO: number[][] = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // U
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // R
  [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0], // F
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // D
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // L
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1], // B
];

function composeMove(first: MoveTable, second: MoveTable): MoveTable {
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    cp[i] = first.cp[second.cp[i]];
    co[i] = (first.co[second.cp[i]] + second.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[i] = first.ep[second.ep[i]];
    eo[i] = (first.eo[second.ep[i]] + second.eo[i]) % 2;
  }
  return { cp, co, ep, eo };
}

// All 18 moves: per face, clockwise, double, counter-clockwise.
export const MOVES: MoveTable[] = (() => {
  const tables: MoveTable[] = [];
  for (let f = 0; f < 6; f++) {
    const base: MoveTable = { cp: BASE_CP[f], co: BASE_CO[f], ep: BASE_EP[f], eo: BASE_EO[f] };
    const dbl = composeMove(base, base);
    const inv = composeMove(dbl, base);
    tables.push(base, dbl, inv);
  }
  return tables;
})();

export function applyMove(c: CubieCube, m: number): CubieCube {
  const t = MOVES[m];
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    cp[i] = c.cp[t.cp[i]];
    co[i] = (c.co[t.cp[i]] + t.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[i] = c.ep[t.ep[i]];
    eo[i] = (c.eo[t.ep[i]] + t.eo[i]) % 2;
  }
  return { cp, co, ep, eo };
}

export function applyMoves(c: CubieCube, moves: number[]): CubieCube {
  let s = c;
  for (const m of moves) s = applyMove(s, m);
  return s;
}

// Facelet positions (0-based) of each corner and edge, in the order of the
// color strings below: the first facelet of a corner is its U/D facelet,
// the first of an edge is its U/D (or F/B for middle edges) facelet.
const CORNER_FACELETS: number[][] = [
  [8, 9, 20], // URF
  [6, 18, 38], // UFL
  [0, 36, 47], // ULB
  [2, 45, 11], // UBR
  [29, 26, 15], // DFR
  [27, 44, 24], // DLF
  [33, 53, 42], // DBL
  [35, 17, 51], // DRB
];

const EDGE_FACELETS: number[][] = [
  [5, 10], // UR
  [7, 19], // UF
  [3, 37], // UL
  [1, 46], // UB
  [32, 16], // DR
  [28, 25], // DF
  [30, 43], // DL
  [34, 52], // DB
  [23, 12], // FR
  [21, 41], // FL
  [50, 39], // BL
  [48, 14], // BR
];

const CORNER_COLORS = ["URF", "UFL", "ULB", "UBR", "DFR", "DLF", "DBL", "DRB"];
const EDGE_COLORS = ["UR", "UF", "UL", "UB", "DR", "DF", "DL", "DB", "FR", "FL", "BL", "BR"];

function sortedKey(s: string): string {
  return s.split("").sort().join("");
}

export function parseFacelets(s: string): CubieCube {
  if (s.length !== 54) throw new Error("facelet string must be 54 chars");
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    const f = CORNER_FACELETS[i];
    const key = sortedKey(s[f[0]] + s[f[1]] + s[f[2]]);
    let cubie = -1;
    for (let j = 0; j < 8; j++) {
      if (sortedKey(CORNER_COLORS[j]) === key) { cubie = j; break; }
    }
    if (cubie < 0) throw new Error("bad corner at position " + i);
    cp[i] = cubie;
    let ori = 0;
    for (let j = 0; j < 3; j++) {
      if (s[f[j]] === "U" || s[f[j]] === "D") { ori = j; break; }
    }
    co[i] = ori;
  }
  for (let i = 0; i < 12; i++) {
    const f = EDGE_FACELETS[i];
    const key = sortedKey(s[f[0]] + s[f[1]]);
    let edge = -1;
    for (let j = 0; j < 12; j++) {
      if (sortedKey(EDGE_COLORS[j]) === key) { edge = j; break; }
    }
    if (edge < 0) throw new Error("bad edge at position " + i);
    ep[i] = edge;
    // Orientation is cubie-relative: 0 when the cubie's own primary
    // colour (U/D for the eight U/D edges, F/B for the four slice
    // edges) sits on the position's primary facelet (U/D for i < 8,
    // F/B for i >= 8). That is what makes toFacelets its exact inverse.
    eo[i] = s[f[0]] === EDGE_COLORS[edge][0] ? 0 : 1;
  }
  return { cp, co, ep, eo };
}

export function toFacelets(c: CubieCube): string {
  const out = new Array(54);
  // Face centers never move.
  out[4] = "U";
  out[13] = "R";
  out[22] = "F";
  out[31] = "D";
  out[40] = "L";
  out[49] = "B";
  for (let i = 0; i < 8; i++) {
    const f = CORNER_FACELETS[i];
    const cols = CORNER_COLORS[c.cp[i]];
    for (let j = 0; j < 3; j++) out[f[j]] = cols[(j - c.co[i] + 3) % 3];
  }
  for (let i = 0; i < 12; i++) {
    const f = EDGE_FACELETS[i];
    const cols = EDGE_COLORS[c.ep[i]];
    out[f[0]] = cols[c.eo[i]];
    out[f[1]] = cols[1 - c.eo[i]];
  }
  return out.join("");
}
