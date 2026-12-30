import { alphaTab } from '@coderline/alphatab-vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';
import { offline } from './tools/offline';

export default defineConfig({
  plugins: [vue(), alphaTab(), offline()],
  // alphaTab is loaded on demand; its size is known and accepted.
  build: { chunkSizeWarningLimit: 2000 },
  test: { environment: 'happy-dom', include: ['src/**/*.test.ts'] },
});
