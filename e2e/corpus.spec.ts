import { existsSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Requiere `node tools/fetch-corpus.mjs`. Se ejecuta con `pnpm test:corpus`.
const root = 'test-corpus';
test.skip(!process.env.CORPUS, 'Solo con pnpm test:corpus');

const folders = existsSync(root) ? readdirSync(root).filter((name) => name !== 'corrupt') : [];
for (const folder of folders) {
  test(`every ${folder} file opens and becomes playable`, async ({ page }) => {
    test.setTimeout(120_000);
    const crashes: string[] = [];
    let current = '';
    page.on('pageerror', (error) => crashes.push(`${current}: ${error.message}`));
    await page.goto('/');
    const failed: string[] = [];
    for (const name of readdirSync(`${root}/${folder}`)) {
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
