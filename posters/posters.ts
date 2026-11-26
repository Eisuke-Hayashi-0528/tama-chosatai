// A3ポスター3枚を生成（ブラウザで開いて PDF 印刷）
import '@fontsource/noto-sans-jp/400.css';
import '@fontsource/noto-sans-jp/700.css';
import '@fontsource/noto-sans-jp/900.css';
import './posters.css';
import QRCode from 'qrcode';
import { World } from '../src/scene/World';
import config from '../content/config.json';
import story from '../content/story.json';
import posters from '../content/posters.json';
import { resolveAsset, puzzles } from '../src/content';

const pagesEl = document.getElementById('pages')!;
const statusEl = document.getElementById('status')!;

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

async function main() {
  try {
    await document.fonts.ready;
    await Promise.all(['400', '700', '900'].map((w) => document.fonts.load(`${w} 20px "Noto Sans JP"`)));
  } catch {
    /* noop */
  }

  // 3D図版：同じワールドからフロアごとに静止画を作る
  const canvas = document.createElement('canvas');
  const heroes: Record<string, string> = {};
  try {
    const world = new World(canvas, { preserve: true });
    world.renderer.setPixelRatio(2);
    world.resize(1100, 820);
    world.noShift = true;
    for (const p of posters.posters) heroes[p.floor] = world.snapshot('floormap', p.floor, [], 3.2);
    heroes.map = world.snapshot('attract', null, ['2F', '3F'], 2);
    world.dispose();
  } catch (e) {
    console.warn(e);
  }

  const base = config.publicUrl || 'https://example.com/';

  for (const p of posters.posters) {
    const url = `${base}?spot=${p.floor}`;
    const qr = await QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#1E3F46', light: '#FFFFFF' }, errorCorrectionLevel: 'M' });
    const fig = resolveAsset(puzzles[p.floor]?.image || '');
    const page = document.createElement('section');
    page.className = `poster ${p.comingSoon ? 'soon' : 'live'}`;
    page.innerHTML = `
      <header class="p-top">
        <div class="p-brand"><span class="p-mark">●</span>${esc(story.title)}<small>${esc(story.subtitle)}</small></div>
        <div class="p-series">${esc(posters.series)}</div>
      </header>
      <div class="p-floor">
        <span class="p-no">${esc(p.floor)}</span>
        <span class="p-fac">${esc(p.facility)}<small>調査ポイント${esc(p.point)}</small></span>
        ${p.comingSoon ? '<span class="p-soon">Coming soon</span>' : '<span class="p-live">調査可能</span>'}
      </div>
      <div class="p-hero">${heroes[p.floor] ? `<img src="${heroes[p.floor]}" alt="">` : ''}<span class="p-img-note">イメージ</span></div>
      <h1 class="p-headline">${esc(p.headline)}</h1>
      <p class="p-body">${esc(p.body)}</p>
      ${!p.comingSoon && fig?.svg ? `<div class="p-fig">${fig.svg}</div>` : `<div class="p-fig p-fig-soon"><span>?</span><span>?</span><span>?</span></div>`}
      <footer class="p-foot">
        <div class="p-qr">${qr}</div>
        <div class="p-foot-text">
          <b>${esc(posters.qrLabel)}</b>
          <span class="p-url">${esc(url)}</span>
          ${config.publicUrl.includes('example.com') ? '<span class="p-placeholder">※QRは仮（公開URL決定後に差し替え）</span>' : ''}
          <span class="p-meta">${esc(posters.footer)}</span>
        </div>
      </footer>`;
    pagesEl.appendChild(page);
  }
  statusEl.textContent = '準備完了';
  document.body.classList.add('ready');
}
main();
