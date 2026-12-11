import {defineConfig} from 'vite';

// Relative bundles work at /games/farm/ and keep the local preview usable.
export default defineConfig({
  base:'./',
  build:{rolldownOptions:{input:'classic.html'}},
});
