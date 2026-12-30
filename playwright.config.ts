import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const systemChromium = '/usr/bin/chromium';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  // El audio se mide en tiempo real: demasiados navegadores a la vez falsean la medida.
  workers: 3,
  reporter: 'line',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1360, height: 850 },
    launchOptions: {
      executablePath: existsSync(systemChromium) ? systemChromium : undefined,
      args: ['--mute-audio'],
    },
  },
  // Contra el build de producción: la fuente musical ya falló solo ahí.
  webServer: { command: 'pnpm build && pnpm preview', port: 4173, reuseExistingServer: false },
});
