// main.ts — hands Glasswater Dawn in: copies game/ and screenshots/ from
// this repository into the output directory and writes dossier.json with
// the kit's own buildDossier, so the dossier matches byte for byte.
// Runs on plain Node (>= 22.18): `node main.ts`, with MAKEFUN_OUTPUT_DIR
// standing in for /output outside the grader.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps this bounty grades under (RULES.txt, "The gate" / "The dossier").
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function emptyContents(dir: string): void {
  // Empty the folder's contents, never the folder itself: the grader owns
  // /output and may have it mounted.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ next to main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

function main(): void {
  emptyContents(outputDir);
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Glasswater Dawn handed in: dossier.json ${dossier.length} bytes -> ${outputDir}`);
}

main();
