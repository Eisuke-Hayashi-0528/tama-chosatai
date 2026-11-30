// 記録再生シーン：ポスターの上に「2年前の結」がホログラムとして現れる
// 座標はポスター基準（ポスターの横幅 = 1、中心が原点、y が上、z がポスターから手前）
import * as THREE from 'three';
import type { YuiFace } from '../Yui';

const HOLO_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const HOLO_FRAG = /* glsl */ `
uniform sampler2D map;
uniform float uOpacity;
uniform float uTime;
uniform float uReveal;
uniform float uTintAmt;
uniform vec3 uTint;
varying vec2 vUv;
float rand(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec2 uv = vUv;
  float row = floor(uv.y * 70.0);
  float g = step(0.975, rand(row + floor(uTime * 9.0))) * (rand(row * 3.1) - 0.5) * 0.05;
  vec4 c = texture2D(map, uv + vec2(g, 0.0));
  float reveal = smoothstep(uReveal + 0.001, uReveal - 0.025, uv.y);
  float scan = 0.92 + 0.08 * sin(uv.y * 520.0 - uTime * 7.0);
  vec3 col = mix(c.rgb, c.rgb * 0.55 + uTint * 0.55, uTintAmt) * scan;
  float edge = smoothstep(0.035, 0.0, abs(uv.y - uReveal)) * step(uReveal, 0.999);
  col += uTint * edge * 1.4;
  float flicker = 0.93 + 0.07 * sin(uTime * 37.0) * sin(uTime * 13.0);
  float a = c.a * uOpacity * reveal * flicker;
  a = max(a, edge * c.a * uOpacity);
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

function holoMaterial(map: THREE.Texture, tintAmt = 0.14) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uOpacity: { value: 0 },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uTintAmt: { value: tintAmt },
      uTint: { value: new THREE.Color('#7DFFD0') }
    },
    vertexShader: HOLO_VERT,
    fragmentShader: HOLO_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

// ポスター（A3縦・1124×1588 の画像）上の位置
export const POSTER_ASPECT = 1588 / 1124;
const HERO = { cx: 0, cy: (794 - 522) / 1124, w: 984 / 1124, h: 420 / 1124 };
// 結が立つ高さ（ポスターの中ほど。頭がポスターの上端より下に収まる）
const STAND_Y = -0.2;

type PropName = string;
// 小道具を置く位置（ポスター座標）。props の順番で埋める
const PROP_SLOTS = [
  { w: 0.34, h: 0.255, x: -0.4, y: 0.5, rz: 0.06 },
  { w: 0.26, h: 0.3, x: 0.4, y: 0.52, rz: -0.08 },
  { w: 0.34, h: 0.16, x: 0.38, y: 0.28, rz: -0.05 },
  { w: 0.34, h: 0.255, x: -0.4, y: 0.22, rz: 0.04 }
];

export class RecordScene {
  root = new THREE.Group();
  private yui: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private yuiTex: Map<string, THREE.Texture>;
  private face: YuiFace = 'normal';
  private talking = false;
  private blink = 0;
  private nextBlink = 2;
  private mouth = 0;
  private mouthT = 0;
  private appearT = -1; // 0→1 で出現、-1 は非表示
  private leaving = false;
  private props = new Map<PropName, THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>();
  private propTarget: PropName | null = null;
  private windowMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private windowFrame: THREE.LineSegments;
  private windowOn = false;
  private ring: THREE.Mesh;
  private ring2: THREE.Mesh;
  private beam: THREE.Mesh;
  private dust: THREE.Points;
  private presence = 0; // 全体の出現度合い

  constructor(yuiTex: Map<string, THREE.Texture>, tex: { hills: THREE.Texture; ring: THREE.Texture; props: { id: string; tex: THREE.Texture; aspect: number }[] }) {
    this.yuiTex = yuiTex;

    // 窓（ポスターの3D画像の部分に、多摩の丘が映る）
    this.windowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(HERO.w, HERO.h),
      new THREE.MeshBasicMaterial({ map: tex.hills, transparent: true, opacity: 0, depthWrite: false })
    );
    this.windowMesh.position.set(HERO.cx, HERO.cy, 0.004);
    const fr = new THREE.EdgesGeometry(new THREE.PlaneGeometry(HERO.w, HERO.h));
    this.windowFrame = new THREE.LineSegments(fr, new THREE.LineBasicMaterial({ color: '#7DFFD0', transparent: true, opacity: 0 }));
    this.windowFrame.position.copy(this.windowMesh.position);
    this.root.add(this.windowMesh, this.windowFrame);

    // 光の輪（ポスター面に広がる投影の起点）
    const ringMat = new THREE.MeshBasicMaterial({ map: tex.ring, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), ringMat);
    this.ring.position.set(0, STAND_Y + 0.02, 0.01);
    this.ring2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), ringMat.clone());
    this.ring2.position.copy(this.ring.position);
    this.root.add(this.ring, this.ring2);

    // ポスターから立ちのぼる光
    const beamMat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
      vertexShader: HOLO_VERT,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; uniform float uTime; varying vec2 vUv;
        void main(){
          float x = abs(vUv.x - 0.5) * 2.0;
          float a = (1.0 - x) * (1.0 - x) * (1.0 - vUv.y) * uOpacity;
          a *= 0.75 + 0.25 * sin(vUv.y * 40.0 - uTime * 4.0);
          gl_FragColor = vec4(0.55, 1.0, 0.85, a * 0.55);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.9), beamMat);
    this.beam.position.set(0, STAND_Y + 0.45, 0.08);
    this.root.add(this.beam);

    // 結（ホログラム）
    const H = 0.72;
    this.yui = new THREE.Mesh(new THREE.PlaneGeometry((H * 600) / 900, H), holoMaterial(this.currentTex(), 0.08));
    this.yui.position.set(0, STAND_Y + H / 2 + 0.01, 0.13);
    this.yui.renderOrder = 3;
    this.root.add(this.yui);

    // 小道具（結の横に浮かぶ記録）
    const mk = (name: PropName, w: number, h: number, x: number, y: number, rz: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), holoMaterial(tex.props.find((p) => p.id === name)!.tex, 0.12));
      m.position.set(x, y, 0.2);
      m.rotation.set(0, x > 0 ? -0.25 : 0.25, rz);
      m.userData.base = m.position.clone();
      m.renderOrder = 4;
      this.root.add(m);
      this.props.set(name, m);
    };
    tex.props.forEach((p, i) => {
      const s = PROP_SLOTS[i % PROP_SLOTS.length];
      mk(p.id, s.w, s.w / p.aspect, s.x, s.y, s.rz);
    });

    // 舞う光の粒
    const N = 120;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.6;
      pos[i * 3 + 1] = Math.random() * 0.9;
      pos[i * 3 + 2] = 0.05 + Math.random() * 0.2;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(
      dg,
      new THREE.PointsMaterial({ color: '#B8FFE4', size: 0.008, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.dust.position.set(0, STAND_Y, 0);
    this.root.add(this.dust);
  }

  private currentTex() {
    return this.yuiTex.get(`${this.face}|${this.blink > 0 ? 1 : 0}|${this.mouth}`)!;
  }

  appear() {
    this.appearT = 0;
    this.leaving = false;
  }
  leave() {
    this.leaving = true;
  }
  get visible() {
    return this.appearT >= 1 && !this.leaving;
  }
  setFace(f: YuiFace) {
    this.face = f;
  }
  setTalking(v: boolean) {
    this.talking = v;
  }
  showProp(p: PropName | null) {
    this.propTarget = p;
  }
  showWindow(v: boolean) {
    this.windowOn = v;
  }
  reset() {
    this.appearT = -1;
    this.leaving = false;
    this.presence = 0;
    this.propTarget = null;
    this.windowOn = false;
    this.talking = false;
  }

  update(dt: number, t: number) {
    // 出現・退場
    if (this.appearT >= 0 && this.appearT < 1 && !this.leaving) this.appearT = Math.min(1, this.appearT + dt / 1.8);
    if (this.leaving) this.appearT = Math.max(0, this.appearT - dt / 1.4);
    const a = this.appearT < 0 ? 0 : this.appearT;
    this.presence += ((this.appearT >= 0 && !(this.leaving && a <= 0) ? 1 : 0) - this.presence) * Math.min(1, dt * 3);

    // まばたき・口パク
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0.13;
      this.nextBlink = 2.6 + Math.random() * 2.6;
    }
    if (this.blink > 0) this.blink -= dt;
    if (this.talking) {
      this.mouthT += dt;
      if (this.mouthT > 0.13) {
        this.mouthT = 0;
        this.mouth = this.mouth ? 0 : Math.random() < 0.8 ? 1 : 0;
      }
    } else this.mouth = 0;

    const m = this.yui.material;
    m.uniforms.map.value = this.currentTex();
    m.uniforms.uTime.value = t;
    m.uniforms.uReveal.value = a < 1 ? THREE.MathUtils.smoothstep(a, 0, 1) * 1.02 : 1.02;
    m.uniforms.uOpacity.value = Math.min(1, a * 1.4);
    // 呼吸とわずかな揺れ
    this.yui.position.x = Math.sin(t * 0.6) * 0.004;
    this.yui.scale.y = 1 + Math.sin(t * 1.8) * 0.004;

    // 小道具
    this.props.forEach((p, name) => {
      const on = this.propTarget === name && a >= 1 && !this.leaving;
      const u = p.material.uniforms;
      u.uTime.value = t;
      u.uOpacity.value += ((on ? 1 : 0) - u.uOpacity.value) * Math.min(1, dt * 4);
      u.uReveal.value = 1.02;
      const base = p.userData.base as THREE.Vector3;
      p.position.y = base.y + Math.sin(t * 1.3 + base.x * 5) * 0.012 + (1 - u.uOpacity.value) * -0.05;
      p.visible = u.uOpacity.value > 0.01;
    });

    // 窓
    const wm = this.windowMesh.material;
    wm.opacity += ((this.windowOn && a > 0 ? 0.92 : 0) - wm.opacity) * Math.min(1, dt * 1.5);
    (this.windowFrame.material as THREE.LineBasicMaterial).opacity = wm.opacity * 0.9;

    // 光の輪・光柱・粒
    const pr = this.presence;
    (this.ring.material as THREE.MeshBasicMaterial).opacity = pr * 0.9;
    (this.ring2.material as THREE.MeshBasicMaterial).opacity = pr * 0.6;
    this.ring.rotation.z = t * 0.25;
    this.ring2.rotation.z = -t * 0.4;
    const bu = (this.beam.material as THREE.ShaderMaterial).uniforms;
    bu.uOpacity.value = pr * (a < 1 ? 1 : 0.45);
    bu.uTime.value = t;
    const dm = this.dust.material as THREE.PointsMaterial;
    dm.opacity = pr * 0.8;
    const pos = this.dust.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + dt * (0.05 + (i % 7) * 0.01);
      if (y > 0.95) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
}
