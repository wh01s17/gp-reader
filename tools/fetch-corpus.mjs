// Descarga los archivos de prueba de alphaTab a test-corpus/, que git ignora.
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const REPO = 'CoderLine/alphaTab';
const ROOT = 'packages/alphatab/test-data/';
const ref = process.argv[2] ?? 'develop';

const response = await fetch(`https://api.github.com/repos/${REPO}/git/trees/${ref}?recursive=1`);
if (!response.ok) throw new Error(`GitHub respondió ${response.status}`);
const { tree } = await response.json();
const files = tree
  .map((entry) => entry.path)
  .filter(
    (file) =>
      file.startsWith(ROOT) &&
      /^[^/]+\/[^/]+\/test-data\/(guitarpro\d|corrupt|musicxml[^/]*|tabledit|capella)\/[^/]+\.(gp[345x]?|xml|musicxml|mxl|tef|capx)$/.test(
        file,
      ),
  );

let done = 0;
async function worker() {
  for (let file = files.pop(); file; file = files.pop()) {
    const target = path.join('test-corpus', file.slice(ROOT.length));
    if (await stat(target).catch(() => null)) continue;
    const url = `https://raw.githubusercontent.com/${REPO}/${ref}/${file.split('/').map(encodeURIComponent).join('/')}`;
    const download = await fetch(url);
    if (!download.ok) throw new Error(`${file}: ${download.status}`);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, new Uint8Array(await download.arrayBuffer()));
    done += 1;
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`${done} archivos nuevos en test-corpus/`);
