// 최종 발표 — 단계 넘김 엔진 + 이어지는 폰(매직 무브) + 3D 물체 셋(세 칸 · 쌓는 블록 · 노트북). 입자는 쓰지 않는다.
// → 한 번 = 다음 단계(키노트 빌드처럼), 그 장의 단계가 끝나면 다음 장. 글의 들어오기는 CSS transition 이라 ← 로 돌아가면 거꾸로 사라진다.
// 발표자 창(P): 같은 출처의 BroadcastChannel 로 지금 장 · 노트 · 다음 장을 보내고, 그 창의 넘김도 받는다.
import * as THREE from 'three';
import { NUMBERS } from './numbers.js';

const W = 1920, H = 1080;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
if (Q.has('cap')) document.body.classList.add('cap');
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeIO = (p) => { p = clamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
const easeBack = (p) => { p = clamp(p); const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const fmt = (n) => n.toLocaleString('en-US');
const C1 = new THREE.Color('#A7C2FE'), C2 = new THREE.Color('#699EFE'), C3 = new THREE.Color('#007EEC');

// ── 판 맞추기 ──
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
// 빛 번짐(후처리)은 쓰지 않는다 — 투명 바탕이 까맣게 덮여 판의 그라데이션이 사라져서. 빛은 재질의 자체 발광으로
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${s})`;
  const pr = Math.min(2, Math.max(.75, s * (devicePixelRatio || 1)));
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false);
}

// ── 3D: 장면 하나에 물체 셋, 장마다 보일 것만 켠다 ──
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 200);
camera.position.set(0, 0, 20);
scene.add(new THREE.AmbientLight(0x8fa8ff, .55));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
const rim = new THREE.PointLight(0x2f7bff, 60, 40); rim.position.set(-6, -2, 6); scene.add(rim);
const VH = 2 * 20 * Math.tan(15 * Math.PI / 180);
const px = (x, y) => [((x - W / 2) / H) * VH, (-(y - H / 2) / H) * VH];

// 세 칸 — 표지에서 깊은 곳에서 돌며 날아와 로고로 선다
const logo = (() => {
  const g = new THREE.Group();
  const cubes = [C1, C2, C3].map((c) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .35, roughness: .25, metalness: .1, clearcoat: 1, clearcoatRoughness: .15 }));
    g.add(m); return m;
  });
  scene.add(g); g.visible = false;
  return { g, cubes };
})();
function logoFrame(t) {
  logo.g.visible = true;
  const s = (96 / H) * VH, gap = (40 / H) * VH, [cx, cy] = px(W / 2, 330);
  logo.cubes.forEach((m, i) => {
    const p = easeBack((t - .1 - i * .16) / 1.2), q = clamp(p, 0, 1.2), r = 1 - clamp(p);
    m.position.set(cx + (i - 1) * (s + gap), cy + r * -6 + Math.sin(t * 1.4 + i) * .03, r * -30);
    m.rotation.set(.12 + r * 5 + Math.sin(t * .5 + i) * .02, -.18 + r * 7 + Math.sin(t * .4 + i * 2) * .04, 0);
    m.scale.setScalar(s * Math.max(.001, q));
  });
}

// 노트북 — 화면이 켜져 있다가 덮개가 닫히며 꺼진다
const laptop = (() => {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x55658f, emissive: 0x0b1a3a, roughness: .3, metalness: .5, clearcoat: .8 });
  const edgeMat = new THREE.LineBasicMaterial({ color: C2 }); // 어두운 바탕에서 모양이 보이게 모서리를 빛나게
  const baseGeo = new THREE.BoxGeometry(5.2, .22, 3.4);
  g.add(new THREE.Mesh(baseGeo, metal), new THREE.LineSegments(new THREE.EdgesGeometry(baseGeo), edgeMat));
  const hinge = new THREE.Group(); hinge.position.set(0, .11, -1.7); g.add(hinge);
  const lidGeo = new THREE.BoxGeometry(5.2, 3.3, .14);
  const lid = new THREE.Mesh(lidGeo, metal); lid.position.set(0, 1.65, 0); hinge.add(lid);
  const lidEdge = new THREE.LineSegments(new THREE.EdgesGeometry(lidGeo), edgeMat); lidEdge.position.copy(lid.position); hinge.add(lidEdge);
  // 화면 — 줄글이 적힌 빛나는 판
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#071330'; cx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 14; i++) { cx.fillStyle = i % 4 === 0 ? '#699EFE' : 'rgba(167,194,254,.55)'; cx.fillRect(28 + (i % 3) * 18, 24 + i * 20, 120 + ((i * 97) % 300), 8); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.95), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  screen.position.set(0, 1.65, .075); hinge.add(screen);
  const [x, y] = px(1460, 720); g.position.set(x, y, 0); g.rotation.set(.38, -.5, 0); g.scale.setScalar(.82);
  scene.add(g); g.visible = false;
  return { g, hinge, screen };
})();
function laptopFrame(step, t, now) {
  if (step < 3) return;
  laptop.g.visible = true;
  const p = easeIO((t - .3) / 1.3);
  laptop.hinge.rotation.x = -.28 + (Math.PI / 2 + .28) * p; // 뒤로 조금 젖혀 열림 → 앞으로 눕혀 닫힘
  laptop.screen.material.opacity = 1 - p;
  laptop.g.rotation.y = -.5 + Math.sin(now / 3000) * .05;
}

// ── 점(빛) 시스템 — 운영자 계정 기념 릴스의 기법을 새로 짠 것: 가우시안 점 · 더하기 섞기 · 움직이는 점은 지난 순간을 같이 그려 꼬리 ──
const PV = `attribute vec3 color; attribute float alpha; attribute float psize; varying vec3 vC; varying float vA;
  void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.); gl_Position = projectionMatrix*mv; float z = -mv.z, px = psize*2015./max(z, .001), k = 1.;
    if (px < 1.3) { k = px*px/1.69; px = 1.3; } gl_PointSize = px*2.4; vC = color; vA = alpha*k; }`;
const PF = `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord*2.-1.; float d2 = dot(q, q); if (d2 > 1.) discard; float r2 = d2*5.76; float e = (exp(-r2*1.4) + .07*exp(-r2*.22))*vA; gl_FragColor = vec4(vC*e, e); }`;
class Pts {
  constructor(cap) {
    this.cap = cap; this.n = 0; this.P = new Float32Array(cap * 3); this.C = new Float32Array(cap * 3); this.A = new Float32Array(cap); this.S = new Float32Array(cap);
    const g = new THREE.BufferGeometry(), at = (a, k) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', at(this.P, 3)); g.setAttribute('color', at(this.C, 3)); g.setAttribute('alpha', at(this.A, 1)); g.setAttribute('psize', at(this.S, 1)); this.g = g;
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }));
    this.o.frustumCulled = false; scene.add(this.o);
  }
  begin() { this.n = 0; }
  add(x, y, z, r, g, b, a, sz) { if (this.n >= this.cap || !(a > .002)) return; const i = this.n++, j = i * 3; this.P[j] = x; this.P[j + 1] = y; this.P[j + 2] = z; this.C[j] = r; this.C[j + 1] = g; this.C[j + 2] = b; this.A[i] = a; this.S[i] = sz; }
  end() { for (const k of ['position', 'color', 'alpha', 'psize']) this.g.attributes[k].needsUpdate = true; this.g.setDrawRange(0, this.n); this.o.visible = this.n > 0; }
}
const pts = new Pts(60000);
const KT = 6, TAU = 1 / 240, TW = (() => { const w = []; let sum = 0; for (let k = 1; k < KT; k++) { const v = Math.pow(1 - k / KT, 1.3); w.push(v); sum += v; } return [.4, ...w.map((v) => .6 * v / sum)]; })();
const O0 = new Float32Array(8), O1 = new Float32Array(8);
function trail(fn, i, t, len = 1) {
  fn(i, t, O0); if (!(O0[6] > .002)) return; fn(i, t - KT * TAU * len, O1);
  const dx = O0[0] - O1[0], dy = O0[1] - O1[1], dz = O0[2] - O1[2];
  if (dx * dx + dy * dy + dz * dz < 4e-5) { pts.add(O0[0], O0[1], O0[2], O0[3], O0[4], O0[5], O0[6], O0[7]); return; }
  for (let k = 0; k < KT; k++) { if (k) fn(i, t - k * TAU * len, O1); else O1.set(O0); pts.add(O1[0], O1[1], O1[2], O1[3], O1[4], O1[5], O1[6] * TW[k], O1[7]); }
}
const rng = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const gauss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const lerp = (a, b, t) => a + (b - a) * t, prog = (t, a, b) => clamp((t - a) / (b - a)), eo5 = (t) => 1 - Math.pow(1 - t, 5);
const K1 = [.655, .761, .996], K2 = [.412, .62, .996], K3 = [0, .494, .925], KR = [1, .35, .43], ARMC = [K1, K2, K3];

// 「남은 게 없었습니다」 — 아무것도 없는 화면에 점 하나(나). 궤도만 희미하게
function seedFrame(step, ts) {
  if (step < 1) return;
  const [cx, cy] = px(1430, 660), a = eo5(prog(ts.step + (step > 1 ? 9 : 0), .3, 1.6)), pulse = 1 + .12 * Math.sin(ts.slide * 3);
  pts.add(cx, cy, 0, 1, 1, 1, a * 1.3, .2 * pulse); pts.add(cx, cy, 0, ...K1, a * .6, .9 * pulse);
  for (let rI = 0; rI < 3; rI++) { const rad = 1.2 + rI * .95; for (let k = 0; k < 140; k++) { const th = k / 140 * 6.283 + ts.slide * (.3 - rI * .08); pts.add(cx + rad * Math.cos(th), cy + rad * Math.sin(th) * .34, rad * Math.sin(th) * .5, ...K2, a * (.22 + .6 * Math.pow(.5 + .5 * Math.sin(th - ts.slide * 1.4 + rI * 2), 6)), .034); } }
}

// 「규칙은 내가, 확인은 코드가」 — 글(점)이 고리를 돈다. 지어낸 것(빨강)은 코드 관문에서 튕겨 「다시 쓴다」로 건너가 파랑이 되어 돌아온다
const LOOP = (() => { const r = rng(41), a = []; for (let i = 0; i < 150; i++) a.push({ ph: r(), bad: i % 5 === 0, off: (r() - .5) * .16, sp: .085 + r() * .02 }); return a; })();
function loopPos(i, t, o) {
  const p = LOOP[i], [cx, cy] = px(1440, 540), Rr = 2.72, u = ((t * p.sp + p.ph) % 1 + 1) % 1;
  // 고리: 위(AI가 쓴다) → 오른쪽(코드가 대조) → 아래(AI가 검토) → 왼쪽(다시 쓴다) → 위
  const arc = (v) => { const th = Math.PI / 2 - v * 2 * Math.PI; return [cx + (Rr + p.off) * Math.cos(th), cy + (Rr + p.off) * Math.sin(th), 0]; };
  let pos, c = K1, a = .9;
  if (!p.bad) pos = arc(u);
  else if (u < .25) { pos = arc(u); c = KR; }                                  // 관문까지는 빨강
  else if (u < .5) { const v = (u - .25) / .25, e = v * v * (3 - 2 * v); pos = [lerp(cx + Rr, cx - Rr, e), cy + Math.sin(v * Math.PI) * .5 * (p.off > 0 ? 1 : -1), Math.sin(v * Math.PI) * 1.4]; c = [lerp(KR[0], K2[0], e), lerp(KR[1], K2[1], e), lerp(KR[2], K2[2], e)]; a = .9 + 1.2 * Math.exp(-v * 9); }
  else pos = arc(.75 + (u - .5) / .5 * .25);                                   // 다시 써서 위로
  o[0] = pos[0]; o[1] = pos[1]; o[2] = pos[2]; o[3] = c[0]; o[4] = c[1]; o[5] = c[2]; o[6] = a * 1.5; o[7] = p.bad && u < .5 ? .11 : .08;
}
function loopFrame(step, ts) {
  const on = eo5(prog(ts.slide, .5, 1.6)), [cx, cy] = px(1440, 540);
  for (let k = 0; k < 420; k++) { const th = k / 420 * 6.283; pts.add(cx + 2.72 * Math.cos(th), cy + 2.72 * Math.sin(th), 0, ...K1, .3 * on, .034); }
  const s0 = pts.n; for (let i = 0; i < LOOP.length; i++) trail(loopPos, i, ts.slide, 5);
  for (let k = s0; k < pts.n; k++) pts.A[k] *= on;
  // 관문 — 빨강이 닿을 때마다 번쩍
  const hit = LOOP.reduce((m, p) => { if (!p.bad) return m; const u = ((ts.slide * p.sp + p.ph) % 1 + 1) % 1; return Math.max(m, Math.exp(-Math.abs(u - .25) * 60)); }, 0);
  pts.add(cx + 2.72, cy, 0, 1, .6, .65, on * hit * 1.2, .5);
}

// 마무리 — 「4개월의 기록」: 세 팔 은하(팔 색 = 로고 세 칸). 「고맙습니다」에서 팔 하나가 사각형 하나로 모인다
const GAL = (() => { const r = rng(5), a = [], G = 24; for (let i = 0; i < 1728; i++) { const arm = i % 3, u = r(), rad = .12 + 3.5 * Math.pow(u, .75), k = Math.floor(i / 3);
  a.push({ arm, rad, th: arm * 2 * Math.PI / 3 + 1.25 * Math.log(1 + rad * 2.3) + gauss(r) * (.16 + .16 * u), w: .5 / (.6 + Math.sqrt(rad * 2.3)), hy: gauss(r) * .1 * Math.exp(-rad / 2), dl: .9 * r(), ra: r(), lx: (arm - 1) * 1.75 + ((k % G) / (G - 1) - .5) * 1.4, ly: (Math.floor(k / G) / (G - 1) - .5) * 1.4 }); } return a; })();
const GDUST = (() => { const r = rng(31), a = []; for (let i = 0; i < 7000; i++) { const arm = i % 3, u = r(), rad = .1 + 3.9 * Math.pow(u, .8); a.push([arm, rad, arm * 2 * Math.PI / 3 + 1.25 * Math.log(1 + rad * 2.3) + gauss(r) * (.22 + .2 * u), gauss(r) * .13 * Math.exp(-rad / 1.8), .5 / (.6 + Math.sqrt(rad * 2.3)), .14 * r(), r()]); } return a; })();
let GT = 0, GU = -1;                                                           // 장에 들어온 뒤 시간 · 모이기 시작한 시각(-1 = 아직)
const TILT = 1.02, CT = Math.cos(TILT), ST = Math.sin(TILT);
function galPos(i, t, o) {
  const g = GAL[i], [cx, cy] = px(1420, 520), eb = eo5(prog(t, .3 + g.dl, 1.6 + g.dl)), th = g.th + g.w * t, r = g.rad * eb, x = r * Math.cos(th), zz = r * Math.sin(th), y = g.hy * eb;
  let X = cx + x, Y = cy + y * CT + zz * ST * .55 * 1, Z = zz * CT;           // 기울여 본 원반
  let c = g.rad < .5 ? [lerp(1, ARMC[g.arm][0], g.rad / .5), lerp(1, ARMC[g.arm][1], g.rad / .5), lerp(1, ARMC[g.arm][2], g.rad / .5)] : ARMC[g.arm], a = .95 * Math.min(1, eb * 4) * (g.arm === 2 ? 1.35 : 1), sz = .062;
  if (GU >= 0) { const u = easeIO(prog(t, GU + .5 * g.ra, GU + 1.9)); X = lerp(X, cx + g.lx, u); Y = lerp(Y, cy + g.ly, u) + Math.sin(u * Math.PI) * (g.ra - .5) * 1.6; Z = lerp(Z, 0, u); a = lerp(a, 1.1, u); c = ARMC[g.arm]; }
  o[0] = X; o[1] = Y; o[2] = Z; o[3] = c[0]; o[4] = c[1]; o[5] = c[2]; o[6] = a; o[7] = sz;
}
function galaxyFrame(step, ts) {
  GT = ts.slide; GU = step >= 1 ? ts.slide - ts.step : -1;
  const [cx, cy] = px(1420, 520), dOut = GU >= 0 ? 1 - easeIO(prog(GT, GU, GU + 1.3)) : 1;
  if (dOut > 0) for (const g of GDUST) { const eb = eo5(prog(GT, .3 + g[6] * .9, 1.8 + g[6] * .9)), th = g[2] + g[4] * GT, r = g[1] * eb, zz = r * Math.sin(th); pts.add(cx + r * Math.cos(th), cy + g[3] * eb * CT + zz * ST * .55, zz * CT, ...ARMC[g[0]], (.05 + g[5]) * Math.min(1, eb * 3) * dOut * .8, .055); }
  for (let i = 0; i < GAL.length; i++) trail(galPos, i, GT, 2);
}

// ── 폰: 장마다 자리 · 상태(빈 격자 · 9칸 · 소개글 · 팔로워) ──
const phone = $('phone');
const D = await fetch('../data/demo.json').then((r) => r.json()).catch(() => null);
$('ph-grid').innerHTML = Array.from({ length: 9 }, (_, k) => {
  const t = D?.tiles?.[k];
  return `<div class="t" style="--k:${k}">${t ? `<img src="../${t.src}" alt="">` : ''}${t?.planned ? '<em>계획</em>' : ''}</div>`;
}).join('');
if (D) {
  $('ph-name').textContent = D.name; $('ph-bio').textContent = D.bio;
  // 하이라이트 — 채워진 계정에서만(빈 계정은 「새로 만들기」 하나)
  $('ph-hls').insertAdjacentHTML('beforeend', (D.highlights || []).slice(0, 3).map((h) => `<div class="h"><i style="background:${h.bg};color:${h.fg}">${h.mark}</i>${h.label}</div>`).join(''));
}
const PHONE = {
  hidden: { x: 765, y: 330, s: .7, ry: 0, rx: 18, rz: 0, op: 0 },
  first: { x: 1240, y: 118, s: 1, ry: -18, rx: 6, rz: 2, op: 1, posts: 0, fol: '0' },
  stuck: { x: 765, y: 150, s: .9, ry: 0, rx: 3, rz: 0, op: 1, posts: 0, fol: '0' },
  // 채워진 계정은 화면을 조금 내려(스크롤) 9칸이 다 보이게
  answer: { x: 1180, y: 118, s: 1, ry: -20, rx: 6, rz: 2, op: 1, fill: true, bio: true, posts: 9, fol: '–', scroll: -158 },
  how: { x: 330, y: 118, s: .9, ry: 14, rx: 4, rz: -2, op: 1, fill: true, bio: true, posts: 9, fol: '–', scroll: -158 },
  end: { x: 1420, y: 118, s: .9, ry: -16, rx: 6, rz: 2, op: 1, fill: true, bio: true, posts: 9, fol: '–', scroll: -158 },
};
function setPhone(st) {
  for (const k of ['x', 'y']) phone.style.setProperty('--' + k, st[k] + 'px');
  for (const k of ['ry', 'rx', 'rz']) phone.style.setProperty('--' + k, st[k] + 'deg');
  phone.style.setProperty('--s', st.s); phone.style.setProperty('--op', st.op); phone.style.setProperty('--scroll', (st.scroll || 0) + 'px');
  phone.classList.toggle('fill', !!st.fill); phone.classList.toggle('bio', !!st.bio);
  if (st.posts != null) $('ph-posts').textContent = st.posts;
  if (st.fol) $('ph-fol').textContent = st.fol;
}

// ── 숫자 채우기(numbers.js 한 곳) ──
const pick = (path) => path.split('.').reduce((o, k) => o[k], NUMBERS);
document.querySelectorAll('[data-text]').forEach((el) => { const v = pick(el.dataset.text); el.textContent = typeof v === 'number' ? fmt(v) : v; });
document.querySelectorAll('[data-est]').forEach((el) => { if (NUMBERS[el.dataset.est].confirmed) el.remove(); });

// ── 낱말 쪼개기(.words) — 낱말마다 아래에서 솟아오른다 ──
document.querySelectorAll('.words').forEach((el) => {
  let i = 0;
  const walk = (node) => {
    for (const c of [...node.childNodes]) {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
          w.appendChild(inner); frag.appendChild(w);
        });
        c.replaceWith(frag);
      } else if (c.nodeName !== 'BR') walk(c);
    }
  };
  walk(el);
});

// ── 장마다 하는 일(폰 자리 · 3D · 숫자) ──
const slides = [...document.querySelectorAll('.slide')];
function counter(el, target, t, at, dur) {
  const v = Math.round(target * (1 - Math.pow(1 - clamp((t - at) / dur), 4)));
  el.textContent = fmt(v); return v;
}
const LIGHT = { cover: [960, 330], why1: [760, 320], why2: [1450, 560], first: [1430, 520], stuck: [960, 560], answer: [1380, 520], how: [520, 520], rules: [960, 560], demo: [960, 480], fake: [1400, 500], rule: [1440, 540], prompt: [900, 660], bug: [1460, 660], learn: [960, 640], end: [1600, 520] };
const SL = {
  cover: { phone: 'hidden', frame: (s, ts) => logoFrame(ts.step) },
  why1: { phone: 'hidden', frame: (s, ts) => seedFrame(s, ts) },
  why2: { phone: 'hidden', step: (s) => { $('fan').classList.toggle('s1', s === 1); $('fan').classList.toggle('s2', s >= 2); } },
  first: { phone: 'first' },
  stuck: { phone: 'stuck', step: (s) => phone.classList.toggle('pulse', s >= 3) },
  answer: { phone: 'answer' },
  how: { phone: 'how', step: (s) => $('rail').style.setProperty('--p', (s + 1) / 4) },
  demo: { phone: 'hidden' },
  fake: { phone: 'hidden', step: (s) => $('card').classList.toggle('flag', s >= 1) },
  rule: { phone: 'hidden', frame: (s, ts) => loopFrame(s, ts) },
  prompt: { phone: 'hidden', step: (s) => $('old').classList.toggle('struck', s >= 1) },
  bug: { phone: 'hidden', step: (s) => stage.classList.toggle('lightsout', s >= 3), frame: (s, ts, now) => { counter($('clock'), NUMBERS.caseSeconds, ts.slide, .4, 2.2); laptopFrame(s, ts.step, now); } },
  learn: { phone: 'hidden' },
  rules: { phone: 'hidden' },
  end: { phone: 'hidden', frame: (s, ts) => galaxyFrame(s, ts) },
};

let leaveTimer = 0;
let cur = -1, step = 0, slideT0 = performance.now(), stepT0 = performance.now();
const steps = (i) => +slides[i].dataset.steps || 1;
function apply(fresh, from) {
  // 나가는 장은 잠깐 남아 흐려지며 위로 빠진다
  if (fresh && from >= 0 && !reduce) {
    slides.forEach((sl) => sl.classList.remove('leaving'));
    slides[from].classList.add('leaving');
    clearTimeout(leaveTimer); leaveTimer = setTimeout(() => slides[from].classList.remove('leaving'), 360);
  }
  slides.forEach((sl, i) => {
    const on = i === cur;
    sl.classList.toggle('on', on);
    sl.querySelectorAll('[data-s]').forEach((el) => {
      const show = on && step >= +el.dataset.s;
      // 새로 들어온 장은 한 프레임 쉬었다가 켠다 — 그래야 transition 이 처음부터 돈다
      if (show && fresh && !reduce) { el.classList.remove('in'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in'))); }
      else el.classList.toggle('in', show);
    });
  });
  const sl = SL[slides[cur].dataset.k] || {};
  setPhone(PHONE[sl.phone || 'hidden']);
  const [lx, ly] = LIGHT[slides[cur].dataset.k] || [1380, 330];
  $('light').style.setProperty('--lx', lx + 'px'); $('light').style.setProperty('--ly', ly + 'px');
  if (slides[cur].dataset.k !== 'bug') stage.classList.remove('lightsout');
  if (sl.phone !== 'stuck') phone.classList.remove('pulse');
  sl.step?.(step);
  $('pg').textContent = `${String(cur + 1).padStart(2, '0')} / ${slides.length}`;
  if (!Q.has('cap')) history.replaceState(null, '', `#${cur + 1}.${step}`);
  send();
}
function go(i, s = 0) {
  i = clamp(i, 0, slides.length - 1);
  const fresh = i !== cur, from = cur;
  cur = i; step = clamp(s, 0, steps(cur) - 1);
  if (fresh) slideT0 = performance.now();
  stepT0 = performance.now();
  apply(fresh, from);
}
function next() { if (step < steps(cur) - 1) go(cur, step + 1); else if (cur < slides.length - 1) go(cur + 1, 0); }
function prev() { if (step > 0) go(cur, step - 1); else if (cur > 0) go(cur - 1, steps(cur - 1) - 1); }

function tick(now) {
  const sl = SL[slides[cur].dataset.k] || {};
  const ts = reduce ? { slide: 99, step: 99 } : { slide: (now - slideT0) / 1000, step: (now - stepT0) / 1000 };
  logo.g.visible = laptop.g.visible = false; pts.begin();
  sl.frame?.(step, ts, now); pts.end();
  // 3D 가 없는 장은 그리지 않는다(빈 캔버스만 지움)
  if (logo.g.visible || laptop.g.visible || pts.n) renderer.render(scene, camera); else renderer.clear();
  requestAnimationFrame(tick);
}

// ── 발표자 창 ──
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('firstfeed-deck') : null;
function send() {
  if (!bc) return;
  const sl = slides[cur], nx = slides[cur + 1];
  bc.postMessage({ type: 'state', i: cur, n: slides.length, step, steps: steps(cur), label: sl.dataset.label, notes: sl.querySelector('.notes')?.textContent.trim() ?? '', next: nx ? nx.dataset.label : '끝' });
}
bc?.addEventListener('message', (e) => {
  if (e.data?.type === 'next') next(); else if (e.data?.type === 'prev') prev(); else if (e.data?.type === 'hello') send();
});

addEventListener('keydown', (e) => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(slides.length - 1);
  else if (e.key === 'p' || e.key === 'P') window.open('presenter.html', 'ff-presenter', 'width=1100,height=760');
  else if (e.key === 'f' || e.key === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
});
stage.addEventListener('click', (e) => { const r = stage.getBoundingClientRect(); if (e.clientX - r.left < r.width * .25) prev(); else next(); });
addEventListener('resize', fit);

await Promise.all([document.fonts.load('800 100px Pretendard'), document.fonts.load('700 40px JBM'), document.fonts.ready]);
fit();
const [hs, hst] = location.hash.slice(1).split('.').map((v) => parseInt(v, 10));
go((hs || 1) - 1, hst || 0);
requestAnimationFrame(tick);
window.deck = { go, next, prev, ready: true };
