// TAMA調査隊 AR記録再生（1F 足跡①「出発」）
// モード：AR（ポスター認識）／カメラだけ（ポスターなし）／カメラなし（画面で見る）
import '@fontsource/noto-sans-jp/400.css';
import '@fontsource/noto-sans-jp/700.css';
import '@fontsource/noto-sans-jp/900.css';
import './ar.css';
import * as THREE from 'three';
import ar1F from '../../content/ar/1F.json';
import ar2F from '../../content/ar/2F.json';
import ar3F from '../../content/ar/3F.json';
import { RecordScene, POSTER_ASPECT } from './scene';
import { buildYuiTextures, factoryTexture, hillsTexture, notebookTexture, photoTexture, ringTexture, ticketTexture, townTexture } from './textures';
import { sfx } from '../sound';
import type { YuiFace } from '../Yui';

type Beat = { speaker: 'yui' | 'system' | 'voice'; name?: string; text: string; face?: string; prop?: string; window?: boolean; end?: boolean };
const BASE = new URL('./', location.href).href; // ar/ フォルダ
const params = new URLSearchParams(location.search);
const FLOORS: Record<string, any> = { '1F': ar1F, '2F': ar2F, '3F': ar3F };
const content: any = FLOORS[(params.get('floor') || '1F').toUpperCase()] || ar1F;
const beats = content.beats as Beat[];

const root = document.getElementById('ar-root')!;
root.innerHTML = `
  <div class="stage" id="stage"></div>
  <div class="vignette"></div>
  <header class="hud">
    <span class="rec"><i></i><span id="rec-label">${content.recLabel}</span></span>
    <button class="hud-btn" id="close" aria-label="閉じる">×</button>
  </header>
  ${Object.keys((content as any).characterImages || {}).length ? `<span class="img-note">${(content as any).imageNote}</span>` : ''}
  <div class="scan" id="scan">
    <div class="scan-frame"><span></span><span></span><span></span><span></span><div class="scan-line"></div></div>
    <p id="scan-text">${content.floor}のポスター全体を、枠の中に映してください</p>
  </div>
  <div class="sub" id="sub" hidden>
    <div class="sub-name" id="sub-name"></div>
    <p class="sub-text" id="sub-text"></p>
    <span class="sub-next" id="sub-next">▼</span>
  </div>
  <section class="start" id="start">
    <div class="start-card">
      <span class="start-label">調査隊員証　${content.title}</span>
      <h1>${content.footprint}</h1>
      <p class="start-when">${content.when}・${content.place}</p>
      <p class="start-lead">${content.lead}</p>
      <button class="btn" id="go-ar">ポスターにかざして再生</button>
      <button class="btn btn-ghost" id="go-free">ポスターなしでカメラに映す</button>
      <button class="link" id="go-nocam">カメラを使わずに見る</button>
      <p class="start-note" id="start-note"></p>
    </div>
  </section>
  <section class="result" id="result" hidden>
    <div class="result-card">
      <span class="start-label">記録完了</span>
      <h2>${content.result.heading}</h2>
      <ul>${content.result.learned.map((l: string) => `<li>${l}</li>`).join('')}</ul>
      <p class="result-fact"><b>${content.result.factLabel || '多摩の事実'}</b>${content.result.fact}</p>
      <a class="btn" id="continue" href="${content.result.continueUrl}">${content.result.continue}</a>
      <button class="btn btn-ghost" id="replay">${content.result.replay}</button>
    </div>
  </section>
  <div class="loading" id="loading" hidden><div class="spin"></div><p id="loading-text">記録を読み込んでいます…</p></div>
`;
const $ = (id: string) => document.getElementById(id)!;

// ---------------- 共通：シーンとテクスチャ ----------------
let scene: RecordScene | null = null;
async function prepareScene() {
  if (scene) return scene;
  try {
    await document.fonts.load("900 40px 'Noto Sans JP'");
    await document.fonts.load("700 30px 'Noto Sans JP'");
  } catch {
    /* フォントが無くても続行 */
  }
  const yuiTex = await buildYuiTextures((content as any).characterImages, BASE);
  const props = (content.props as any[]).map((p) => {
    if (p.kind === 'photo') return { id: p.id, tex: photoTexture(p.caption), aspect: 480 / 560 };
    if (p.kind === 'ticket') return { id: p.id, tex: ticketTexture(p.from, p.to, p.kindLabel, p.line), aspect: 640 / 300 };
    return { id: p.id, tex: notebookTexture(p.title, p.lines, p.highlight ?? -1), aspect: 640 / 480 };
  });
  const win = content.window === 'factory' ? factoryTexture() : content.window === 'town' ? townTexture() : hillsTexture();
  scene = new RecordScene(yuiTex, { hills: win, ring: ringTexture(), props });
  return scene;
}

// ---------------- 再生（字幕と演技） ----------------
let beatIndex = -1;
let typing: number | undefined;
let typedFull = true;
let autoTimer: number | undefined;
let paused = true;
let finished = false;

function showBeat(i: number) {
  beatIndex = i;
  const b = beats[i];
  if (!b || !scene) return;
  const sub = $('sub');
  sub.hidden = false;
  sub.classList.toggle('system', b.speaker === 'system');
  $('sub-name').innerHTML =
    b.speaker === 'yui' ? `${content.speakerName}<small>${content.speakerSub}</small>` : b.speaker === 'voice' ? `${b.name}<small>${content.speakerSub}</small>` : `${content.systemName}`;
  sub.classList.toggle('voice', b.speaker === 'voice');
  if (b.speaker === 'yui') {
    if (!scene.visible && beatIndex > 0) scene.appear();
    scene.setFace((b.face as YuiFace) || 'normal');
  }
  scene.showProp((b.prop as 'notebook' | 'photo' | 'ticket') || null);
  if (b.window !== undefined) scene.showWindow(!!b.window);
  // タイプライター
  const el = $('sub-text');
  el.textContent = '';
  typedFull = false;
  let n = 0;
  window.clearInterval(typing);
  window.clearTimeout(autoTimer);
  scene.setTalking(b.speaker === 'yui');
  typing = window.setInterval(() => {
    if (paused) return;
    n++;
    el.textContent = b.text.slice(0, n);
    if (n % 2 === 0) sfx.type();
    if (n >= b.text.length) finishTyping();
  }, 55);
}
function finishTyping() {
  const b = beats[beatIndex];
  window.clearInterval(typing);
  $('sub-text').textContent = b.text;
  typedFull = true;
  scene?.setTalking(false);
  scheduleAuto();
}
function scheduleAuto() {
  window.clearTimeout(autoTimer);
  const b = beats[beatIndex];
  autoTimer = window.setTimeout(() => {
    if (paused) return scheduleAuto();
    next();
  }, 1700 + b.text.length * 45);
}
function next() {
  if (!typedFull) return finishTyping();
  const b = beats[beatIndex];
  if (b?.end) return finish();
  sfx.tap();
  // 最初のシステム音声のあとに結が現れる
  if (beatIndex === 0 && scene) {
    scene.appear();
    sfx.reveal();
  }
  showBeat(beatIndex + 1);
}
function finish() {
  if (finished) return;
  finished = true;
  window.clearTimeout(autoTimer);
  scene?.leave();
  scene?.showProp(null);
  $('sub').hidden = true;
  window.setTimeout(() => {
    sfx.correct();
    $('result').hidden = false;
    try {
      localStorage.setItem('tama-demo:ar-' + content.floor, '1');
    } catch {
      /* noop */
    }
  }, 1600);
}
function startPlayback() {
  finished = false;
  scene?.reset();
  $('result').hidden = true;
  paused = false;
  showBeat(0);
}
function setPaused(v: boolean) {
  paused = v;
  document.body.classList.toggle('paused', v);
}
$('sub').addEventListener('click', () => !paused && next());
$('replay').addEventListener('click', () => {
  sfx.tap();
  startPlayback();
});
$('close').addEventListener('click', () => {
  location.href = content.result.continueUrl;
});

// ---------------- モード1：AR（ポスター認識） ----------------
async function startAR() {
  loading(true, 'カメラとARを準備しています…');
  const sc = await prepareScene();
  let MindARThree: any;
  try {
    ({ MindARThree } = await import('mind-ar/dist/mindar-image-three.prod.js'));
  } catch (e) {
    return fail('ARの読み込みに失敗しました。', e);
  }
  const mind = new MindARThree({
    container: $('stage'),
    imageTargetSrc: BASE + content.target,
    uiLoading: 'no',
    uiScanning: 'no',
    uiError: 'no',
    filterMinCF: 0.0001,
    filterBeta: 0.001
  });
  const { renderer, scene: s3, camera } = mind;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const anchor = mind.addAnchor(0);
  // MindAR の座標は「ターゲット画像の横幅 = 1」。原点は画像の中心。
  anchor.group.add(sc.root);
  let started = false;
  anchor.onTargetFound = () => {
    $('scan').hidden = true;
    if (!started) {
      started = true;
      startPlayback();
    } else setPaused(false);
  };
  anchor.onTargetLost = () => {
    $('scan').hidden = false;
    $('scan-text').textContent = '記録が途切れました。ポスターをもう一度映してください';
    if (!finished) setPaused(true);
  };
  try {
    await mind.start();
  } catch (e) {
    return fail('カメラを起動できませんでした。', e);
  }
  loading(false);
  $('scan').hidden = false;
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta());
    sc.update(dt, clock.elapsedTime);
    renderer.render(s3, camera);
  });
}

// ---------------- モード2・3：自前の描画（カメラ映像あり／なし） ----------------
async function startPlain(useCamera: boolean) {
  loading(true, useCamera ? 'カメラを準備しています…' : '記録を読み込んでいます…');
  const sc = await prepareScene();
  const stage = $('stage');
  $('scan').hidden = true;
  if (useCamera) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const v = document.createElement('video');
      v.className = 'cam';
      v.playsInline = true;
      v.muted = true;
      v.srcObject = stream;
      await v.play();
      stage.appendChild(v);
    } catch (e) {
      return fail('カメラを起動できませんでした。', e);
    }
  } else {
    document.body.classList.add('nocam');
  }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.appendChild(renderer.domElement);
  const s3 = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 20);
  s3.add(sc.root);

  // カメラなしのときは、ポスター自体も表示する（実物のポスターの代わり）
  if (!useCamera) {
    const tl = new THREE.TextureLoader();
    tl.load(BASE + content.poster, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1, POSTER_ASPECT), new THREE.MeshBasicMaterial({ map: t }));
      p.renderOrder = -1;
      sc.root.add(p);
    });
  }
  const resize = () => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // 縦長の画面でもポスターの上半分と結が収まる距離
    const fit = w / h < 0.8 ? 1.75 : 1.25;
    camera.position.set(0, 0.3, fit);
    camera.lookAt(0, 0.32, 0);
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);
  loading(false);
  startPlayback();
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    // 手持ちのように、ゆっくり視点がゆれる
    sc.root.rotation.y = Math.sin(t * 0.25) * 0.12;
    sc.root.rotation.x = Math.sin(t * 0.18) * 0.03;
    sc.update(dt, t);
    renderer.render(s3, camera);
  });
}

// ---------------- 開始画面 ----------------
function hideStart() {
  $('start').hidden = true;
  document.body.classList.add('playing');
}
$('go-ar').addEventListener('click', () => {
  sfx.unlock();
  sfx.tap();
  hideStart();
  startAR();
});
$('go-free').addEventListener('click', () => {
  sfx.unlock();
  sfx.tap();
  hideStart();
  startPlain(true);
});
$('go-nocam').addEventListener('click', () => {
  sfx.unlock();
  sfx.tap();
  hideStart();
  startPlain(false);
});
if (!navigator.mediaDevices?.getUserMedia) {
  $('start-note').textContent = 'この端末・ブラウザではカメラが使えません。「カメラを使わずに見る」を選んでください。';
}
// 動作確認用：?mode=nocam / ?mode=ar / ?mode=free で開始画面を飛ばす
const mode = params.get('mode');
if (mode === 'nocam') $('go-nocam').click();
else if (mode === 'ar') $('go-ar').click();
else if (mode === 'free') $('go-free').click();

function loading(on: boolean, text?: string) {
  $('loading').hidden = !on;
  if (text) $('loading-text').textContent = text;
}
function fail(msg: string, e: unknown) {
  console.error(e);
  loading(false);
  document.body.classList.remove('playing');
  $('start').hidden = false;
  $('start-note').textContent = `${msg}「カメラを使わずに見る」でも記録を再生できます。（カメラの許可、またはSafari・Chromeで開いているかを確認してください）`;
}
