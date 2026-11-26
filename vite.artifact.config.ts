// claude.ai Artifact 用ビルド：1つのHTMLにJS/CSSを全部入れる（PWA・同梱フォントなし）
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { resolve } from 'node:path';

const empty = resolve(__dirname, 'scripts/empty.css');
export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: [{ find: /^@fontsource\/noto-sans-jp\/\d+\.css$/, replacement: empty }]
  },
  build: { outDir: 'dist-artifact', emptyOutDir: true, chunkSizeWarningLimit: 3000 }
});
