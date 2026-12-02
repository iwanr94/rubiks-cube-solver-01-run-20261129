// main.ts — Entrypoint: solve every cube in the input set.
// Reads /input/<id>/cube.txt and writes /output/<id>/solution.txt.
// For local testing, MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR override
// the two paths. Runs on Node 22, standard library only.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { solveFacelets } from "./solver.ts";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const ids = readdirSync(INPUT_DIR)
  .filter((name) => {
    try {
      return statSync(join(INPUT_DIR, name)).isDirectory();
    } catch {
      return false;
    }
  })
  .sort();

for (const id of ids) {
  const facelets = readFileSync(join(INPUT_DIR, id, "cube.txt"), "utf8").trim();
  console.error(`[${id}] solving...`);
  const { text } = solveFacelets(facelets);
  const moves = text.trim() ? text.trim().split(/\s+/).length : 0;
  console.error(`[${id}] solved in ${moves} moves`);
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, "solution.txt"), text + "\n", "utf8");
}

console.error(`done: ${ids.length} cubes solved`);
