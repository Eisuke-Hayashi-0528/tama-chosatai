// TAMA調査隊 3Dワールド
// 東京のジオラマ盤：東にTIB（3フロアの基地）、西に多摩の丘陵。TIBから多摩へ「つながりの光」が流れる。
// 画面ごとに setMode() でカメラと演出を切り替える。レンダラーは1つだけ使い回す。
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type WorldMode = 'attract' | 'prologue' | 'floormap' | 'puzzle' | 'solved' | 'discovery' | 'record' | 'finale' | 'goal' | 'survey' | 'admin';

const COL = {
  green: 0x3db166,
  green2: 0x31a85b,
  teal: 0x1e3f46,
  mint: 0xdff0e5,
  mint2: 0xf0f8f3,
  coral: 0xe8735a,
  peach: 0xf6c3a8,
  yellow: 0xf2d45c,
  white: 0xffffff
};

const TIB = new THREE.Vector3(21, 0, 1);
const HACHIOJI = new THREE.Vector3(-22, 0, 3);
const FLOOR_H = 1.5;
const FLOOR_W = 5.2;

// ---------- 地形 ----------
function hill(x: number, z: number): number {
  // 西（x<4）ほど丘陵が高くなる。多摩の山並み。
  const w = THREE.MathUtils.smoothstep(-x, -6, 26);
  const n =
    Math.sin(x * 0.32 + 1.3) * Math.cos(z * 0.27 - 0.4) * 0.9 +
    Math.sin(x * 0.11 - z * 0.19) * 1.1 +
    Math.sin(x * 0.61 + z * 0.5) * 0.25;
  let h = w * (1.4 + n) * 1.25;
  // 盆地（八王子・立川あたりは平らに）
  const d1 = Math.hypot(x - HACHIOJI.x, z - HACHIOJI.z);
  h *= THREE.MathUtils.smoothstep(d1, 2.5, 7);
  const d2 = Math.hypot(x + 7, z - 1);
  h *= THREE.MathUtils.smoothstep(d2, 2, 6);
  // 多摩川沿いは低く
  return Math.max(0, h);
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function canvasLabel(text: string, sub: string, color: string, w = 512, h = 160): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  const draw = () => {
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, w, h);
    g.fillStyle = color;
    const r = 36;
    g.beginPath();
    g.moveTo(r, 0);
    g.arcTo(w, 0, w, h, r);
    g.arcTo(w, h, 0, h, r);
    g.arcTo(0, h, 0, 0, r);
    g.arcTo(0, 0, w, 0, r);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `900 78px "Noto Sans JP", sans-serif`;
    g.textBaseline = 'middle';
    g.fillText(text, 34, h / 2 + 2);
    g.font = `700 44px "Noto Sans JP", sans-serif`;
    const tw = g.measureText(sub).width;
    g.globalAlpha = 0.9;
    g.fillText(sub, w - tw - 34, h / 2 + 4);
    g.globalAlpha = 1;
    tex.needsUpdate = true;
  };
  draw();
  try {
    document.fonts?.ready.then(draw);
  } catch {
    /* noop */
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface FloorObj {
  id: string;
  group: THREE.Group;
  glass: THREE.Mesh;
  glassMat: THREE.MeshStandardMaterial;
  edgeMat: THREE.LineBasicMaterial;
  sign: THREE.Mesh;
  lock: THREE.Group;
  baseY: number;
}

interface CamPreset {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  shiftX: number; // 横向き時、被写体を左右にずらす量（画面幅比）
  shiftY: number; // 縦向き時、被写体を上下にずらす量（画面高さ比）
}

export class World {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  private clock = new THREE.Clock();
  private mode: WorldMode = 'attract';
  private modeStart = 0;
  private tweenFrom = { pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 40, shiftX: 0, shiftY: 0 };
  private curTarget = new THREE.Vector3();
  private cur = { shiftX: 0, shiftY: 0 };
  private tweenDur = 2.2;
  private floors: FloorObj[] = [];
  private tower = new THREE.Group();
  private roof = new THREE.Group();
  private beacon!: THREE.Mesh;
  private explode = 0;
  private explodeTarget = 0;
  private highlight: string | null = null;
  private locked = new Set<string>(['2F', '3F']);
  private arcMat!: THREE.ShaderMaterial;
  private arcOpacity = 0;
  private arcOpacityTarget = 0.5;
  private dataDots!: THREE.InstancedMesh;
  private arcCurve!: THREE.QuadraticBezierCurve3;
  private tamaGlow!: THREE.Mesh;
  private tamaGlowMat!: THREE.ShaderMaterial;
  private tamaGlowTarget = 0;
  private tamaGlowV = 0;
  private pin = new THREE.Group();
  private pinRing!: THREE.Mesh;
  private pinBeam!: THREE.Mesh;
  private pinDrop = 0; // 0..1
  private pinVisible = false;
  private train = new THREE.Group();
  private railCurve!: THREE.CatmullRomCurve3;
  private clouds: THREE.Group[] = [];
  private motes!: THREE.Points;
  private raycaster = new THREE.Raycaster();
  private running = true;
  private raf = 0;
  private w = 1;
  private h = 1;
  private celebrate = 0;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private sky!: THREE.ShaderMaterial;
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private mood = 0; // 0=昼、1=夕暮れ（全容・ゴール）
  private moodTarget = 0;
  private solved = new Set<string>();
  private device = new THREE.Group();
  private logs = new THREE.Group();
  private logsV = 1;
  private memos: THREE.Mesh[] = [];
  private memosV = 1;
  private threads: THREE.ShaderMaterial[] = [];
  private threadProg = 0;
  private threadTarget = 0;
  private leaves!: THREE.InstancedMesh;
  noShift = false;
  onFloorTap: ((id: string) => void) | null = null;
  onFrame: ((labels: Record<string, { x: number; y: number; on: boolean }>) => void) | null = null;
  private anchors: Record<string, THREE.Vector3> = {
    tib: TIB.clone().add(new THREE.Vector3(0, 9, 0)),
    tama: new THREE.Vector3(-14, 6.5, -2),
    hachioji: HACHIOJI.clone().add(new THREE.Vector3(0, 6.2, 0))
  };

  constructor(private canvas: HTMLCanvasElement, opts: { preserve?: boolean; bloom?: boolean } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0xe9f5ee, 1);
    this.scene.fog = new THREE.Fog(0xe9f5ee, 70, 160);
    this.buildSky();

    this.buildLights();
    this.buildBoard();
    this.buildCity();
    this.buildTama();
    this.buildRiverAndRail();
    this.buildTower();
    this.buildArc();
    this.buildTamaGlow();
    this.buildPin();
    this.buildAtmosphere();
    this.buildThreads();
    this.buildLeaves();
    if (opts.bloom !== false) {
      try {
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.32, 0.35, 0.97);
        this.composer.addPass(this.bloom);
        this.composer.addPass(new OutputPass());
      } catch {
        this.composer = null;
      }
    }

    const p = this.preset('attract', 0);
    this.camera.position.copy(p.pos);
    this.curTarget.copy(p.target);
    this.camera.lookAt(this.curTarget);
    this.tweenFrom = { pos: p.pos.clone(), target: p.target.clone(), fov: p.fov, shiftX: p.shiftX, shiftY: p.shiftY };

    canvas.addEventListener('pointerup', this.handlePointer);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  // ---------- 構築 ----------
  private buildLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xbfe3cc, 1.35);
    this.hemi = hemi;
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff6e8, 2.1);
    this.sun = sun;
    sun.position.set(18, 40, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera as THREE.OrthographicCamera;
    s.left = -40;
    s.right = 40;
    s.top = 28;
    s.bottom = -28;
    s.near = 1;
    s.far = 120;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0xdff0e5, 0.6);
    rim.position.set(-30, 18, -20);
    this.scene.add(rim);
  }

  private buildBoard() {
    // ジオラマ盤の土台（濃いティールの側面）
    const shape = new THREE.Shape();
    const W = 33,
      D = 19,
      r = 4;
    shape.moveTo(-W + r, -D);
    shape.lineTo(W - r, -D);
    shape.quadraticCurveTo(W, -D, W, -D + r);
    shape.lineTo(W, D - r);
    shape.quadraticCurveTo(W, D, W - r, D);
    shape.lineTo(-W + r, D);
    shape.quadraticCurveTo(-W, D, -W, D - r);
    shape.lineTo(-W, -D + r);
    shape.quadraticCurveTo(-W, -D, -W + r, -D);
    const base = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 3 }),
      new THREE.MeshStandardMaterial({ color: COL.teal, roughness: 0.7 })
    );
    base.rotation.x = Math.PI / 2;
    base.position.y = -0.45;
    base.receiveShadow = true;
    this.scene.add(base);

    // 盤面の縁取り（緑のライン）
    const edgePts = shape.getPoints(64).map((p) => new THREE.Vector3(p.x, 0.02, p.y));
    const edge = new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgePts), new THREE.LineBasicMaterial({ color: COL.green }));
    this.scene.add(edge);

    // 地表：区部は平ら、多摩は丘陵。フラットシェーディングでローポリ感。
    const geo = new THREE.PlaneGeometry(66, 38, 132, 76);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const cUrban = new THREE.Color(0xeef5f0);
    const cLow = new THREE.Color(0xbfe6c9);
    const cMid = new THREE.Color(0x7fcf95);
    const cHigh = new THREE.Color(0x4fae6f);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      // 盤の角丸の外側は下げて隠す
      const inside = Math.abs(x) < 32.6 && Math.abs(z) < 18.6;
      const h = hill(x, z);
      pos.setY(i, inside ? h : -1);
      const urban = THREE.MathUtils.smoothstep(x, -4, 8);
      tmp.copy(cLow).lerp(cMid, Math.min(1, h / 1.6)).lerp(cHigh, Math.max(0, Math.min(1, (h - 1.6) / 2)));
      tmp.lerp(cUrban, urban);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const ground = new THREE.Mesh(geo.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    ground.geometry.computeVertexNormals();
    ground.receiveShadow = true;
    this.scene.add(ground);

    // 盤の角丸に合わせてクリップ（はみ出し防止に角へ土台色の柱を置くより簡単に：地表を少し内側に）
    ground.scale.set(0.985, 1, 0.97);

    // 東京湾（右下の水面）
    const bay = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ color: 0x9fd8c6, roughness: 0.3, metalness: 0.1 }));
    bay.rotation.x = -Math.PI / 2;
    bay.scale.set(1.2, 0.9, 1);
    bay.position.set(31, 0.04, 18);
    this.scene.add(bay);
  }

  private buildCity() {
    // 23区：密集したビル群（インスタンス描画）
    const rnd = seeded(7);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const count = 340;
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const palette = [0xffffff, 0xf0f8f3, 0xdff0e5, 0xe4efe9, 0xcfe6da];
    let n = 0;
    let guard = 0;
    while (n < count && guard++ < 5000) {
      const x = 4 + rnd() * 28;
      const z = -17 + rnd() * 34;
      if (Math.hypot(x - TIB.x, z - TIB.z) < 5.2) continue;
      if (Math.hypot(x - 31, (z - 18) * 1.2) < 11) continue; // 湾
      if (Math.abs(z - this.railZ(x)) < 0.6) continue; // 線路
      const distC = Math.hypot(x - TIB.x, z - TIB.z);
      const tall = Math.max(0.3, 3.6 - distC * 0.18) * (0.4 + rnd() * 0.9) * THREE.MathUtils.smoothstep(x, 4, 12);
      const sx = 0.6 + rnd() * 0.8,
        sz = 0.6 + rnd() * 0.8;
      m.makeScale(sx, Math.max(0.25, tall), sz);
      m.setPosition(x, hill(x, z), z);
      mesh.setMatrixAt(n, m);
      c.set(palette[Math.floor(rnd() * palette.length)]);
      mesh.setColorAt(n, c);
      n++;
    }
    mesh.count = n;
    this.scene.add(mesh);
  }

  private buildTama() {
    // 多摩：丘陵の木々と、点在するまち
    const rnd = seeded(42);
    const cone = new THREE.ConeGeometry(0.42, 1.1, 6);
    cone.translate(0, 0.75, 0);
    const trunk = new THREE.CylinderGeometry(0.08, 0.1, 0.3, 5);
    trunk.translate(0, 0.15, 0);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x3db166, flatShading: true, roughness: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.9 });
    const count = 520;
    const trees = new THREE.InstancedMesh(cone, treeMat, count);
    const trunks = new THREE.InstancedMesh(trunk, trunkMat, count);
    trees.castShadow = true;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    const greens = [0x3db166, 0x31a85b, 0x58c07c, 0x2e9a55, 0x6fcf8f];
    let n = 0;
    let guard = 0;
    while (n < count && guard++ < 8000) {
      const x = -31.5 + rnd() * 36;
      const z = -17.5 + rnd() * 35;
      const h = hill(x, z);
      if (h < 0.35 && rnd() > 0.15) continue;
      if (x > 2 && rnd() > 0.3) continue;
      if (Math.abs(z - this.riverZ(x)) < 1.1) continue;
      const sc = 0.6 + rnd() * 0.8;
      s.set(sc, sc * (0.8 + rnd() * 0.6), sc);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6);
      p.set(x, h, z);
      m.compose(p, q, s);
      trees.setMatrixAt(n, m);
      trunks.setMatrixAt(n, m);
      c.set(greens[Math.floor(rnd() * greens.length)]);
      trees.setColorAt(n, c);
      n++;
    }
    trees.count = n;
    trunks.count = n;
    this.scene.add(trees, trunks);

    // 多摩のまち（八王子・立川・府中・多摩センター）
    const towns = [
      { x: HACHIOJI.x, z: HACHIOJI.z, r: 2.6, k: 26 },
      { x: -7, z: 1, r: 2.2, k: 20 },
      { x: 0, z: 3.5, r: 1.6, k: 12 },
      { x: -13, z: 9, r: 1.6, k: 12 }
    ];
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const bm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const total = towns.reduce((a, t) => a + t.k, 0);
    const bld = new THREE.InstancedMesh(geo, bm, total);
    bld.castShadow = true;
    bld.receiveShadow = true;
    let k = 0;
    const pal = [0xffffff, 0xf6c3a8, 0xf0f8f3, 0xdff0e5, 0xfbe7da];
    for (const t of towns) {
      for (let i = 0; i < t.k; i++) {
        const a = rnd() * Math.PI * 2;
        const rr = Math.sqrt(rnd()) * t.r;
        const x = t.x + Math.cos(a) * rr;
        const z = t.z + Math.sin(a) * rr;
        if (Math.abs(z - this.railZ(x)) < 0.5) continue;
        const hh = 0.3 + rnd() * 1.2 * (1 - rr / t.r) + 0.2;
        m.makeScale(0.55 + rnd() * 0.5, hh, 0.55 + rnd() * 0.5);
        m.setPosition(x, hill(x, z), z);
        bld.setMatrixAt(k, m);
        c.set(pal[Math.floor(rnd() * pal.length)]);
        bld.setColorAt(k, c);
        k++;
      }
    }
    bld.count = k;
    this.scene.add(bld);
  }

  private riverZ(x: number) {
    return 9 + Math.sin(x * 0.12 + 0.5) * 2.2 + x * 0.12;
  }
  private railZ(x: number) {
    // 中央線イメージ：八王子からTIB（丸の内）へほぼ東西
    return 2.2 + Math.sin(x * 0.08) * 0.8 - (x > 14 ? (x - 14) * 0.15 : 0);
  }

  private buildRiverAndRail() {
    // 多摩川
    const pts: THREE.Vector3[] = [];
    for (let x = -33; x <= 30; x += 1.5) pts.push(new THREE.Vector3(x, 0, this.riverZ(x)));
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 200, 0.55, 6, false);
    g.scale(1, 0.12, 1);
    const river = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8fd3c3, roughness: 0.2, metalness: 0.1 }));
    river.position.y = 0.05;
    // 川の高さを地形に合わせる（丘の中は低くした前提なので一定でOK）
    this.scene.add(river);

    // 線路
    const rp: THREE.Vector3[] = [];
    for (let x = HACHIOJI.x - 1; x <= TIB.x - 2.4; x += 1) rp.push(new THREE.Vector3(x, hill(x, this.railZ(x)) + 0.12, this.railZ(x)));
    this.railCurve = new THREE.CatmullRomCurve3(rp);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(this.railCurve, 240, 0.09, 5, false), new THREE.MeshStandardMaterial({ color: COL.teal, roughness: 0.5 }));
    this.scene.add(rail);
    // 電車（3両）
    const carGeo = new THREE.BoxGeometry(0.9, 0.38, 0.42);
    const carMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const stripe = new THREE.MeshStandardMaterial({ color: COL.green, roughness: 0.5 });
    for (let i = 0; i < 3; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(carGeo, carMat);
      body.castShadow = true;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.44), stripe);
      st.position.y = -0.06;
      car.add(body, st);
      car.userData.offset = i * 0.018;
      this.train.add(car);
    }
    this.scene.add(this.train);
  }

  private buildTower() {
    // TIB：3フロアの基地。フロアごとに分解（展開）できる。
    const t = this.tower;
    t.position.copy(TIB);
    this.scene.add(t);

    // 足元の広場
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
    plaza.position.y = 0.15;
    plaza.receiveShadow = true;
    t.add(plaza);
    const plazaRing = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.06, 6, 64), new THREE.MeshBasicMaterial({ color: COL.green }));
    plazaRing.rotation.x = Math.PI / 2;
    plazaRing.position.y = 0.31;
    t.add(plazaRing);

    const defs = [
      { id: '1F', name: 'SQUARE', jp: '①' },
      { id: '2F', name: 'TIB FAB', jp: '②' },
      { id: '3F', name: 'CAFE', jp: '③' }
    ];
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const propMat = new THREE.MeshStandardMaterial({ color: COL.mint, roughness: 0.6 });
    const propMat2 = new THREE.MeshStandardMaterial({ color: COL.green, roughness: 0.6 });
    const propMat3 = new THREE.MeshStandardMaterial({ color: COL.peach, roughness: 0.6 });
    const propMat4 = new THREE.MeshStandardMaterial({ color: COL.yellow, roughness: 0.6 });

    defs.forEach((d, i) => {
      const g = new THREE.Group();
      g.userData.floorId = d.id;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.4, 0.22, FLOOR_W + 0.4), slabMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      slab.userData.floorId = d.id;
      g.add(slab);
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xcdeedd, transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.1, emissive: COL.green, emissiveIntensity: 0, depthWrite: false });
      const glass = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W, FLOOR_H - 0.22, FLOOR_W), glassMat);
      glass.position.y = FLOOR_H / 2;
      glass.userData.floorId = d.id;
      g.add(glass);
      const edgeMat = new THREE.LineBasicMaterial({ color: COL.teal, transparent: true, opacity: 0.6 });
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), edgeMat);
      edges.position.copy(glass.position);
      g.add(edges);
      // 柱
      for (const [px, pz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, FLOOR_H - 0.22, 0.18), slabMat);
        col.position.set((px * FLOOR_W) / 2, FLOOR_H / 2, (pz * FLOOR_W) / 2);
        col.castShadow = true;
        g.add(col);
      }
      // フロアごとの小物
      if (d.id === '1F') {
        // SQUARE：ブースとポスター、テーブル
        const booth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.8), propMat2);
        booth.position.set(-1, 0.36, 0.6);
        const poster = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.05), new THREE.MeshStandardMaterial({ color: COL.yellow }));
        poster.position.set(-1.9, 0.6, -1.6);
        const poster2 = poster.clone();
        poster2.position.x = -1.0;
        const poster3 = poster.clone();
        poster3.position.x = -0.1;
        (poster2 as THREE.Mesh).material = propMat3;
        (poster3 as THREE.Mesh).material = propMat;
        g.add(booth, poster, poster2, poster3);
        for (let k = 0; k < 3; k++) {
          const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), slabMat);
          tb.position.set(1.0 + (k % 2) * 0.9, 0.5, -0.8 + k * 0.9);
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), propMat);
          leg.position.set(tb.position.x, 0.3, tb.position.z);
          g.add(tb, leg);
        }
        // 眠っていた試作機（リンク装置）
        const dv = this.device;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 24), new THREE.MeshStandardMaterial({ color: COL.teal, roughness: 0.4, metalness: 0.4 }));
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: COL.green, emissiveIntensity: 2.2, flatShading: true }));
        core.position.y = 0.55;
        core.userData.core = true;
        const ringMat = new THREE.MeshStandardMaterial({ color: COL.yellow, emissive: COL.yellow, emissiveIntensity: 1.4, metalness: 0.3 });
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 8, 48), ringMat);
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 48), ringMat);
        r1.position.y = r2.position.y = 0.55;
        r1.userData.ring = 1;
        r2.userData.ring = 2;
        dv.add(base, core, r1, r2);
        dv.position.set(-1, 0.6, 0.6);
        g.add(dv);
      } else if (d.id === '2F') {
        // STAGE：ステージと客席
        const stage = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 1.2), propMat2);
        stage.position.set(0, 0.24, -1.6);
        const screen = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: COL.teal }));
        screen.position.set(0, 0.95, -2.3);
        g.add(stage, screen);
        // 異変：通路をふさぐ倒木（度胸試し）
        const logMat = new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.9, flatShading: true });
        const endMat = new THREE.MeshStandardMaterial({ color: 0xe8cfa8, roughness: 0.9 });
        [
          [0.2, 0.32, 1.2, 0.5],
          [-0.6, 0.62, 1.5, -0.4],
          [0.8, 0.62, 1.9, 0.2]
        ].forEach(([x, y, z, rot]) => {
          const log = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 9, 1, false), [logMat, endMat, endMat]);
          log.rotation.z = Math.PI / 2;
          log.rotation.y = rot;
          log.position.set(x, y, z);
          log.castShadow = true;
          this.logs.add(log);
        });
        g.add(this.logs);
        for (let r = 0; r < 3; r++)
          for (let k = 0; k < 5; k++) {
            const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.35), propMat);
            seat.position.set(-1.6 + k * 0.8, 0.26, 0 + r * 0.7);
            g.add(seat);
          }
      } else {
        // SALON：ソファと丸テーブル
        for (let k = 0; k < 3; k++) {
          const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.5), k === 1 ? propMat4 : propMat3);
          sofa.position.set(-1.6 + k * 1.6, 0.28, -1.4);
          const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16), slabMat);
          tb.position.set(-1.6 + k * 1.6, 0.4, -0.5);
          g.add(sofa, tb);
        }
        // 異変：空席に積もる相談メモ
        const memoMats = [0xffffff, COL.yellow, COL.peach].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 }));
        for (let k = 0; k < 14; k++) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), memoMats[k % 3]);
          m.userData.seed = k;
          this.memos.push(m);
          g.add(m);
        }
        const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: COL.green, flatShading: true }));
        plant.position.set(1.8, 0.6, 1.4);
        g.add(plant);
      }
      // 施設名の看板
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.81),
        new THREE.MeshBasicMaterial({ map: canvasLabel(d.id, d.name, i === 0 ? '#3DB166' : '#1E3F46'), transparent: true, toneMapped: false })
      );
      sign.position.set(0.2, FLOOR_H * 0.55, FLOOR_W / 2 + 0.05);
      g.add(sign);
      // 鍵（未解放フロア）
      const lock = new THREE.Group();
      const lb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.25), new THREE.MeshStandardMaterial({ color: COL.teal }));
      const ls = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: COL.teal }));
      ls.position.y = 0.28;
      lock.add(lb, ls);
      lock.position.set(1.9, FLOOR_H * 0.55, FLOOR_W / 2 + 0.25);
      g.add(lock);
      g.position.y = 0.3 + i * FLOOR_H;
      t.add(g);
      this.floors.push({ id: d.id, group: g, glass, glassMat, edgeMat, sign, lock, baseY: 0.3 + i * FLOOR_H });
    });

    // 屋上：アンテナとビーコン
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.4, 0.3, FLOOR_W + 0.4), new THREE.MeshStandardMaterial({ color: COL.teal, roughness: 0.6 }));
    roofSlab.castShadow = true;
    this.roof.add(roofSlab);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    dish.position.set(1.2, 1.1, -1.2);
    this.roof.add(dish);
    this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: COL.yellow }));
    this.beacon.position.set(1.2, 2.3, -1.2);
    this.roof.add(this.beacon);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.69), new THREE.MeshBasicMaterial({ map: canvasLabel('TIB', '基地', '#1E3F46'), transparent: true, toneMapped: false }));
    logo.rotation.x = -Math.PI / 2;
    logo.position.set(-0.8, 0.16, 0.9);
    this.roof.add(logo);
    t.add(this.roof);
  }

  private buildSky() {
    // 空のグラデーション（昼→夕暮れ）
    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uMood: { value: 0 },
        uTopDay: { value: new THREE.Color(0xcfeedd) },
        uBotDay: { value: new THREE.Color(0xf4fbf7) },
        uTopEve: { value: new THREE.Color(0x8fb7c9) },
        uBotEve: { value: new THREE.Color(0xfbd2b4) }
      },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uMood; uniform vec3 uTopDay; uniform vec3 uBotDay; uniform vec3 uTopEve; uniform vec3 uBotEve; varying vec3 vP;
        void main(){
          float h = clamp(vP.y * 1.6 + 0.15, 0.0, 1.0);
          vec3 day = mix(uBotDay, uTopDay, h);
          vec3 eve = mix(uBotEve, uTopEve, pow(h, 0.8));
          vec3 c = mix(day, eve, uMood);
          float sunGlow = pow(max(0.0, dot(vP, normalize(vec3(-0.8, 0.12, -0.4)))), 12.0) * uMood;
          c += vec3(1.0, 0.75, 0.45) * sunGlow * 0.6;
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), this.sky);
    dome.renderOrder = -10;
    this.scene.add(dome);
  }

  private buildThreads() {
    // 全容が明かされたとき、TIBから多摩へ伸びる「光の糸」（たこ杉の根のように何本も）
    const start = TIB.clone().add(new THREE.Vector3(0, FLOOR_H * 3 + 0.6, 0));
    const end = HACHIOJI.clone().add(new THREE.Vector3(0, 0.4, 0));
    const offsets = [-5, -3.2, -1.4, 0, 1.6, 3.4, 5.2];
    offsets.forEach((o, i) => {
      const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(o * 0.6, 7 + Math.abs(o) * 0.9 + (i % 2) * 2, o * 1.6));
      const q1 = start.clone().lerp(mid, 0.5).add(new THREE.Vector3(0, 2, o * 0.4));
      const q2 = mid.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 1.5, o * 0.5));
      const curve = new THREE.CubicBezierCurve3(start, q1, q2, end);
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uProg: { value: 0 }, uSeed: { value: i * 0.37 }, uA: { value: new THREE.Color(i % 2 ? COL.yellow : COL.green) }, uB: { value: new THREE.Color(0xfff4c8) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uTime; uniform float uProg; uniform float uSeed; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
          void main(){
            float head = uProg * 1.08 - uSeed * 0.08;
            if (vUv.x > head) discard;
            float tip = smoothstep(head - 0.06, head, vUv.x);
            float flow = fract(vUv.x * 10.0 - uTime * 0.9 + uSeed);
            float pulse = smoothstep(0.0, 0.2, flow) * (1.0 - smoothstep(0.3, 0.6, flow));
            vec3 col = mix(uA, uB, tip);
            float a = (0.45 + pulse * 0.5 + tip * 1.2) * smoothstep(0.0, 0.03, vUv.x);
            gl_FragColor = vec4(col * 1.4, a);
          }`
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.07 + (i % 3) * 0.025, 6, false), mat);
      tube.renderOrder = 6;
      this.threads.push(mat);
      this.scene.add(tube);
    });
  }

  private buildLeaves() {
    // ゴールで舞う杉の葉
    const g = new THREE.ConeGeometry(0.08, 0.32, 4);
    this.leaves = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: COL.green, emissive: COL.green, emissiveIntensity: 0.3 }), 40);
    this.leaves.visible = false;
    this.scene.add(this.leaves);
  }

  private buildArc() {
    // TIB → 多摩（八王子）への「つながりの光」
    const start = TIB.clone().add(new THREE.Vector3(0, FLOOR_H * 3 + 1, 0));
    const end = HACHIOJI.clone().add(new THREE.Vector3(0, 0.6, 0));
    const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 13, -2));
    this.arcCurve = new THREE.QuadraticBezierCurve3(start, mid, end);
    this.arcMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uA: { value: new THREE.Color(COL.green) }, uB: { value: new THREE.Color(COL.yellow) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; uniform float uOpacity; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
        void main(){
          float flow = fract(vUv.x * 14.0 - uTime * 1.2);
          float dash = smoothstep(0.0, 0.15, flow) * (1.0 - smoothstep(0.45, 0.7, flow));
          float ends = smoothstep(0.0, 0.04, vUv.x) * (1.0 - smoothstep(0.96, 1.0, vUv.x));
          vec3 col = mix(uA, uB, vUv.x);
          float a = (0.35 + dash * 0.9) * ends * uOpacity;
          gl_FragColor = vec4(col * 1.2, a);
        }`
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(this.arcCurve, 160, 0.16, 8, false), this.arcMat);
    tube.renderOrder = 5;
    this.scene.add(tube);
    // 光の粒
    const dot = new THREE.SphereGeometry(0.18, 10, 8);
    this.dataDots = new THREE.InstancedMesh(dot, new THREE.MeshBasicMaterial({ color: 0xfff4b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 28);
    this.dataDots.renderOrder = 6;
    this.scene.add(this.dataDots);
  }

  private buildTamaGlow() {
    // 多摩エリアを示す光るリング
    this.tamaGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uV: { value: 0 }, uC: { value: new THREE.Color(COL.green) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; uniform float uV; uniform vec3 uC; varying vec2 vUv;
        void main(){
          float d = length(vUv - 0.5) * 2.0;
          float ring = smoothstep(0.86, 0.95, d) * (1.0 - smoothstep(0.95, 1.0, d));
          float wave = fract(d * 1.0 - uTime * 0.35);
          float pulse = smoothstep(0.0, 0.05, wave) * (1.0 - smoothstep(0.05, 0.25, wave)) * (1.0 - d);
          float fill = (1.0 - d) * 0.12;
          float a = (ring * 0.9 + pulse * 0.55 + fill) * uV;
          gl_FragColor = vec4(uC, a);
        }`
    });
    this.tamaGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.tamaGlowMat);
    this.tamaGlow.rotation.x = -Math.PI / 2;
    this.tamaGlow.scale.set(36, 34, 1);
    this.tamaGlow.position.set(-13, 4.2, 1);
    this.tamaGlow.renderOrder = 4;
    this.scene.add(this.tamaGlow);
  }

  private buildPin() {
    // 八王子の調査地ピン
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 24), new THREE.MeshStandardMaterial({ color: COL.coral, roughness: 0.35 }));
    head.position.y = 3.4;
    head.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.78, 2.4, 32), new THREE.MeshStandardMaterial({ color: COL.coral, roughness: 0.35 }));
    tip.rotation.x = Math.PI;
    tip.position.y = 1.9;
    tip.castShadow = true;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    dot.position.set(0, 3.45, 0.75);
    const inner = new THREE.Group();
    inner.add(head, tip, dot);
    this.pin.add(inner);
    this.pin.userData.inner = inner;
    this.pinRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.0, 48),
      new THREE.MeshBasicMaterial({ color: COL.coral, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })
    );
    this.pinRing.rotation.x = -Math.PI / 2;
    this.pinRing.position.y = 0.1;
    this.pin.add(this.pinRing);
    this.pinBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 30, 32, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uV: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform float uV; varying vec2 vUv; void main(){ float a = pow(1.0 - vUv.y, 2.0) * 0.35 * uV; gl_FragColor = vec4(1.0, 0.86, 0.6, a); }`
      })
    );
    this.pinBeam.position.y = 15;
    this.pin.add(this.pinBeam);
    this.pin.position.copy(HACHIOJI);
    this.pin.position.y = hill(HACHIOJI.x, HACHIOJI.z);
    this.pin.visible = false;
    this.scene.add(this.pin);
  }

  private buildAtmosphere() {
    // 雲
    const rnd = seeded(3);
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const parts = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < parts; k++) {
        const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + rnd() * 1.2, 0), cm);
        s.position.set(k * 1.3 - parts * 0.6, rnd() * 0.6, rnd() * 1.2);
        s.scale.y = 0.65;
        g.add(s);
      }
      g.position.set(-40 + rnd() * 80, 10 + rnd() * 6, -20 + rnd() * 30);
      g.userData.speed = 0.25 + rnd() * 0.35;
      this.clouds.push(g);
      this.scene.add(g);
    }
    // 光の粒（ほこり・ホタル）
    const n = 260;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = -34 + rnd() * 68;
      pos[i * 3 + 1] = 1 + rnd() * 16;
      pos[i * 3 + 2] = -20 + rnd() * 40;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.motes = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.8, depthWrite: false, sizeAttenuation: true })
    );
    this.scene.add(this.motes);
  }

  // ---------- カメラのプリセット ----------
  private preset(mode: WorldMode, t: number): CamPreset {
    const towerTop = TIB.clone().add(new THREE.Vector3(0, 3.5, 0));
    switch (mode) {
      case 'attract': {
        const a = t * 0.05 + 0.6;
        const r = 54;
        return { pos: new THREE.Vector3(Math.sin(a) * r * 0.9 + 2, 30 + Math.sin(t * 0.13) * 2, Math.cos(a) * r), target: new THREE.Vector3(2, 0, 0), fov: 38, shiftX: 0, shiftY: 0.04 };
      }
      case 'prologue': {
        const a = t * 0.025;
        return { pos: new THREE.Vector3(TIB.x + 14 + Math.sin(a) * 2, 13, TIB.z + 20), target: towerTop.clone().add(new THREE.Vector3(-4, 0, 0)), fov: 40, shiftX: 0.18, shiftY: -0.12 };
      }
      case 'floormap': {
        const a = Math.sin(t * 0.25) * 0.12;
        const tgt = TIB.clone().add(new THREE.Vector3(0, 5.2, 0));
        return { pos: tgt.clone().add(new THREE.Vector3(Math.sin(0.55 + a) * 24, 8, Math.cos(0.55 + a) * 24)), target: tgt, fov: 40, shiftX: -0.24, shiftY: -0.2 };
      }
      case 'puzzle':
        return { pos: TIB.clone().add(new THREE.Vector3(-8, 8, 11)), target: TIB.clone().add(new THREE.Vector3(0, 2, 0)), fov: 40, shiftX: 0, shiftY: 0 };
      case 'solved':
        return { pos: TIB.clone().add(new THREE.Vector3(-6, 7, 10)), target: TIB.clone().add(new THREE.Vector3(0, 2, 0)), fov: 40, shiftX: 0, shiftY: 0 };
      case 'discovery': {
        const a = Math.sin(t * 0.08) * 0.05;
        return { pos: new THREE.Vector3(30 + a * 20, 26, 34), target: new THREE.Vector3(-8, 0, -1), fov: 42, shiftX: -0.2, shiftY: -0.18 };
      }
      case 'record': {
        const a = t * 0.03;
        return { pos: new THREE.Vector3(Math.sin(a) * 6 + 4, 40, 30), target: new THREE.Vector3(0, 0, 0), fov: 40, shiftX: 0.0, shiftY: -0.15 };
      }
      case 'goal': {
        const a = t * 0.04 - 0.2;
        const p = HACHIOJI.clone();
        return { pos: p.clone().add(new THREE.Vector3(Math.sin(a) * 15, 11, Math.cos(a) * 15)), target: p.clone().add(new THREE.Vector3(0, 2.5, 0)), fov: 42, shiftX: -0.22, shiftY: -0.18 };
      }
      case 'finale': {
        const a = Math.sin(t * 0.06) * 0.08;
        return { pos: new THREE.Vector3(6 + a * 30, 30, 44), target: new THREE.Vector3(0, 2, 0), fov: 42, shiftX: 0, shiftY: 0.05 };
      }
      case 'survey':
      case 'admin': {
        const a = t * 0.04;
        return { pos: new THREE.Vector3(Math.sin(a) * 40, 38, Math.cos(a) * 40), target: new THREE.Vector3(0, 0, 0), fov: 40, shiftX: 0, shiftY: 0 };
      }
    }
  }

  setMode(mode: WorldMode) {
    if (mode === this.mode) return;
    const prev = this.mode;
    this.tweenFrom = {
      pos: this.camera.position.clone(),
      target: this.curTarget.clone(),
      fov: this.camera.fov,
      shiftX: this.cur.shiftX,
      shiftY: this.cur.shiftY
    };
    this.mode = mode;
    this.modeStart = this.clock.elapsedTime;
    this.tweenDur = mode === 'goal' ? 3.2 : mode === 'discovery' ? 2.8 : prev === 'attract' ? 2.6 : 1.8;
    this.explodeTarget = mode === 'floormap' ? 1 : 0;
    this.arcOpacityTarget = mode === 'discovery' || mode === 'record' ? 1 : mode === 'attract' || mode === 'survey' ? 0.55 : 0;
    this.tamaGlowTarget = mode === 'discovery' ? 1 : mode === 'goal' || mode === 'finale' ? 0.5 : 0;
    this.threadTarget = mode === 'finale' || mode === 'goal' || mode === 'survey' ? 1 : 0;
    this.moodTarget = mode === 'finale' || mode === 'goal' || mode === 'survey' ? 1 : 0;
    if (mode === 'goal' && !this.pinVisible) {
      this.pinVisible = true;
      this.pinDrop = 0;
    }
    if (mode === 'attract' || mode === 'prologue' || mode === 'floormap') this.pinVisible = false;
    if (mode === 'solved') this.celebrate = 1;
  }

  setFloorState(highlight: string | null, locked: string[], solved: string[] = []) {
    this.highlight = highlight;
    this.locked = new Set(locked);
    this.solved = new Set(solved);
  }

  // ---------- ループ ----------
  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.composer.setSize(w, h);
      this.bloom?.resolution.set(Math.round(w / 2), Math.round(h / 2));
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      if (this.running) this.tick();
    };
    loop();
  }

  private ease(x: number) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  tick() {
    const dt = Math.min(0.05, this.clock.getDelta() || 0.016);
    const t = this.clock.elapsedTime;
    const mt = t - this.modeStart;
    const p = this.preset(this.mode, mt);
    const k = this.ease(Math.min(1, mt / this.tweenDur));

    // 経路：始点→終点を補間しつつ、遠い移動はカメラを持ち上げて「飛ぶ」感じに
    const pos = this.tweenFrom.pos.clone().lerp(p.pos, k);
    const dist = this.tweenFrom.pos.distanceTo(p.pos);
    pos.y += Math.sin(k * Math.PI) * Math.min(14, dist * 0.25);
    this.camera.position.copy(pos);
    this.curTarget.copy(this.tweenFrom.target).lerp(p.target, k);
    this.camera.fov = THREE.MathUtils.lerp(this.tweenFrom.fov, p.fov, k);
    const portrait = this.h > this.w * 1.05;
    this.cur.shiftX = THREE.MathUtils.lerp(this.tweenFrom.shiftX, p.shiftX, k);
    this.cur.shiftY = THREE.MathUtils.lerp(this.tweenFrom.shiftY, p.shiftY, k);
    const sx = portrait || this.noShift ? 0 : this.cur.shiftX;
    const sy = portrait && !this.noShift ? this.cur.shiftY : 0;
    if (Math.abs(sx) > 0.001 || Math.abs(sy) > 0.001) this.camera.setViewOffset(this.w, this.h, -sx * this.w, -sy * this.h, this.w, this.h);
    else this.camera.clearViewOffset();
    // 縦向きは画角を広げて全体が入るように
    if (portrait) this.camera.fov *= 1.35;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.curTarget);

    // フロア展開
    this.explode += (this.explodeTarget - this.explode) * Math.min(1, dt * 3.2);
    this.floors.forEach((f, i) => {
      f.group.position.y = f.baseY + i * this.explode * 1.6;
      const isHi = this.highlight === f.id;
      const isLocked = this.locked.has(f.id);
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      f.glassMat.emissiveIntensity = isHi ? 0.25 + pulse * 0.35 : 0;
      f.glassMat.color.set(isLocked ? 0xb9c7c4 : 0xcdeedd);
      f.glassMat.opacity = isLocked ? 0.55 : 0.32;
      f.edgeMat.color.set(isHi ? COL.green : COL.teal);
      f.edgeMat.opacity = isHi ? 1 : 0.5;
      f.lock.visible = isLocked && this.explode > 0.3;
      f.lock.rotation.y = Math.sin(t * 1.5 + i) * 0.3;
      f.group.traverse((o) => {
        if (o.userData.spin) {
          o.rotation.y = t * 2;
          o.position.y = 1.1 + Math.sin(t * 3) * 0.12;
        }
      });
    });
    this.roof.position.y = 0.3 + 3 * FLOOR_H + 2 * this.explode * 1.6 + 0.15;
    (this.beacon.material as THREE.MeshBasicMaterial).color.setHex(Math.sin(t * 4) > 0 ? COL.yellow : 0xffffff);

    // 正解時：TIBが光る
    if (this.celebrate > 0) {
      this.celebrate = Math.max(0, this.celebrate - dt * 0.8);
      this.floors.forEach((f) => (f.glassMat.emissiveIntensity = Math.max(f.glassMat.emissiveIntensity, this.celebrate * 1.2)));
    }

    // つながりの光
    this.arcOpacity += (this.arcOpacityTarget - this.arcOpacity) * Math.min(1, dt * 2);
    this.arcMat.uniforms.uTime.value = t;
    this.arcMat.uniforms.uOpacity.value = this.arcOpacity;
    const dm = new THREE.Matrix4();
    for (let i = 0; i < 28; i++) {
      const u = (i / 28 + t * 0.06) % 1;
      const pt = this.arcCurve.getPoint(u);
      const s = Math.sin(u * Math.PI) * 1.1 + 0.2;
      dm.makeScale(s, s, s);
      dm.setPosition(pt);
      this.dataDots.setMatrixAt(i, dm);
    }
    this.dataDots.instanceMatrix.needsUpdate = true;
    (this.dataDots.material as THREE.MeshBasicMaterial).opacity = this.arcOpacity * 0.9;

    // 多摩のリング
    this.tamaGlowV += (this.tamaGlowTarget - this.tamaGlowV) * Math.min(1, dt * 1.5);
    this.tamaGlowMat.uniforms.uTime.value = t;
    this.tamaGlowMat.uniforms.uV.value = this.tamaGlowV;
    this.tamaGlow.visible = this.tamaGlowV > 0.01;

    // ピン：落下してバウンド
    this.pin.visible = this.pinVisible || this.pinDrop > 0;
    if (this.pinVisible) {
      const since = mt - 1.2; // カメラが近づいてから落とす
      if (since > 0) this.pinDrop = Math.min(1, this.pinDrop + dt * 1.4);
    } else this.pinDrop = Math.max(0, this.pinDrop - dt * 2);
    const inner = this.pin.userData.inner as THREE.Group;
    const d = this.pinDrop;
    const bounce = d < 1 ? Math.abs(Math.cos(d * Math.PI * 2.5)) * Math.pow(1 - d, 2) * 16 : 0;
    inner.position.y = (d === 0 ? 30 : bounce) + Math.sin(t * 2) * 0.15 * d;
    inner.rotation.y = t * 0.8;
    const rs = 1 + ((t * 0.8) % 1) * 3;
    this.pinRing.scale.set(rs, rs, rs);
    (this.pinRing.material as THREE.MeshBasicMaterial).opacity = (1 - ((t * 0.8) % 1)) * 0.8 * d;
    (this.pinBeam.material as THREE.ShaderMaterial).uniforms.uV.value = d;

    // 電車
    this.train.children.forEach((car) => {
      const u = ((t * 0.035 + car.userData.offset) % 1.2) / 1.2;
      const uu = Math.min(0.999, Math.max(0.001, u));
      const pt = this.railCurve.getPointAt(uu);
      const tg = this.railCurve.getTangentAt(uu);
      car.position.copy(pt).add(new THREE.Vector3(0, 0.2, 0));
      car.rotation.y = Math.atan2(-tg.z, tg.x);
      car.visible = u < 0.999;
    });

    // 雲・光の粒
    this.clouds.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 46) c.position.x = -46;
    });
    this.motes.rotation.y = t * 0.01;
    this.motes.position.y = Math.sin(t * 0.3) * 0.4;

    // 夕暮れ・試作機・異変・光の糸
    this.updateStory(t, dt);
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);

    if (this.onFrame) {
      const out: Record<string, { x: number; y: number; on: boolean }> = {};
      const v = new THREE.Vector3();
      for (const [key, a] of Object.entries(this.anchors)) {
        v.copy(a);
        if (key === 'tib') v.y += this.explode * 3.2;
        v.project(this.camera);
        out[key] = { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, on: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
      }
      this.onFrame(out);
    }
  }

  private updateStory(t: number, dt: number) {
    this.mood += (this.moodTarget - this.mood) * Math.min(1, dt * 0.8);
    const m = this.mood;
    this.sky.uniforms.uMood.value = m;
    (this.scene.fog as THREE.Fog).color.setRGB(0.914 + (0.98 - 0.914) * m, 0.961 + (0.86 - 0.961) * m, 0.933 + (0.8 - 0.933) * m);
    this.sun.color.setRGB(1, 0.965 - 0.2 * m, 0.91 - 0.38 * m);
    this.sun.intensity = 2.1 - 0.4 * m;
    this.sun.position.set(18 - 46 * m, 40 - 24 * m, 26 - 30 * m);
    this.hemi.intensity = 1.35 - 0.25 * m;
    this.hemi.color.setRGB(1, 1 - 0.1 * m, 1 - 0.2 * m);

    // 試作機：起動して脈打つ
    this.device.children.forEach((c) => {
      if (c.userData.core) {
        const s = 1 + Math.sin(t * 4) * 0.08;
        c.scale.setScalar(s);
        c.rotation.y = t * 1.2;
        c.position.y = 0.55 + Math.sin(t * 2) * 0.05;
      }
      if (c.userData.ring === 1) c.rotation.set(t * 1.3, t * 0.7, 0);
      if (c.userData.ring === 2) c.rotation.set(-t * 0.9, 0, t * 1.1);
    });

    // 2Fの倒木：解くと消える（小枝一本残らない）
    this.logsV += ((this.solved.has('2F') ? 0 : 1) - this.logsV) * Math.min(1, dt * 2.5);
    this.logs.visible = this.logsV > 0.02;
    this.logs.scale.setScalar(Math.max(0.001, this.logsV));
    // 3Fのメモ：舞い上がる。解くと静まる
    this.memosV += ((this.solved.has('3F') ? 0.25 : 1) - this.memosV) * Math.min(1, dt * 2);
    this.memos.forEach((mm) => {
      const k = mm.userData.seed as number;
      const a = t * (0.4 + (k % 5) * 0.08) + k;
      const r = 1.2 + (k % 4) * 0.45;
      mm.position.set(Math.cos(a) * r * 0.9, 0.5 + ((k * 0.37 + t * 0.15) % 1) * 0.9 * this.memosV + 0.1, Math.sin(a) * r * 0.9);
      mm.rotation.set(a * 1.3, a, a * 0.7);
      mm.visible = this.memosV > 0.3 || k % 3 === 0;
    });

    // 光の糸
    this.threadProg += (this.threadTarget - this.threadProg) * Math.min(1, dt * (this.threadTarget ? 0.55 : 2));
    this.threads.forEach((mat) => {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uProg.value = this.threadProg;
    });

    // 杉の葉（ゴール）
    this.leaves.visible = this.mode === 'goal' && this.pinDrop > 0.5;
    if (this.leaves.visible) {
      const mtx = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      for (let i = 0; i < 40; i++) {
        const ph = (t * 0.12 + i * 0.137) % 1;
        const a = i * 2.39 + t * 0.6;
        const p = new THREE.Vector3(HACHIOJI.x + Math.cos(a) * (2 + (i % 5)), 9 - ph * 9, HACHIOJI.z + Math.sin(a) * (2 + (i % 4)));
        q.setFromEuler(new THREE.Euler(a, a * 0.7, t + i));
        mtx.compose(p, q, new THREE.Vector3(1, 1, 1));
        this.leaves.setMatrixAt(i, mtx);
      }
      this.leaves.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- 入力 ----------
  private handlePointer = (e: PointerEvent) => {
    if (!this.onFloorTap || this.mode !== 'floormap') return;
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.floors.map((f) => f.group), true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !o.userData.floorId) o = o.parent;
      if (o) {
        this.onFloorTap(o.userData.floorId);
        return;
      }
    }
  };

  private handleVisibility = () => {
    this.running = document.visibilityState === 'visible';
  };

  // ポスター用：指定モードで静止画を作る
  snapshot(mode: WorldMode, highlight: string | null, locked: string[], seconds = 30): string {
    this.mode = mode;
    this.explodeTarget = this.explode = mode === 'floormap' ? 1 : 0;
    this.arcOpacity = this.arcOpacityTarget = mode === 'attract' ? 0.8 : 0;
    this.setFloorState(highlight, locked);
    this.tweenDur = 0.0001;
    this.modeStart = this.clock.elapsedTime - seconds;
    this.tweenFrom = { pos: this.camera.position.clone(), target: this.curTarget.clone(), fov: 40, shiftX: 0, shiftY: 0 };
    this.tick();
    this.tick();
    return this.canvas.toDataURL('image/png');
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('pointerup', this.handlePointer);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.renderer.dispose();
  }
}
