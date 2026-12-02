// solver.ts — One entry point: facelet string in, move list out.
// Tables are built once per process and reused for every cube.

import { parseFacelets, MOVE_NAMES } from "./cube.ts";
import { buildCoordTables } from "./coords.ts";
import { buildPruningTables } from "./pruning.ts";
import { solveCubie, type SolverTables } from "./search.ts";

let tables: SolverTables | null = null;

export function getTables(): SolverTables {
  if (!tables) {
    const ct = buildCoordTables();
    const pt = buildPruningTables(ct);
    tables = { ct, pt };
  }
  return tables;
}

export function solveFacelets(facelets: string): { moves: number[]; text: string } {
  const cube = parseFacelets(facelets);
  const moves = solveCubie(cube, getTables());
  return { moves, text: moves.map((m) => MOVE_NAMES[m]).join(" ") };
}
