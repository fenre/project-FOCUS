import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// The base path is set at build time (`--base=/focus/`) so the app can live under a sub-path.
export default defineConfig({
  plugins: [preact()],
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
