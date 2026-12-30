import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** Copias en formatos que ningún navegador compatible pide, textos, y lo que solo leen los buscadores. */
const SKIP =
  /^(portada\.png|sitemap\.xml)$|\.(txt|md|map|eot|otf|woff)$|^font\/.*\.svg$|^soundfont\/sonivox/;

/** Escribe `sw.js` con la lista de lo que hace falta para funcionar sin conexión. */
export function offline(): Plugin {
  let outDir = '';
  return {
    name: 'gp-reader-offline',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(outDir.length + 1))
        .map((path) => path.replaceAll('\\', '/'))
        .filter((path) => path !== 'sw.js' && !SKIP.test(path))
        .sort()
        .map((path) => {
          const hash = createHash('sha256').update(readFileSync(join(outDir, path)));
          return [path === 'index.html' ? '' : path, hash.digest('hex').slice(0, 12)];
        });
      const source = readFileSync(resolve('src/offline/sw.js'), 'utf8');
      writeFileSync(
        join(outDir, 'sw.js'),
        source.replace('__FILES__', () => JSON.stringify(files)),
      );
    },
  };
}
