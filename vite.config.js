import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  plugins: [preact()],
  worker: { format: 'es', rollupOptions: { output: { entryFileNames: 'runner/[name]-[hash].js' } } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    assetsDir: '_app',
    sourcemap: false,
    rollupOptions: {
      input: { main: 'index.html', runner: 'runner/index.html' },
      output: { manualChunks: (id) => (id.includes('/content/') ? 'lessons' : undefined) },
    },
  },
});
