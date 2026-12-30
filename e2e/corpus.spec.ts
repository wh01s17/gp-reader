import { existsSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Requiere `node tools/fetch-corpus.mjs`. Se ejecuta con `pnpm test:corpus`.
const root = 'test-corpus';
test.skip(!process.env.CORPUS, 'Solo con pnpm test:corpus');

const folders = existsSync(root) ? readdirSync(root).filter((name) => name !== 'corrupt') : [];
/** Por tandas: una carpeta de 150 archivos no cabe en el tiempo de una prueba. */
const BATCH = 25;
const batches = folders.flatMap((folder) => {
  const names = readdirSync(`${root}/${folder}`).sort();
  return Array.from({ length: Math.ceil(names.length / BATCH) }, (_, i) => ({
    folder,
    part: i + 1,
    names: names.slice(i * BATCH, (i + 1) * BATCH),
  }));
});
for (const { folder, part, names } of batches) {
  test(`every ${folder} file opens and becomes playable (${part})`, async ({ page }) => {
    test.setTimeout(120_000);
    const crashes: string[] = [];
    let current = '';
    page.on('pageerror', (error) => crashes.push(`${current}: ${error.message}`));
    await page.goto('/');
    const failed: string[] = [];
    for (const name of names) {
      current = name;
      // Cada archivo parte de una página sin canción: así "listo" no puede ser del anterior.
      await page.reload();
      await page.getByTestId('file').setInputFiles(`${root}/${folder}/${name}`);
      const play = page.getByRole('button', { name: 'Reproducir', exact: true });
      const alert = page.getByRole('alert');
      await expect(play.or(alert).first())
        .toBeEnabled({ timeout: 8000 })
        .catch(() => failed.push(`${name}: no quedó listo`));
      if (await alert.isVisible()) failed.push(`${name}: ${await alert.innerText()}`);
    }
    expect([...failed, ...crashes]).toEqual([]);
  });
}
