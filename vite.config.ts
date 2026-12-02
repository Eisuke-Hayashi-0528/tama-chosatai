import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

// 相対パスでビルドする（どのURL・サブフォルダに置いても動く）
// mind-ar は古い three の sRGBEncoding を参照するので、読み込み時に取り除く
const mindarFix = {
  name: 'mindar-fix',
  transform(code: string, id: string) {
    if (!id.includes('mindar-image-three')) return null;
    return code.replace('sRGBEncoding as Si,', '').replace('this.renderer.outputEncoding = Si,', '');
  }
};

export default defineConfig({
  base: './',
  plugins: [
    mindarFix,
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'TAMA調査隊 デモ版',
        short_name: 'TAMA調査隊',
        description: '〜TIBに眠る多摩の謎を解け〜',
        lang: 'ja',
        display: 'standalone',
        orientation: 'any',
        background_color: '#F0F8F3',
        theme_color: '#1E3F46',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,webmanifest}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallbackDenylist: [/\/posters\//, /\/ar\//, /\/sign-ar\//],
        globIgnores: ['**/ar/**', '**/sign-ar/**', '**/assets/mindar*', '**/assets/controller*']
      }
    })
  ],
  optimizeDeps: { exclude: ['mind-ar'] },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        posters: resolve(__dirname, 'posters/index.html'),
        ar: resolve(__dirname, 'ar/index.html')
      }
    }
  }
});
