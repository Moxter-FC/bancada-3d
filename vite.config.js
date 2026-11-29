import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

// Hash of everything that affects how part thumbnails look; the browser cache of thumbnails is keyed by it.
function partsHash() {
  const h = createHash('sha1');
  const files = [...readdirSync('src/parts').map((f) => 'src/parts/' + f), 'src/scene/kit.js', 'src/thumbs.js'].sort();
  for (const f of files) h.update(readFileSync(f));
  return h.digest('hex').slice(0, 12);
}

export default defineConfig({
  // relative paths: the built site works from any folder (GitHub Pages /repo/, Netlify, a pen drive…)
  base: './',
  define: { __PARTS_HASH__: JSON.stringify(partsHash()) },
  build: {
    target: 'es2022', // top-level await: Chrome 94+, Safari 15+, Firefox 93+,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      // three.js in its own file: it rarely changes, so browsers keep it cached across app updates
      output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined) },
    },
  },
});
