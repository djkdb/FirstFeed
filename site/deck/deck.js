// 최종 발표 — 단계 넘김 + 장마다 뜻이 있는 3D 물체(9칸 피드 · 다섯 단계 받침대 · 검사 고리 · 노트북).
// → 한 번 = 다음 단계, 그 장이 끝나면 다음 장. 글은 CSS transition 이라 ← 로 돌아가면 거꾸로 사라진다.
// 3D 물체는 장마다 목표 자리 · 투명도를 받고 매 프레임 그쪽으로 다가간다 — 장을 넘어가도 끊기지 않게.
import * as THREE from 'three';
import { NUMBERS } from './numbers.js';

const W = 1920, H = 1080;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
if (Q.has('cap')) document.body.classList.add('cap');
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const eo = (p) => 1 - Math.pow(1 - clamp(p), 3);
const eio = (p) => { p = clamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
const fmt = (n) => n.toLocaleString('en-US');
const BLUE = [0xA7C2FE, 0x699EFE, 0x007EEC];

// ── 판 · 렌더러 ──
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
renderer.setClearColor(0, 0);
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${s})`;
  renderer.setPixelRatio(Math.min(2, Math.max(.75, s * (devicePixelRatio || 1)))); renderer.setSize(W, H, false);
}
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 200); camera.position.set(0, 0, 20);
scene.add(new THREE.AmbientLight(0xa9b9ff, .9));
const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(5, 8, 9); scene.add(sun);
const rim = new THREE.PointLight(0x3f8bff, 90, 50); rim.position.set(-7, -3, 7); scene.add(rim);
const VH = 2 * 20 * Math.tan(15 * Math.PI / 180), U = VH / H;       // 화면 1px = U 단위
const px = (x, y) => [(x - W / 2) * U, -(y - H / 2) * U];

// 물체마다 투명도를 한 번에 — 재질의 원래 투명도에 곱한다
function fadeable(group) {
  const mats = []; group.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.transparent = true; m.userData.base = m.opacity; mats.push(m); }); });
  group.userData = { mats, op: 0, tgt: 0 };
  return group;
}
function setOp(group, dt) {
  const u = group.userData; u.op += (u.tgt - u.op) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
  group.visible = u.op > .01; u.mats.forEach((m) => (m.opacity = m.userData.base * u.op * (m.userData.k ?? 1)));
}

// ── ① 9칸 피드 — 표지(채워진 격자) · 막힌 것(빈 칸) · 끝(다시 채워짐) ──
const feed = (() => {
  const g = new THREE.Group(), slabs = [], TL = new THREE.TextureLoader();
  const geo = new THREE.BoxGeometry(1, 1.25, .07), edge = new THREE.EdgesGeometry(geo);
  for (let k = 0; k < 9; k++) {
    const tex = TL.load(`../img/zun-${k + 1}.jpg`); tex.colorSpace = THREE.SRGBColorSpace;
    const side = new THREE.MeshStandardMaterial({ color: 0x1a2a5c, roughness: .5 });
    const front = new THREE.MeshBasicMaterial({ map: tex }), back = new THREE.MeshStandardMaterial({ color: 0x14224e, roughness: .6 });
    const m = new THREE.Mesh(geo, [side, side, side, side, front, back]);
    const ln = new THREE.LineSegments(edge, new THREE.LineBasicMaterial({ color: BLUE[0] }));
    const s = new THREE.Group(); s.add(m, ln); s.position.set(((k % 3) - 1) * 1.08, (1 - Math.floor(k / 3)) * 1.33, 0);
    s.userData = { front, back, side, ln: ln.material, home: s.position.clone() }; g.add(s); slabs.push(s);
  }
  scene.add(fadeable(g)); g.userData.pose = { x: 1380, y: 540, s: 1, ry: -.5, rx: .16 }; g.userData.cur = { ...g.userData.pose };
  return { g, slabs };
})();
const FEED = {
  cover: { x: 1420, y: 540, s: 1.62, ry: -.5, rx: .14, fill: true },
  why: { x: 1440, y: 560, s: 1.25, ry: -.38, rx: .12, fill: false },   // 남은 게 없다 = 빈 칸
  block: { x: 1470, y: 600, s: 1.35, ry: -.3, rx: .1, fill: false },
  end: { x: 1440, y: 540, s: 1.5, ry: -.46, rx: .14, fill: true },
};
function feedFrame(k, ts, dt, now) {
  const pose = FEED[k], g = feed.g, u = g.userData; u.tgt = pose ? 1 : 0; setOp(g, dt);
  if (pose) u.pose = pose;
  const c = u.cur, a = reduce ? 1 : 1 - Math.exp(-dt * 4); for (const key of ['x', 'y', 's', 'ry', 'rx']) c[key] += (u.pose[key] - c[key]) * a;
  const [wx, wy] = px(c.x, c.y); g.position.set(wx, wy, 0); g.scale.setScalar(c.s); g.rotation.set(c.rx, c.ry + Math.sin(now / 2600) * .05, 0);
  feed.slabs.forEach((s, i) => {
    const f = u.pose.fill ? eo((ts.slide - .5 - i * .13) / .8) : 0, sd = s.userData;
    sd.front.userData.k = f; sd.back.userData.k = sd.side.userData.k = .25 + .75 * f; sd.ln.userData.k = 1 - .75 * f;
    s.rotation.y = (1 - f) * Math.PI * (u.pose.fill ? 1 : 0); s.position.z = Math.sin(now / 1500 + i * 1.3) * .05 + (1 - f) * (u.pose.fill ? -.6 : 0);
    // 빈 칸은 차례로 깜빡인다(무엇을 올릴지 모르는 자리)
    if (!u.pose.fill) sd.ln.userData.k = .45 + .55 * Math.pow(.5 + .5 * Math.sin(now / 420 - i * .7), 4);
  });
}

// ── ② 다섯 단계 받침대 + 빛기둥 ──
const pipe = (() => {
  const g = new THREE.Group(), plats = [];
  const pg = new THREE.BoxGeometry(2.1, .26, 2.1);
  const std = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, emissive: 0x2f6bff, emissiveIntensity: e, roughness: .35, metalness: .15 });
  const emblem = [
    () => new THREE.Mesh(new THREE.SphereGeometry(.42, 32, 20), std(0xdfe8ff)),                                   // 정체성 — 나
    () => { const e = new THREE.Group(); BLUE.forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.36, .36, .36), std(c)); m.position.set((i - 1) * .46, 0, 0); e.add(m); }); return e; },   // 브랜딩 — 세 색
    () => new THREE.Mesh(new THREE.BoxGeometry(.72, .9, .06), std(0x699EFE)),                                    // 템플릿 — 틀 하나
    () => { const e = new THREE.Group(); [0, 1, 2].forEach((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.72, .9, .05), std(BLUE[i])); m.position.set(i * .13 - .13, 0, -i * .16 + .16); e.add(m); }); return e; },   // 카드 여러 장
    () => new THREE.Mesh(new THREE.BoxGeometry(.9, .62, .5), std(0xa7c2fe)),                                      // 올릴 폴더
  ];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Group(), base = new THREE.Mesh(pg, std(0x23397a));
    const ln = new THREE.LineSegments(new THREE.EdgesGeometry(pg), new THREE.LineBasicMaterial({ color: BLUE[1] }));
    const em = emblem[i](); em.position.y = .78; p.add(base, ln, em); p.position.x = (i - 2) * 3.0; p.userData = { base, em, ln };
    g.add(p); plats.push(p);
  }
  // 잇는 선
  const rail = new THREE.Mesh(new THREE.BoxGeometry(12, .04, .08), new THREE.MeshBasicMaterial({ color: BLUE[1], opacity: .5 })); rail.position.y = -.05; g.add(rail);
  // 빛기둥
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.2, 2.6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fb4ff, opacity: .1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 1.45; g.add(beam);
  const [, wy] = px(0, 610); g.position.set(0, wy, 0); g.rotation.x = .42;
  scene.add(fadeable(g)); g.userData.bx = -6;
  return { g, plats, beam };
})();
function pipeFrame(on, step, dt, now) {
  const g = pipe.g, u = g.userData; u.tgt = on ? 1 : 0; setOp(g, dt); if (!g.visible) return;
  u.bx += ((step - 2) * 3.0 - u.bx) * (reduce ? 1 : 1 - Math.exp(-dt * 5)); pipe.beam.position.x = u.bx;
  pipe.plats.forEach((p, i) => {
    const act = clamp(1 - Math.abs(p.position.x - u.bx) / 1.6), done = i < step ? 1 : 0;
    p.userData.base.material.emissiveIntensity = .05 + .5 * act + .12 * done; p.position.y = .22 * act;
    p.userData.em.rotation.y = now / 1400 * (act > .5 ? 1 : .25) + i; p.userData.em.position.y = .78 + .12 * act + Math.sin(now / 900 + i) * .03;
    p.userData.em.scale.setScalar(.8 + .3 * act);
  });
  document.querySelectorAll('.pl').forEach((el, i) => el.classList.toggle('on', i === step));
}

// ── ③ 검사 고리 — 글(카드)이 고리를 지난다. 근거 없는 것(빨강)은 튕겨 돌아가 다시 써져서(파랑) 온다 ──
const gate = (() => {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, .07, 16, 80), new THREE.MeshStandardMaterial({ color: 0x8fb4ff, emissive: 0x4f8dff, emissiveIntensity: .8, roughness: .3 }));
  ring.rotation.y = Math.PI / 2 - .35; g.add(ring);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(7.4, .03, .5), new THREE.MeshBasicMaterial({ color: BLUE[1], opacity: .22 })); belt.position.y = -.62; g.add(belt);
  const cards = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.78, 1.0, .05), new THREE.MeshStandardMaterial({ color: 0xe6edff, emissive: 0x2f6bff, emissiveIntensity: .15, roughness: .4 })); m.userData.bad = i % 3 === 1; g.add(m); cards.push(m); }
  const [wx, wy] = px(1410, 560); g.position.set(wx, wy, 0); g.rotation.set(.16, -.2, 0);
  scene.add(fadeable(g)); return { g, ring, cards };
})();
const RED = new THREE.Color(0xff6b7d), WHITE = new THREE.Color(0xe6edff), OKB = new THREE.Color(0x8fb4ff);
function gateFrame(on, dt, now) {
  const g = gate.g; g.userData.tgt = on ? 1 : 0; setOp(g, dt); if (!g.visible) return;
  let flash = 0; const t = now / 1000;
  gate.cards.forEach((m, i) => {
    const u = ((t / 6 + i / gate.cards.length) % 1 + 1) % 1, bad = m.userData.bad; let x, y = 0, rz = 0, a;
    if (!bad) { x = -3.4 + u * 6.8; a = Math.min(1, u * 8, (1 - u) * 8); m.material.color.copy(u > .5 ? OKB : WHITE); }
    else if (u < .5) { x = -3.4 + u * 6.8; a = Math.min(1, u * 8); m.material.color.copy(RED); flash = Math.max(flash, Math.exp(-Math.abs(u - .5) * 40)); }
    else { const v = (u - .5) / .5, e = eio(v); x = lerp(0, -3.4, e) - Math.sin(v * Math.PI) * .2; y = Math.sin(v * Math.PI) * 1.9; rz = e * Math.PI * 2; a = Math.min(1, (1 - v) * 6); m.material.color.copy(RED).lerp(OKB, e); flash = Math.max(flash, Math.exp(-v * 14)); }
    m.position.set(x, y, 0); m.rotation.set(0, .25, rz); m.material.userData.k = a; m.material.emissive.copy(m.material.color); m.material.emissiveIntensity = .35;
  });
  gate.ring.material.emissive.copy(OKB).lerp(RED, clamp(flash)); gate.ring.material.color.copy(gate.ring.material.emissive); gate.ring.material.emissiveIntensity = .8 + flash * 1.4;
  gate.ring.scale.setScalar(1 + flash * .08);
}

// ── ④ 노트북 — 덮개가 닫히며 화면이 꺼진다 ──
const laptop = (() => {
  const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: 0x5a6b98, roughness: .3, metalness: .5 }), em = new THREE.LineBasicMaterial({ color: BLUE[1] });
  const bg = new THREE.BoxGeometry(5.2, .22, 3.4); g.add(new THREE.Mesh(bg, metal), new THREE.LineSegments(new THREE.EdgesGeometry(bg), em));
  const hinge = new THREE.Group(); hinge.position.set(0, .11, -1.7); g.add(hinge);
  const lg = new THREE.BoxGeometry(5.2, 3.3, .14), lid = new THREE.Mesh(lg, metal), le = new THREE.LineSegments(new THREE.EdgesGeometry(lg), em); lid.position.y = le.position.y = 1.65; hinge.add(lid, le);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 320; const c = cv.getContext('2d'); c.fillStyle = '#0a1a44'; c.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 14; i++) { c.fillStyle = i % 4 === 0 ? '#8fb4ff' : 'rgba(167,194,254,.6)'; c.fillRect(28 + (i % 3) * 18, 24 + i * 20, 120 + ((i * 97) % 300), 8); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.95), new THREE.MeshBasicMaterial({ map: tex })); screen.position.set(0, 1.65, .075); hinge.add(screen);
  const [wx, wy] = px(1430, 640); g.position.set(wx, wy, 0); g.rotation.set(.36, -.5, 0); g.scale.setScalar(.95);
  scene.add(fadeable(g)); g.userData.close = 0; return { g, hinge, screen };
})();
function laptopFrame(on, closed, dt) {
  const g = laptop.g, u = g.userData; u.tgt = on ? 1 : 0; setOp(g, dt); if (!g.visible) return;
  u.close += ((closed ? 1 : 0) - u.close) * (reduce ? 1 : 1 - Math.exp(-dt * 2.6));
  laptop.hinge.rotation.x = -.28 + (Math.PI / 2 + .28) * eio(u.close); laptop.screen.material.userData.k = 1 - u.close;
}

// ── 숫자(numbers.js) ──
const pick = (path) => path.split('.').reduce((o, k) => o[k], NUMBERS);
document.querySelectorAll('[data-text]').forEach((el) => { const v = pick(el.dataset.text); el.textContent = typeof v === 'number' ? fmt(v) : v; });

// ── 넘김 ──
const slides = [...document.querySelectorAll('.slide')], CH = ['START', 'BLOCK', 'BUILD', 'PROOF', 'NEXT'];
let cur = -1, step = 0, slideT0 = performance.now(), stepT0 = performance.now(), leaveTimer = 0, last = performance.now();
const steps = (i) => +slides[i].dataset.steps || 1;
function apply(fresh, from) {
  if (fresh && from >= 0 && !reduce) { slides.forEach((s) => s.classList.remove('leaving')); slides[from].classList.add('leaving'); clearTimeout(leaveTimer); leaveTimer = setTimeout(() => slides[from].classList.remove('leaving'), 300); }
  slides.forEach((sl, i) => {
    const on = i === cur; sl.classList.toggle('on', on);
    sl.querySelectorAll('[data-s]').forEach((el) => { const show = on && step >= +el.dataset.s; if (show && fresh && !reduce) { el.classList.remove('in'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in'))); } else el.classList.toggle('in', show); });
  });
  const sl = slides[cur], k = sl.dataset.k, c = +sl.dataset.c;
  stage.classList.toggle('paper', sl.classList.contains('paper'));
  $('ch').innerHTML = `${CH[c]}<b>${sl.dataset.label}</b>`;
  [...$('rail').children].forEach((el, i) => el.classList.toggle('on', i === c));
  $('pg').textContent = `${String(cur + 1).padStart(2, '0')} / ${slides.length}`;
  $('bar').style.transform = `scaleX(${(cur + (step + 1) / steps(cur)) / slides.length})`;
  if (k === 'fake') { $('ex').classList.toggle('flag', step >= 1); $('exn').style.opacity = step >= 1 ? 1 : 0; }
  if (!Q.has('cap')) history.replaceState(null, '', `#${cur + 1}.${step}`);
  send();
}
function go(i, s = 0) { i = clamp(i, 0, slides.length - 1); const fresh = i !== cur, from = cur; cur = i; step = clamp(s, 0, steps(cur) - 1); if (fresh) slideT0 = performance.now(); stepT0 = performance.now(); apply(fresh, from); }
function next() { if (step < steps(cur) - 1) go(cur, step + 1); else if (cur < slides.length - 1) go(cur + 1, 0); }
function prev() { if (step > 0) go(cur, step - 1); else if (cur > 0) go(cur - 1, steps(cur - 1) - 1); }

function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const k = slides[cur].dataset.k, ts = reduce ? { slide: 99, step: 99 } : { slide: (now - slideT0) / 1000, step: (now - stepT0) / 1000 };
  feedFrame(k, ts, dt, now); pipeFrame(k === 'pipe', step, dt, now); gateFrame(k === 'gate', dt, now); laptopFrame(k === 'bug', step >= 3, dt);
  if (k === 'bug') $('clock').textContent = fmt(Math.round(NUMBERS.caseSeconds * (1 - Math.pow(1 - clamp((ts.slide - .3) / 2.2), 4))));
  if (feed.g.visible || pipe.g.visible || gate.g.visible || laptop.g.visible) renderer.render(scene, camera); else renderer.clear();
  requestAnimationFrame(tick);
}

// ── 발표자 창 ──
const bc = 'BroadcastChannel' in window ? new BroadcastChannel('firstfeed-deck') : null;
function send() { if (!bc) return; const sl = slides[cur], nx = slides[cur + 1]; bc.postMessage({ type: 'state', i: cur, n: slides.length, step, steps: steps(cur), label: sl.dataset.label, notes: sl.querySelector('.notes')?.textContent.trim() ?? '', next: nx ? nx.dataset.label : '끝' }); }
bc?.addEventListener('message', (e) => { if (e.data?.type === 'next') next(); else if (e.data?.type === 'prev') prev(); else if (e.data?.type === 'hello') send(); });

addEventListener('keydown', (e) => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Home') go(0); else if (e.key === 'End') go(slides.length - 1);
  else if (e.key === 'p' || e.key === 'P') window.open('presenter.html', 'ff-presenter', 'width=1100,height=760');
  else if (e.key === 'f' || e.key === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
});
stage.addEventListener('click', (e) => { const r = stage.getBoundingClientRect(); if (e.clientX - r.left < r.width * .25) prev(); else next(); });
addEventListener('resize', fit);

await Promise.all([document.fonts.load('800 100px Pretendard'), document.fonts.load('600 20px JBM'), document.fonts.ready]);
fit();
const [hs, hst] = location.hash.slice(1).split('.').map((v) => parseInt(v, 10));
go((hs || 1) - 1, hst || 0);
requestAnimationFrame(tick);
window.deck = { go, next, prev, ready: true };
