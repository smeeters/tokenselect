import { defineConfig } from 'vite';

// Interface (index.html). GitHub Pages sert le dossier docs/ de la branche main.
export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    rolldownOptions: { input: { index: './index.html' }, output: { entryFileNames: '[name].js' } },
  },
});
