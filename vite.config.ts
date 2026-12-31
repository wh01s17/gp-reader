import { alphaTab } from '@coderline/alphatab-vite';
import vue from '@vitejs/plugin-vue';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { version } from './package.json';
import { offline } from './tools/offline';

/**
 * En caliente solo se cambian componentes y estilos. La sesión, el store y el motor viven mientras viva la
 * página: con una mitad vieja y otra nueva, los botones dejan de responder sin ningún aviso.
 */
const reloadOnLogic = (): Plugin => ({
  name: 'reload-on-logic',
  apply: 'serve',
  handleHotUpdate({ file, server }) {
    if (!file.includes('/src/') || !file.endsWith('.ts') || file.endsWith('.test.ts')) return;
    server.ws.send({ type: 'full-reload' });
    return [];
  },
});

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [vue(), reloadOnLogic(), alphaTab(), offline()],
  // alphaTab is loaded on demand; its size is known and accepted.
  build: { chunkSizeWarningLimit: 2000 },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts'],
    // Las que recorren todos los comandos tardan más con el equipo ocupado.
    testTimeout: 20_000,
  },
});
