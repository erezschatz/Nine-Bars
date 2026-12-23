// Downloads the MLB game feed that engine/test/mlb.test.ts reads, as MLB sends it, into
// engine/test/. The feed is MLB's data and is not in the repository (task 05): git
// ignores it, and the tests that need it are skipped where it is missing.
//
//   pnpm fetch:game

import { writeFileSync } from 'node:fs';

const GAME = 824094; // Rays at Royals, 1 July 2026

const response = await fetch(`https://statsapi.mlb.com/api/v1.1/game/${GAME}/feed/live`);
if (!response.ok) {
  console.error(`MLB answered ${response.status} for game ${GAME}; nothing was saved.`);
  process.exit(1);
}
const file = new URL(`../engine/test/mlb-${GAME}.json`, import.meta.url);
const bytes = Buffer.from(await response.arrayBuffer());
writeFileSync(file, bytes);
console.log(`engine/test/mlb-${GAME}.json: ${bytes.length} bytes`);
