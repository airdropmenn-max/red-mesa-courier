// Red Mesa Courier — entrypoint. Copies the playable game and its
// screenshots into the output directory the grader provides, then writes
// the judge dossier beside them. Deterministic: same repo, same bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const src = join(root, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(src, join(out, name), { recursive: true, force: true });
}
// The dossier the judge reads: source outline plus the four screenshots,
// built by the kit's own vendor code from this repository root.
const dossier = buildDossier(root, {
  text_max_bytes: 262144,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
const shots = readdirSync(join(out, 'screenshots')).filter((n) => n.endsWith('.jpg')).length;
console.log(`Red Mesa Courier copied to ${out}: game/, ${shots} screenshots, ${dossier.length}-byte dossier`);
