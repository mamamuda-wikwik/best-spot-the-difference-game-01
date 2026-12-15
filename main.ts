// Lantern & Lens — make.fun entrypoint.
//
// The grader runs `node main.ts` and expects an output directory holding
// game/ (the static browser game), screenshots/ (3–4 renders, first is the
// cover) and dossier.json (written by vendor/makefun-game.ts, byte-exact).
//
// Output resolution, in order:
//   1. $MAKEFUN_OUTPUT_DIR, when set (local runs and the dev phase)
//   2. /output, when it exists and is writable (the grader's container)
//   3. a fresh folder under os.tmpdir() — never the current directory,
//      which may be read-only (the grader's final phase runs with cwd=/).

import {
  cpSync, existsSync, mkdirSync, writeFileSync, accessSync, constants, readdirSync, statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

function pickOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv) return fromEnv;
  try {
    accessSync('/output', constants.W_OK);
    return '/output';
  } catch {
    return join(tmpdir(), 'lantern-and-lens-output');
  }
}

const out = pickOutputDir();
mkdirSync(out, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (!existsSync(src)) {
    console.error(`missing ${part}/ beside main.ts — nothing to hand in`);
    process.exit(1);
  }
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);

const shots = readdirSync(join(out, 'screenshots'))
  .filter((name) => /\.(jpe?g|png)$/i.test(name))
  .sort()
  .map((name) => `${name} (${statSync(join(out, 'screenshots', name)).size} bytes)`);
console.log(`Lantern & Lens: game/, screenshots/ and dossier.json (${dossier.length} bytes) -> ${out}`);
console.log(`screenshots: ${shots.join(', ')}`);
