import cascadeLayers from '@csstools/postcss-cascade-layers';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/** The oldest browsers we support, roughly early 2021. Safari 14.1 is iOS 14.5. */
const oldest = ['chrome88', 'edge88', 'firefox85', 'safari14.1', 'ios14.5'];

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  // Older browsers skip everything inside @layer, which is all of Tailwind. This rewrites it as plain CSS.
  // Builds only: on the dev server it drops the color-mix() rules, so test older browsers with a build.
  css: { postcss: { plugins: command === 'build' ? [cascadeLayers()] : [] } },
  build: { target: oldest, cssTarget: oldest },
}));
