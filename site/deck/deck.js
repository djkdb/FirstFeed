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
  const s = (96 / H) * VH, gap = (22 / H) * VH, [cx, cy] = px(W / 2, 330);
  logo.cubes.forEach((m, i) => {
    const p = easeBack((t - .1 - i * .16) / 1.2), q = clamp(p, 0, 1.2), r = 1 - clamp(p);
    m.position.set(cx + (i - 1) * (s + gap), cy + r * -6 + Math.sin(t * 1.4 + i) * .03, r * -30);
    m.rotation.set(r * 5 + Math.sin(t * .8 + i) * .05, r * 7 + Math.sin(t * .6 + i * 2) * .12, 0);
    m.scale.setScalar(s * Math.max(.001, q));
  });
}

// 쌓는 블록 — 「Z」(ZUN 의 Z) 모양으로 하나씩 떨어져 쌓인다. 면은 옅게, 모서리는 빛나게
const blocks = (() => {
  const Z = ['#####', '...#.', '..#..', '.#...', '#####'];
  const g = new THREE.Group(), cells = [];
  const box = new THREE.BoxGeometry(.9, .9, .9), edges = new THREE.EdgesGeometry(box);
  Z.forEach((row, r) => [...row].forEach((chr, c) => {
    if (chr !== '#') return;
    const m = new THREE.Group();
    m.add(new THREE.Mesh(box, new THREE.MeshPhysicalMaterial({ color: C3, emissive: C3, emissiveIntensity: .25, transparent: true, opacity: .55, roughness: .3, clearcoat: 1 })));
    m.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: C1 })));
    m.userData.home = new THREE.Vector3((c - 2) * 1, (2 - r) * 1, 0);
    g.add(m); cells.push(m);
  }));
  // 아래에서 위 순서로 쌓이게
  cells.sort((a, b) => a.userData.home.y - b.userData.home.y || a.userData.home.x - b.userData.home.x);
  const grid = new THREE.GridHelper(12, 24, C3.clone().multiplyScalar(.6), C3.clone().multiplyScalar(.22));
  grid.position.y = -3; g.add(grid);
  const [x, y] = px(1440, 560); g.position.set(x, y, 0); g.scale.setScalar(.82);
  scene.add(g); g.visible = false;
  return { g, cells };
})();
function blocksFrame(step, t, now) {
  if (step < 1) return;
  blocks.g.visible = true;
  const since = step === 1 ? t : 99;
  blocks.cells.forEach((c, k) => {
    const at = .2 + k * .14, p = easeBack((since - at) / .5), h = c.userData.home;
    c.visible = since >= at;
    c.position.set(h.x, h.y + (1 - clamp(p)) * 7, h.z);
    c.rotation.y = (1 - clamp(p)) * 1.2;
  });
  blocks.g.rotation.set(.18, -.55 + Math.sin(now / 2400) * .12, 0);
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

// ── 폰: 장마다 자리 · 상태(빈 격자 · 9칸 · 소개글 · 팔로워) ──
const phone = $('phone');
const D = await fetch('../data/demo.json').then((r) => r.json()).catch(() => null);
$('ph-grid').innerHTML = Array.from({ length: 9 }, (_, k) => {
  const t = D?.tiles?.[k];
  return `<div class="t" style="--k:${k}">${t ? `<img src="../${t.src}" alt="">` : ''}${t?.planned ? '<em>계획</em>' : ''}</div>`;
}).join('');
if (D) { $('ph-name').textContent = D.name; $('ph-bio').textContent = D.bio; }
const PHONE = {
  hidden: { x: 765, y: 360, s: .7, ry: 0, rx: 18, rz: 0, op: 0 },
  first: { x: 1220, y: 130, s: 1, ry: -18, rx: 6, rz: 2, op: 1, posts: 0, fol: '0' },
  stuck: { x: 765, y: 150, s: .95, ry: 0, rx: 4, rz: 0, op: 1, posts: 0, fol: '0' },
  answer: { x: 1200, y: 130, s: 1, ry: -20, rx: 6, rz: 2, op: 1, fill: true, bio: true, posts: 9, fol: '–' },
  how: { x: 330, y: 150, s: .9, ry: 14, rx: 4, rz: -2, op: 1, fill: true, bio: true, posts: 9, fol: '–' },
  end: { x: 1240, y: 130, s: 1, ry: -16, rx: 6, rz: 2, op: 1, fill: true, bio: true, posts: 9, fol: 'count' },
};
function setPhone(st) {
  for (const k of ['x', 'y']) phone.style.setProperty('--' + k, st[k] + 'px');
  for (const k of ['ry', 'rx', 'rz']) phone.style.setProperty('--' + k, st[k] + 'deg');
  phone.style.setProperty('--s', st.s); phone.style.setProperty('--op', st.op);
  phone.classList.toggle('fill', !!st.fill); phone.classList.toggle('bio', !!st.bio);
  if (st.posts != null) $('ph-posts').textContent = st.posts;
  if (st.fol && st.fol !== 'count') $('ph-fol').textContent = st.fol;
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
const SL = {
  cover: { phone: 'hidden', frame: (s, ts) => logoFrame(ts.step) },
  why1: { phone: 'hidden' },
  why2: { phone: 'hidden', frame: (s, ts, now) => blocksFrame(s, ts.step, now) },
  first: { phone: 'first' },
  stuck: { phone: 'stuck' },
  answer: { phone: 'answer' },
  how: { phone: 'how', step: (s) => $('rail').style.setProperty('--p', (s + 1) / 4) },
  demo: { phone: 'hidden' },
  fake: { phone: 'hidden', step: (s) => $('card').classList.toggle('flag', s >= 1) },
  rule: { phone: 'hidden' },
  prompt: { phone: 'hidden', step: (s) => $('old').classList.toggle('struck', s >= 1) },
  bug: { phone: 'hidden', frame: (s, ts, now) => { counter($('clock'), NUMBERS.caseSeconds, ts.slide, .4, 2.2); laptopFrame(s, ts.step, now); } },
  learn: { phone: 'hidden' },
  end: { phone: 'end', frame: (s, ts) => { const v = counter($('count'), NUMBERS.followers.value, ts.slide, .6, 2.4); $('ph-fol').textContent = fmt(v); } },
};

let cur = -1, step = 0, slideT0 = performance.now(), stepT0 = performance.now();
const steps = (i) => +slides[i].dataset.steps || 1;
function apply(fresh) {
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
  sl.step?.(step);
  $('pg').textContent = `${String(cur + 1).padStart(2, '0')} / ${slides.length}`;
  if (!Q.has('cap')) history.replaceState(null, '', `#${cur + 1}.${step}`);
  send();
}
function go(i, s = 0) {
  i = clamp(i, 0, slides.length - 1);
  const fresh = i !== cur;
  cur = i; step = clamp(s, 0, steps(cur) - 1);
  if (fresh) slideT0 = performance.now();
  stepT0 = performance.now();
  apply(fresh);
}
function next() { if (step < steps(cur) - 1) go(cur, step + 1); else if (cur < slides.length - 1) go(cur + 1, 0); }
function prev() { if (step > 0) go(cur, step - 1); else if (cur > 0) go(cur - 1, steps(cur - 1) - 1); }

function tick(now) {
  const sl = SL[slides[cur].dataset.k] || {};
  const ts = reduce ? { slide: 99, step: 99 } : { slide: (now - slideT0) / 1000, step: (now - stepT0) / 1000 };
  logo.g.visible = blocks.g.visible = laptop.g.visible = false;
  sl.frame?.(step, ts, now);
  // 3D 가 없는 장은 그리지 않는다(빈 캔버스만 지움)
  if (logo.g.visible || blocks.g.visible || laptop.g.visible) renderer.render(scene, camera); else renderer.clear();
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
