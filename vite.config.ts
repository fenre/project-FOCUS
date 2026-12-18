import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// The base path is set at build time (`--base=/focus/`) so the app can live under a sub-path.
export default defineConfig({
  plugins: [preact()],
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    // The built site is public while the repo is private (D-023, D-041): no source maps in `dist/`.
    // `npm run dev` serves the TypeScript with its own maps.
    sourcemap: false,
  },
});
