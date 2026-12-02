// 최종 발표 자료 — 한 장면(three.js) 위에 장마다 글을 얹는다.
// 모든 움직임은 「그 장에 들어온 뒤 흐른 시간 t」의 함수다 — 같은 t 면 같은 화면(찍어서 확인 · 「동작 줄이기」는 끝 화면 t = 끝).
// 점(입자)은 표지에만 — 흩어진 점이 모여 「FirstFeed」, 다음 장에서 흩어져 사라진다(사용자 「너무 입자를 쓰지 않아도 돼」 2026-12-02).
// 나머지 장은 빛나는 글자 + 3D 물체: 팔로워 장의 쌓이는 큐브(UP 시리즈 결) · 사례 장의 빛 고리(Z 시리즈 결) · 세 칸.
// 숫자는 numbers.js 한 곳에서만 읽는다.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { NUMBERS } from './numbers.js';

const W = 1920, H = 1080;
const Q = new URLSearchParams(location.search);
const CAPTURE = Q.has('t'); // ?t=초 — 그 시각에 멈춘 화면(확인용 캡처)
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (CAPTURE) document.body.classList.add('cap');

const C1 = new THREE.Color('#A7C2FE'), C2 = new THREE.Color('#699EFE'), C3 = new THREE.Color('#007EEC'), WHITE = new THREE.Color('#F4F6FB');

// ── 판 맞추기: 1920×1080 을 창에 맞게 ──
const stage = document.getElementById('stage');
let scale = 1;
function fit() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${scale})`;
  const pr = Math.min(2, Math.max(0.5, scale * (devicePixelRatio || 1)));
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
  composer.setPixelRatio(pr); composer.setSize(W, H);
}

// ── 장면 ──
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#04060C');
const FOV = 30, CAMZ = 20;
const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 200);
camera.position.set(0, 0, CAMZ);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.85, 0.55, 0.05);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// 화면 픽셀(1920×1080, z=0 평면) ↔ 세계 좌표
const VH = 2 * CAMZ * Math.tan((FOV / 2) * Math.PI / 180);
const px = (x, y) => [((x - W / 2) / H) * VH, (-(y - H / 2) / H) * VH];

// 정해진 씨앗의 난수 — 다시 열어도 같은 모양
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);
const easeBack = (p) => { p = clamp(p); const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };

// 둥근 점 그림(가운데가 밝고 가장자리가 흐린)
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DOT = dotTexture();

// 별가루 — 멀리 천천히
const stars = (() => {
  const n = 1400, r = rng(7), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (r() - .5) * 90; p[i * 3 + 1] = (r() - .5) * 52; p[i * 3 + 2] = -8 - r() * 70;
    const k = .25 + r() * .55, col = r() < .3 ? C2 : C1;
    c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: .16, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(m); return m;
})();

// ── 점 한 무리(장을 넘어가며 모양을 바꾼다) ──
const N = 7000;
const swarm = (() => {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: .078, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(m);
  const r = rng(11), delay = new Float32Array(N), curl = new Float32Array(N);
  for (let i = 0; i < N; i++) { delay[i] = r(); curl[i] = (r() - .5) * 2; }
  return { m, pos, col, delay, curl, src: { pos: new Float32Array(N * 3), col: new Float32Array(N * 3) } };
})();

// 글자를 그려 점 자리를 뽑는다(화면 픽셀 기준)
const glyphCanvas = document.createElement('canvas'); glyphCanvas.width = W; glyphCanvas.height = H;
function textPoints(text, font, cx, cy, step = 3) {
  const g = glyphCanvas.getContext('2d', { willReadFrequently: true });
  g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, cx, cy);
  const d = g.getImageData(0, 0, W, H).data, out = [];
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 140) out.push([x, y]);
  return out;
}

// 모양 만들기: 점 자리 목록 → 무리 전체의 목표(위치 · 색). 남는 점은 뒤쪽 먼지로
function shape(seed, parts) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), r = rng(seed);
  let i = 0;
  for (const part of parts) {
    const n = Math.min(N - i, part.count);
    for (let k = 0; k < n; k++, i++) {
      const [x, y, z] = part.at(k, n, r);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const c = part.color(r), b = part.bright ? part.bright(r) : 1;
      col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
    }
  }
  for (; i < N; i++) { // 먼지 — 거의 안 보이게 멀리
    pos[i * 3] = (r() - .5) * 60; pos[i * 3 + 1] = (r() - .5) * 34; pos[i * 3 + 2] = -10 - r() * 40;
    const k = .008 + r() * .03; col[i * 3] = C2.r * k; col[i * 3 + 1] = C2.g * k; col[i * 3 + 2] = C2.b * k;
  }
  return { pos, col };
}
const mix = (r) => (r() < .55 ? WHITE : r() < .6 ? C1 : C2);
function textPart(pts, count, depth = .25, color = mix, bright = (r) => .95 + r() * .75) {
  return { count, color, bright, at: (k, n, r) => { const p = pts[Math.floor((k / n) * pts.length) % pts.length]; const [x, y] = px(p[0] + (r() - .5) * 2.2, p[1] + (r() - .5) * 2.2); return [x, y, (r() - .5) * depth]; } };
}

// 무리 움직임: 들어올 때 찍어 둔 자리(src)에서 목표로, 점마다 늦게 출발하고 휘어서 온다
function morph(target, t, t0, dur, spread = .9, swirl = 1.6) {
  const { pos, col, src, delay, curl } = swarm;
  for (let i = 0; i < N; i++) {
    const p = ease((t - t0 - delay[i] * spread) / dur), a = p * (1 - p) * 4 * swirl * curl[i];
    const j = i * 3;
    const sx = src.pos[j], sy = src.pos[j + 1], sz = src.pos[j + 2], tx = target.pos[j], ty = target.pos[j + 1], tz = target.pos[j + 2];
    pos[j] = sx + (tx - sx) * p - (ty - sy) * a * .18;
    pos[j + 1] = sy + (ty - sy) * p + (tx - sx) * a * .18;
    pos[j + 2] = sz + (tz - sz) * p + a * 2.2;
    col[j] = src.col[j] + (target.col[j] - src.col[j]) * p; col[j + 1] = src.col[j + 1] + (target.col[j + 1] - src.col[j + 1]) * p; col[j + 2] = src.col[j + 2] + (target.col[j + 2] - src.col[j + 2]) * p;
  }
  swarm.m.geometry.attributes.position.needsUpdate = true; swarm.m.geometry.attributes.color.needsUpdate = true;
}
function snapshot() { swarm.src.pos.set(swarm.pos); swarm.src.col.set(swarm.col); }
// 다 모인 뒤에도 숨 쉬듯 조금 흔들린다
function shimmer(t, amp = .012) {
  const { pos } = swarm;
  for (let i = 0; i < N; i += 1) pos[i * 3 + 2] += Math.sin(t * 2.1 + i * .37) * amp;
}

// 세 칸 — 계정 로고(파랑 세 칸)
const squares = [C1, C2, C3].map((c) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .18), new THREE.MeshBasicMaterial({ color: c.clone(), transparent: true }));
  scene.add(m); return m;
});
function setSquare(i, { x, y, z = 0, size = 64, rot = 0, op = 1, glow = .62 }) {
  const m = squares[i], [wx, wy] = px(x, y), s = (size / H) * VH;
  m.position.set(wx, wy, z); m.scale.set(s, s, s); m.rotation.set(rot * .6, rot, rot * .3);
  m.material.opacity = op; m.visible = op > .001;
  m.material.color.copy([C1, C2, C3][i]).multiplyScalar(glow);
}
const hideSquares = () => squares.forEach((m) => (m.visible = false));

// ── DOM 글: data-at 초에 아래에서 떠오름 · data-split 은 글자마다 · data-count 는 숫자가 굴러 올라감 ──
function splitChars(el) {
  const walk = (node) => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const c of ch.textContent) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; frag.appendChild(s); }
        ch.replaceWith(frag);
      } else walk(ch);
    }
  };
  walk(el);
}
document.querySelectorAll('[data-split]').forEach(splitChars);
const fmt = (n) => n.toLocaleString('en-US');
const numValue = (k) => (typeof NUMBERS[k] === 'number' ? NUMBERS[k] : NUMBERS[k].value);
// 숫자 옆 글(출처 · 기준일 · 그대로 보일 값)은 처음 한 번 채운다. 확인한 팔로워면 「예상」 표시를 뺀다
const pick = (path) => path.split('.').reduce((o, k) => o[k], NUMBERS); // 「mustDone.total」 처럼 점으로 안쪽 값
document.querySelectorAll('[data-text]').forEach((el) => { const v = pick(el.dataset.text); el.textContent = typeof v === 'number' ? fmt(v) : v; });
document.querySelectorAll('[data-how]').forEach((el) => (el.textContent = NUMBERS[el.dataset.how].how));
document.querySelectorAll('[data-asof]').forEach((el) => (el.textContent = NUMBERS[el.dataset.asof].asOf));
document.querySelectorAll('[data-est]').forEach((el) => { if (NUMBERS[el.dataset.est].confirmed) el.remove(); });
function domFrame(sec, t) {
  sec.querySelectorAll('[data-at]').forEach((el) => {
    const at = +el.dataset.at;
    if (el.dataset.num) {
      const n = Math.round(numValue(el.dataset.num) * (1 - Math.pow(1 - clamp((t - at) / +(el.dataset.dur || 1.5)), 4)));
      el.textContent = fmt(n); el.style.opacity = t >= at ? 1 : 0; return;
    }
    if (el.hasAttribute('data-split')) {
      el.style.opacity = 1;
      el.querySelectorAll('.ch').forEach((c, k) => {
        const p = ease((t - at - k * .028) / .5);
        c.style.opacity = p; c.style.transform = `translateY(${(1 - p) * 26}px)`; c.style.filter = p < 1 ? `blur(${(1 - p) * 6}px)` : '';
      });
      return;
    }
    const p = ease((t - at) / .6);
    el.style.opacity = p; el.style.transform = `translateY(${(1 - p) * 24}px)`;
    if (el.dataset.strike) { // 취소선이 그어지며 흐려진다(의심을 지움)
      const q = ease((t - +el.dataset.strike) / .5);
      el.querySelector('s').style.textDecorationLine = q > 0 ? 'line-through' : 'none';
      el.style.opacity = p * (1 - q * .45);
    }
  });
}

// ── 3D 물체: 쌓이는 큐브(팔로워) · 빛 고리(사례) ──
// 큐브 — 면은 옅게, 모서리는 빛나게(UP 시리즈의 결). 바닥은 옅은 격자
const growth = (() => {
  const g = new THREE.Group();
  const grid = new THREE.GridHelper(9, 18, C3.clone().multiplyScalar(.55), C3.clone().multiplyScalar(.22));
  g.add(grid);
  const n = Math.max(1, Math.round(NUMBERS.followers.value / NUMBERS.perCube));
  const size = .72, gap = .07, cols = 2; // 2×2 바닥에 층층이 — 위로 높게 쌓인다
  const box = new THREE.BoxGeometry(size, size, size), edges = new THREE.EdgesGeometry(box);
  const cubes = [];
  for (let k = 0; k < n; k++) {
    const layer = Math.floor(k / (cols * cols)), i = k % (cols * cols), cx = (i % cols) - 1, cz = Math.floor(i / cols) - 1;
    const c = new THREE.Group();
    c.add(new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: C3.clone().multiplyScalar(.5), transparent: true, opacity: .35, depthWrite: false })));
    c.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: C1, transparent: true })));
    c.userData.home = new THREE.Vector3(cx * (size + gap), size / 2 + layer * (size + gap), cz * (size + gap));
    g.add(c); cubes.push(c);
  }
  const [wx, wy] = px(1440, 760);
  g.position.set(wx, wy, 0); g.rotation.set(.38, -.62, 0);
  g.visible = false; scene.add(g);
  return { g, cubes, grid };
})();
// 빛 고리 — 숫자 둘레를 도는 얇은 고리 + 고리를 따라 도는 빛 한 점(Z 시리즈 결)
const ring = (() => {
  const g = new THREE.Group();
  const torus = new THREE.Mesh(new THREE.TorusGeometry(4.3, .012, 6, 220), new THREE.MeshBasicMaterial({ color: C2, transparent: true }));
  const comet = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: WHITE }));
  g.add(torus, comet);
  const [wx, wy] = px(1410, 500);
  g.position.set(wx, wy, 0); g.rotation.set(1.36, .12, -.1);
  g.visible = false; scene.add(g);
  return { g, torus, comet };
})();
// 9칸 격자 — 30일 뒤 내 계정(운영자 계정 예시로 앱이 그린 계획 9칸, 그림은 이미지 AI 로 따로 만든 것 — 소개 페이지와 같은 파일)
const grid9 = (() => {
  const g = new THREE.Group(), loader = new THREE.TextureLoader(), tiles = [];
  const w = 1.1, h = w * 1.25, gap = .06;
  const loads = [];
  for (let k = 0; k < 9; k++) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(.78, .78, .8), transparent: true, side: THREE.DoubleSide }); // 조금 어둡게 — 번짐에 날아가지 않게
    loads.push(loader.loadAsync(`../img/zun-${k + 1}.jpg`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.needsUpdate = true; }).catch(() => {}));
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    tile.userData.home = new THREE.Vector3(((k % 3) - 1) * (w + gap), (1 - Math.floor(k / 3)) * (h + gap), 0);
    g.add(tile); tiles.push(tile);
  }
  const [wx, wy] = px(1430, 500);
  g.position.set(wx, wy, 0); g.rotation.set(-.1, -.42, .02);
  g.visible = false; scene.add(g);
  return { g, tiles, ready: Promise.all(loads) };
})();
const EMPTY = { pos: null };
function scatterAway(t) { // 점을 쓰지 않는 장: 흩어져 사라진다
  if (!EMPTY.pos) Object.assign(EMPTY, shape(99, []));
  morph(EMPTY, t, 0, 1.2, .4, 1.2);
}

// ── 장 정의 ──
const S = {};
S.cover = {
  dur: 4.2,
  enter() { this.T = shape(21, [textPart(textPoints('FirstFeed', '800 230px JBM', W / 2, 500, 3), 6200)]); },
  frame(t) {
    morph(this.T, t, .5, 1.7, 1.0, 1.8); shimmer(t);
    // 세 칸이 깊은 곳에서 돌며 날아와 제목 위에 선다
    [0, 1, 2].forEach((i) => {
      const p = easeBack((t - .1 - i * .14) / 1.1);
      setSquare(i, { x: W / 2 + (i - 1) * 78, y: 300 - (1 - p) * 40, z: (1 - p) * -40, size: 60, rot: (1 - p) * 4, op: clamp(p * 1.5) });
    });
    stars.rotation.y = t * .01;
  },
};
S.growth = {
  dur: 4.6,
  frame(t) {
    scatterAway(t); hideSquares();
    growth.g.visible = true;
    growth.grid.material.opacity = ease(t / .8); growth.grid.material.transparent = true;
    // 숫자가 올라가는 동안 큐브가 위에서 떨어져 한 칸씩 쌓인다(큐브 수 = 팔로워 ÷ perCube)
    const n = growth.cubes.length;
    growth.cubes.forEach((c, k) => {
      const at = .7 + (k / n) * 2.2, p = easeBack((t - at) / .45), h = c.userData.home;
      c.visible = t >= at;
      c.position.set(h.x, h.y + (1 - clamp(p)) * 3.2, h.z);
      c.children[1].material.opacity = clamp(p * 1.4);
    });
    growth.g.rotation.y = -.62 + Math.sin(t * .4) * .06;
  },
};
S.answer = {
  dur: 4,
  frame(t) {
    scatterAway(t); hideSquares();
    grid9.g.visible = true; bloom.threshold = .9; // 사진이 번짐에 하얗게 날아가지 않게
    // 인스타 격자 순서로 한 칸씩 뒤집히며 채워진다
    grid9.tiles.forEach((tile, k) => {
      const p = easeBack((t - .5 - k * .16) / .6), h = tile.userData.home;
      tile.position.set(h.x, h.y, (1 - clamp(p)) * -2);
      tile.rotation.y = (1 - clamp(p, 0, 1.1)) * Math.PI / 2;
      tile.material.opacity = clamp(p * 1.5);
    });
    grid9.g.rotation.y = -.42 + Math.sin(t * .35) * .04;
  },
};
S.stats = {
  dur: 4.2,
  frame(t) { scatterAway(t); hideSquares(); },
};
S.case = {
  dur: 7.2,
  frame(t) {
    scatterAway(t); hideSquares();
    ring.g.visible = true;
    // 고리가 그려지듯 나타나고, 빛 한 점이 고리를 따라 돈다
    const p = ease((t - .3) / 1.2);
    ring.torus.material.opacity = p; ring.torus.scale.setScalar(.85 + p * .15);
    const a = t * 1.1;
    ring.comet.position.set(Math.cos(a) * 4.3 * ring.torus.scale.x, Math.sin(a) * 4.3 * ring.torus.scale.y, 0);
    ring.comet.visible = p > .2;
    // 원인이 나오면 번짐을 낮춘다 — 「느림」이 아니었으니까
    bloom.strength = .85 - ease((t - 5.3) / 1) * .3;
  },
};
S.end = {
  dur: 3.6,
  frame(t) {
    scatterAway(t); bloom.strength = .85;
    // 세 칸이 차례로 켜진다
    [0, 1, 2].forEach((i) => {
      const p = easeBack((t - .3 - i * .22) / .7);
      setSquare(i, { x: W / 2 + (i - 1) * 78, y: 300, z: 0, size: 60 * clamp(p, 0, 1.2), rot: 0, op: clamp(p * 2) });
    });
  },
};

// ── 넘기기 ──
const sections = [...document.querySelectorAll('.slide')];
const ORDER = sections.map((s) => s.dataset.k);
// 3D 물체가 없는 장: 점은 흩어지고 별가루만. 길이는 그 장의 마지막 글이 나온 뒤 조금 더
for (const sec of sections) {
  if (S[sec.dataset.k]) continue;
  const last = Math.max(0, ...[...sec.querySelectorAll('[data-at]')].map((el) => +el.dataset.at));
  S[sec.dataset.k] = { dur: last + 1.2, frame(t) { scatterAway(t); hideSquares(); } };
}
let cur = -1, t0 = 0, frozen = null;
const chap = document.getElementById('hud-chap'), bar = document.getElementById('hud-bar'), rule = document.getElementById('hud-rule');
function go(i, at = null) {
  i = clamp(i, 0, ORDER.length - 1);
  if (cur >= 0) sections[cur].classList.remove('on');
  cur = i; sections[i].classList.add('on');
  snapshot();
  bloom.strength = .85; swarm.m.position.x = 0; growth.g.visible = false; ring.g.visible = false; grid9.g.visible = false; bloom.threshold = .05;
  S[ORDER[i]].enter?.();
  t0 = performance.now(); frozen = at;
  chap.textContent = `${String(i + 1).padStart(2, '0')} / ${String(ORDER.length).padStart(2, '0')}`;
  bar.style.transform = `scaleX(${(i + 1) / ORDER.length})`;
  if (!CAPTURE) history.replaceState(null, '', `#${i + 1}`);
}
function tick(now) {
  if (cur >= 0) {
    const sl = S[ORDER[cur]];
    const t = frozen != null ? frozen : reduce ? sl.dur + 2 : (now - t0) / 1000;
    sl.frame(t); domFrame(sections[cur], t);
    rule.style.transform = `scaleX(${ease(t / .8)})`;
    if (!reduce && frozen == null) stars.rotation.z = now * .000004;
  }
  composer.render();
  if (!CAPTURE) requestAnimationFrame(tick);
}

addEventListener('keydown', (e) => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(ORDER.length - 1);
  else if (e.key === 'r' || e.key === 'R') go(cur);
  else if (e.key === 'f' || e.key === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
});
stage.addEventListener('click', (e) => { const r = stage.getBoundingClientRect(); go(cur + (e.clientX - r.left < r.width * .3 ? -1 : 1)); });
addEventListener('resize', fit);

// 처음: 흩어진 점에서 시작(글꼴이 다 읽혀야 글자 점을 뽑을 수 있다)
await Promise.all([document.fonts.load('800 200px JBM'), document.fonts.load('800 200px Pretendard'), document.fonts.ready, grid9.ready]);
{ const r = rng(3); for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, rad = 8 + r() * 16; swarm.pos[i * 3] = Math.cos(a) * rad; swarm.pos[i * 3 + 1] = Math.sin(a) * rad * .6; swarm.pos[i * 3 + 2] = -6 - r() * 30; const k = .1 + r() * .2; swarm.col[i * 3] = C2.r * k; swarm.col[i * 3 + 1] = C2.g * k; swarm.col[i * 3 + 2] = C2.b * k; } }
hideSquares();
fit();
const start = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1, 0, ORDER.length - 1);
// 확인용 캡처: ?t=초 면 이전 장을 끝까지 지나온 상태로 만든 뒤 그 시각에 멈춘다
if (CAPTURE) {
  for (let k = 0; k < start; k++) { go(k, S[ORDER[k]].dur + 2); S[ORDER[k]].frame(S[ORDER[k]].dur + 2); }
  go(start, +Q.get('t'));
  tick(performance.now());
} else { go(start); requestAnimationFrame(tick); }
window.deck = { go, ORDER, ready: true };
