// AR用のテクスチャをキャンバスで描く（画像ファイル不要・オフライン可）
import * as THREE from 'three';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Yui, YuiFace } from '../Yui';

const FONT = "'Noto Sans JP', 'Hiragino Sans', sans-serif";

function tex(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- 結：表情 × まばたき × 口パクのテクスチャを先に作っておく ----
export type YuiKey = `${YuiFace}|${0 | 1}|${0 | 1}`;
export async function buildYuiTextures(images?: Record<string, string>, base = ''): Promise<Map<string, THREE.Texture>> {
  const faces: YuiFace[] = ['normal', 'smile', 'serious', 'soft'];
  const map = new Map<string, THREE.Texture>();
  // 画像（イラストレーターやAIで作った立ち絵）があればそれを使う
  if (images && Object.keys(images).length) {
    const loader = new THREE.TextureLoader();
    const load = (path: string) =>
      new Promise<THREE.Texture>((res, rej) =>
        loader.load(base + path, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          res(t);
        }, undefined, rej)
      );
    const fallback = images.normal || Object.values(images)[0];
    for (const f of faces) {
      const closed = await load(images[f] || fallback);
      const open = images[`${f}-open`] ? await load(images[`${f}-open`]) : closed;
      for (const b of [0, 1]) {
        map.set(`${f}|${b}|0`, closed);
        map.set(`${f}|${b}|1`, open);
      }
    }
    return map;
  }
  const jobs: Promise<void>[] = [];
  for (const f of faces)
    for (const b of [0, 1] as const)
      for (const m of [0, 1] as const) {
        const svg = renderToStaticMarkup(createElement(Yui, { face: f, blink: !!b, mouth: !!m }));
        jobs.push(
          svgToCanvas(svg, 600, 900).then((c) => {
            map.set(`${f}|${b}|${m}`, tex(c));
          })
        );
      }
  await Promise.all(jobs);
  return map;
}

function svgToCanvas(svg: string, w: number, h: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0, w, h);
      resolve(c);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// ---- 窓に映る多摩の丘 ----
export function hillsTexture() {
  const W = 1024,
    H = 640;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#9FD3E6');
  sky.addColorStop(0.55, '#F6E7C8');
  sky.addColorStop(1, '#F3C9A0');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // 夕日
  const sun = g.createRadialGradient(760, 300, 10, 760, 300, 160);
  sun.addColorStop(0, 'rgba(255,240,200,1)');
  sun.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);
  // 遠くの山（高尾・丹沢）
  const ridge = (y: number, amp: number, color: string, seed: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) {
      const v = Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2) * amp * 0.4 + Math.sin(x * 0.041 + seed * 3) * amp * 0.12;
      g.lineTo(x, y - v);
    }
    g.lineTo(W, H);
    g.closePath();
    g.fill();
  };
  ridge(330, 50, '#8FB5B3', 1.2);
  ridge(380, 40, '#6FA387', 2.4);
  ridge(440, 34, '#4E9466', 0.6);
  // 杉の木立
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % W;
    const y = 430 + ((i * 53) % 60);
    const h = 26 + ((i * 31) % 22);
    g.fillStyle = i % 3 ? '#2F7D4A' : '#24683C';
    g.beginPath();
    g.moveTo(x, y - h);
    g.lineTo(x - h * 0.32, y);
    g.lineTo(x + h * 0.32, y);
    g.closePath();
    g.fill();
  }
  // 桑畑の畝
  g.fillStyle = '#7FB86A';
  g.fillRect(0, 500, W, H - 500);
  for (let r = 0; r < 9; r++) {
    const y = 510 + r * 15;
    g.strokeStyle = r % 2 ? '#5E9C4C' : '#6DAA58';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= W; x += 22) g.lineTo(x, y + Math.sin(x * 0.02 + r) * 2);
    g.stroke();
    for (let x = (r * 13) % 30; x < W; x += 30) {
      g.fillStyle = '#4F8F3F';
      g.beginPath();
      g.arc(x, y - 4, 5, 0, Math.PI * 2);
      g.fill();
    }
  }
  // 中央線の高架と電車
  g.fillStyle = '#C8C2B8';
  g.fillRect(0, 486, W, 8);
  g.fillStyle = '#F08A3C';
  g.fillRect(120, 468, 300, 18);
  g.fillStyle = '#FFE3C4';
  for (let i = 0; i < 12; i++) g.fillRect(128 + i * 24, 472, 14, 6);
  return tex(c);
}

// ---- 小道具：ノート / 写真 / 切符 ----
export function notebookTexture(title: string, lines: string[], highlight = -1) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 480;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFDF4';
  roundRect(g, 0, 0, 640, 480, 28);
  g.fill();
  g.strokeStyle = 'rgba(120,150,200,.35)';
  g.lineWidth = 2;
  for (let y = 120; y < 470; y += 64) {
    g.beginPath();
    g.moveTo(30, y);
    g.lineTo(610, y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(230,110,110,.5)';
  g.beginPath();
  g.moveTo(70, 0);
  g.lineTo(70, 480);
  g.stroke();
  g.fillStyle = '#2A2230';
  g.font = `900 40px ${FONT}`;
  g.fillText(title, 90, 74);
  g.font = `700 ${lines.some((l) => l.length > 14) ? 28 : 36}px ${FONT}`;
  lines.forEach((l, i) => {
    g.fillStyle = i === highlight || i === highlight + 1 ? '#1F6B38' : '#2A2230';
    g.fillText(l, 90, 160 + i * 64);
  });
  // 強調したい行に丸囲み
  if (highlight >= 0) {
    g.strokeStyle = '#E8735A';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(170, 146 + highlight * 64, 90, 36, -0.05, 0, Math.PI * 2);
    g.stroke();
  }
  return tex(c);
}

export function photoTexture(caption: string) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 560;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFFFF';
  roundRect(g, 0, 0, 480, 560, 16);
  g.fill();
  // 写真部分
  const sky = g.createLinearGradient(0, 30, 0, 430);
  sky.addColorStop(0, '#BFE3F0');
  sky.addColorStop(1, '#F4E9CF');
  g.fillStyle = sky;
  g.fillRect(30, 30, 420, 400);
  g.fillStyle = '#5E9C6E';
  g.beginPath();
  g.moveTo(30, 330);
  g.quadraticCurveTo(200, 170, 450, 300);
  g.lineTo(450, 430);
  g.lineTo(30, 430);
  g.closePath();
  g.fill();
  // 大きな杉
  g.fillStyle = '#2F6E44';
  g.beginPath();
  g.moveTo(360, 120);
  g.lineTo(300, 340);
  g.lineTo(420, 340);
  g.closePath();
  g.fill();
  g.fillStyle = '#6B4A35';
  g.fillRect(352, 340, 16, 40);
  // おばあちゃんと少女のシルエット
  g.fillStyle = '#3A3240';
  g.beginPath();
  g.arc(170, 300, 18, 0, Math.PI * 2);
  g.fill();
  g.fillRect(152, 318, 36, 80);
  g.beginPath();
  g.arc(222, 330, 12, 0, Math.PI * 2);
  g.fill();
  g.fillRect(211, 342, 22, 56);
  g.strokeStyle = '#3A3240';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(186, 345);
  g.lineTo(212, 352);
  g.stroke();
  g.fillStyle = '#2A2230';
  g.font = `700 30px ${FONT}`;
  g.textAlign = 'center';
  g.fillText(caption, 240, 500);
  return tex(c);
}

export function ticketTexture(from: string, to: string, kind: string, line: string) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 300;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 640, 300);
  bg.addColorStop(0, '#E9F2EC');
  bg.addColorStop(1, '#D3E6DA');
  g.fillStyle = bg;
  roundRect(g, 0, 0, 640, 300, 18);
  g.fill();
  g.strokeStyle = '#F08A3C';
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(0, 40);
  g.lineTo(640, 40);
  g.stroke();
  g.fillStyle = '#1E3F46';
  g.font = `700 26px ${FONT}`;
  g.fillText(`${line}　乗車券`, 34, 96);
  g.font = `900 64px ${FONT}`;
  g.fillText(from, 40, 190);
  g.fillText(to, 380, 190);
  g.font = `900 46px ${FONT}`;
  g.fillText('→', 270, 186);
  g.fillStyle = '#E8735A';
  g.font = `900 34px ${FONT}`;
  g.fillText(kind, 40, 262);
  g.fillStyle = '#2B5862';
  g.font = `700 24px ${FONT}`;
  g.fillText('2年前　発売当日限り有効', 300, 262);
  return tex(c);
}

// 足元の光の輪
export function ringTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(256, 256, 60, 256, 256, 256);
  r.addColorStop(0, 'rgba(120,255,200,0)');
  r.addColorStop(0.55, 'rgba(120,255,200,.25)');
  r.addColorStop(0.72, 'rgba(160,255,220,.95)');
  r.addColorStop(0.78, 'rgba(120,255,200,.3)');
  r.addColorStop(1, 'rgba(120,255,200,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(200,255,235,.8)';
  g.lineWidth = 3;
  g.setLineDash([14, 18]);
  g.beginPath();
  g.arc(256, 256, 160, 0, Math.PI * 2);
  g.stroke();
  return tex(c);
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// 窓に映る景色：工場と畑（2F）
export function factoryTexture() {
  const W = 1024,
    H = 640;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#A9D8EE');
  sky.addColorStop(0.6, '#F3EBD3');
  sky.addColorStop(1, '#EAD8B8');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // 遠くの山
  g.fillStyle = '#8DB3A8';
  g.beginPath();
  g.moveTo(0, 330);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, 300 - Math.sin(x * 0.007) * 40 - Math.sin(x * 0.02) * 12);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  // 工場（のこぎり屋根）
  g.fillStyle = '#D9DEE0';
  g.fillRect(80, 300, 520, 170);
  g.fillStyle = '#B9C3C7';
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(80 + i * 86, 300);
    g.lineTo(80 + i * 86 + 60, 250);
    g.lineTo(80 + i * 86 + 86, 300);
    g.fill();
  }
  g.fillStyle = '#7F8D93';
  g.fillRect(500, 180, 34, 130);
  g.fillStyle = '#9FB7C4';
  for (let i = 0; i < 8; i++) g.fillRect(100 + i * 60, 360, 36, 26);
  g.fillStyle = '#F08A3C';
  g.fillRect(280, 410, 120, 60);
  // 畑
  g.fillStyle = '#8CC26F';
  g.fillRect(0, 470, W, H - 470);
  for (let r = 0; r < 8; r++) {
    g.strokeStyle = r % 2 ? '#6FA855' : '#7DB563';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(600, 480 + r * 20);
    g.lineTo(W, 470 + r * 22);
    g.stroke();
  }
  // 国道の車
  g.fillStyle = '#9A9A9A';
  g.fillRect(0, 462, W, 10);
  g.fillStyle = '#3DB166';
  g.fillRect(660, 440, 90, 26);
  g.fillStyle = '#FFFFFF';
  g.fillRect(760, 444, 60, 22);
  return tex(c);
}

// 窓に映る景色：公園と町（3F・立川）
export function townTexture() {
  const W = 1024,
    H = 640;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#F8C99B');
  sky.addColorStop(0.5, '#F9E4C4');
  sky.addColorStop(1, '#E7EFD9');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const sun = g.createRadialGradient(820, 240, 10, 820, 240, 180);
  sun.addColorStop(0, 'rgba(255,236,200,1)');
  sun.addColorStop(1, 'rgba(255,236,200,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, W, H);
  // 町並み
  const blds = [[40, 260, 90], [140, 300, 70], [220, 220, 80], [310, 280, 100], [420, 240, 70], [500, 300, 90]];
  blds.forEach(([x, y, w]) => {
    g.fillStyle = '#C9C3BD';
    g.fillRect(x, y, w, 420 - y);
    g.fillStyle = '#F4E3B8';
    for (let yy = y + 14; yy < 400; yy += 26) for (let xx = x + 10; xx < x + w - 10; xx += 22) g.fillRect(xx, yy, 10, 12);
  });
  // 公園の芝生と木
  g.fillStyle = '#9CCB7E';
  g.beginPath();
  g.moveTo(0, 430);
  g.quadraticCurveTo(500, 380, W, 420);
  g.lineTo(W, H);
  g.lineTo(0, H);
  g.fill();
  for (let i = 0; i < 9; i++) {
    const x = 560 + i * 52,
      y = 410 + (i % 3) * 14;
    g.fillStyle = '#6B4A35';
    g.fillRect(x - 4, y, 8, 30);
    g.fillStyle = i % 2 ? '#4E9A5A' : '#5DAA63';
    g.beginPath();
    g.arc(x, y - 4, 26, 0, Math.PI * 2);
    g.fill();
  }
  // 家族のシルエット
  g.fillStyle = '#3A3240';
  [[200, 470, 16], [230, 478, 12], [258, 470, 16]].forEach(([x, y, r]) => {
    g.beginPath();
    g.arc(x, y, r * 0.55, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x - r * 0.5, y + r * 0.5, r, r * 2.4);
  });
  // モノレール
  g.fillStyle = '#B8B8B8';
  g.fillRect(0, 200, W, 8);
  g.fillStyle = '#FFFFFF';
  g.fillRect(120, 176, 220, 24);
  g.fillStyle = '#F08A3C';
  g.fillRect(120, 192, 220, 6);
  return tex(c);
}
