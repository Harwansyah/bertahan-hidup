// Bertahan Hidup — the entry program for make.fun (Node 22, standard library only).
//
// The game itself is the static files under game/: index.html plus its ES
// modules, no library, no network request, so a desktop browser opens it
// offline and plays it. This program is the hand-in step: it copies game/
// and screenshots/ from beside this file into the output directory and
// writes dossier.json there with the vendored make.fun library — the
// summary the judge reads. Run it locally with:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// and serve the game for play-testing with `node serve.ts`, then open
// http://localhost:8080. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output; inside it, the grader's own /output is the default.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: the text budget shapes the dossier's bytes; the rest
// refuse an entry the scorer would refuse — more than 4 screenshots or one
// over 256 KiB, more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal it meets. A local run is where
  // you read what it refused: print the plain checks below, then its words.
  console.error(`main.ts: no dossier.json written:\n${refusalLines(outDir).join('\n')}\n(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}

// A short list of the plain problems this entry can have, each on its own
// line: a missing game/ or screenshots/, too many or too big screenshots,
// a missing index.html. buildDossier's own message names the first one it
// met; this is the rest, so a local run shows everything at once.
function refusalLines(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing (it is a directory of static files, its index.html at its root)');
  } else if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4): ${shots.join(', ')}`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`dossier cap: screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes (max 262,144)`);
    }
  }
  return found.length > 0 ? found : ['dossier: (no plain problem found above)'];
}
