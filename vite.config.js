import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {narrationPlugin} from './scripts/narration-api.js';
import {createAssetApiPlugin} from './scripts/asset-api.js';

export default defineConfig({
  plugins: [narrationPlugin(), createAssetApiPlugin()],
  server: {watch: {ignored: ['**/.narration/**', '**/.assets/**']}},
  build: {
    rollupOptions: {
      input: {
        livingDesk: resolve('living-desk.html'),
        designSystem: resolve('design-system.html'),
        director: resolve('director.html'),
        audio: resolve('audio.html'),
        character: resolve('character.html'),
        speech: resolve('speech.html'),
        head: resolve('head.html'),
        talking: resolve('talking.html'),
        facial: resolve('facial.html'),
      },
    },
  },
});
