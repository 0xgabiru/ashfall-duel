// ASHFALL DUEL — the hand-in program, v2 (Node 22, standard library
// only). It copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads,
// through the vendored make.fun library. The grader runs it twice and
// both runs must write the same bytes. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps buildDossier enforces from the inside, restated here so the
// entry fails early with a readable reason instead of a refused dossier.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: no dossier.json written: ${message}`);
  process.exitCode = 1;
}

// Walk a directory tree and count what is inside it: entries and bytes.
// Anything that is not a plain file or directory is refused outright.
function countGameEntries(dir) {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      entries += 1;
      const full = join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) bytes += lstatSync(full).size;
      else throw new Error(`game/${full} is a symbolic link or special file`);
    }
  }
  return { entries, bytes };
}

function listScreenshotFiles(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  const game = countGameEntries(join(out, 'game'));
  const shots = listScreenshotFiles(join(out, 'screenshots'));
  if (game.entries > caps.game_max_files) {
    fail(`game/ holds ${game.entries} files and directories (max ${caps.game_max_files})`);
  } else if (game.bytes > caps.game_max_bytes) {
    fail(`game/ is ${game.bytes} bytes in all (max ${caps.game_max_bytes})`);
  } else if (shots.length > caps.screenshots.max) {
    fail(`screenshots/ holds ${shots.length} files (max ${caps.screenshots.max})`);
  } else {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  }
} catch (err) {
  if (err instanceof DossierError) {
    fail(`buildDossier refuses this entry: ${err.message}`);
  } else {
    throw err;
  }
}

// Keep the imported cap constants referenced so the import stays honest:
// they are the same limits buildDossier enforces from the inside.
void [DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES];
