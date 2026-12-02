// 최종 발표 — 단계 넘김 엔진 + 이어지는 폰(매직 무브) + 3D 물체 셋(세 칸 · 쌓는 블록 · 노트북). 입자는 쓰지 않는다.
// → 한 번 = 다음 단계(키노트 빌드처럼), 그 장의 단계가 끝나면 다음 장. 글의 들어오기는 CSS transition 이라 ← 로 돌아가면 거꾸로 사라진다.
// 발표자 창(P): 같은 출처의 BroadcastChannel 로 지금 장 · 노트 · 다음 장을 보내고, 그 창의 넘김도 받는다.
import * as THREE from 'three';
import { NUMBERS } from './numbers.js';
import { createSpace } from './space.js';

const W = 1920, H = 1080;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const Q = new URLSearchParams(location.search);
if (Q.has('cap')) document.body.classList.add('cap');
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeIO = (p) => { p = clamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
const fmt = (n) => n.toLocaleString('en-US');

// ── 판 맞추기 ──
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
// 빛 번짐(후처리)은 쓰지 않는다 — 투명 바탕이 까맣게 덮여 판의 그라데이션이 사라져서. 빛은 재질의 자체 발광으로
const space = createSpace($('space'), reduce);
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${s})`;
  const pr = Math.min(2, Math.max(.75, s * (devicePixelRatio || 1)));
  renderer.setPixelRatio(pr); renderer.setSize(W, H, false); space.resize(Math.min(1.5, pr));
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

// 노트북 — 화면이 켜져 있다가 덮개가 닫히며 꺼진다
const laptop = (() => {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x8396c8, emissive: 0x132a5e, roughness: .28, metalness: .45, clearcoat: .9 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xA7C2FE }); // 어두운 바탕에서 모양이 보이게 모서리를 빛나게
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

// FirstFeed 로고(소개 페이지 · 파비콘과 같은 여섯 칸 표시) — 목차 피드의 프로필 사진
const FF_LOGO = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#09090B"/><g fill="#F4F4F5"><rect x="7" y="9" width="5" height="6" rx="1"/><rect x="20" y="9" width="5" height="6" rx="1"/><rect x="13.5" y="17" width="5" height="6" rx="1"/></g><g fill="#45454D"><rect x="13.5" y="9" width="5" height="6" rx="1"/><rect x="7" y="17" width="5" height="6" rx="1"/><rect x="20" y="17" width="5" height="6" rx="1"/></g></svg>`);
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
  hub: { x: 1250, y: 118, s: 1.16, ry: 0, rx: 0, rz: 0, op: 1, toc: true, bio: true, posts: 9, fol: '–' },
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
  phone.classList.toggle('fill', !!st.fill); phone.classList.toggle('bio', !!st.bio); phone.classList.toggle('toc', !!st.toc);
  // 목차 피드일 때는 발표의 프로필, 아니면 예시 계정의 프로필
  $('ph-handle').textContent = st.toc ? 'firstfeed' : (D?.handle ?? 'zun_it_'); $('ph-av').src = $('ph-nav-av').src = st.toc ? FF_LOGO : '../img/zun-avatar.jpg';
  $('ph-name').textContent = st.toc ? 'FirstFeed · 최종 발표' : (D?.name ?? ''); $('ph-bio').textContent = st.toc ? '올리기 전에, 30일 뒤 내 계정부터\nCUVIC 바이브 코딩 대회 · 이성준' : (D?.bio ?? '');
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
// ── 목차 = 폰 안의 피드. 칸 하나가 한 장이고, 커서가 순서대로 눌러 들어간다 ──
const CHAPTERS = [
  { t: '시작한 이유', first: 'why1', d: '대학교 3학년, 남은 게 없었습니다' },
  { t: '막힌 것', first: 'stuck', d: '올릴 때마다 같은 세 가지' },
  { t: 'FirstFeed', first: 'answer', d: '30일 뒤 내 계정부터' },
  { t: '시연', first: 'demo', d: '직접 보여드릴게요' },
  { t: '지어내지 않기', first: 'fake', d: 'AI는 그럴듯하게 지어냅니다' },
  { t: '프롬프트', first: 'prompt', d: '세는 일은 코드에' },
  { t: '버그 하나', first: 'bug', d: '360초면 끝날 일이' },
  { t: '배운 것', first: 'learn', d: 'AI가 코드를 쓰는 동안' },
  { t: '마무리', first: 'end', d: '남은 것' },
];
const TONE = [['#2F7BFF', '#0B2A6B'], ['#699EFE', '#1B3A8C'], ['#A7C2FE', '#3B6FE0'], ['#0F2E7A', '#06163F'], ['#007EEC', '#0A2460'], ['#5C8DF6', '#14307A'], ['#8FB4FF', '#2456C8'], ['#1B3A8C', '#081A4A'], ['#3B6FE0', '#0B2A6B']];
$('ph-toc').innerHTML = CHAPTERS.map((c, i) => `<div class="tc" data-i="${i}" style="--a:${TONE[i][0]};--b:${TONE[i][1]}"><u>${String(i + 1).padStart(2, '0')}</u><b>${c.t}</b></div>`).join('');
// 칸 표지 그림 — 불러와진 것만 쓴다(없거나 못 불러오면 그 칸은 TONE 그라데이션 그대로)
const TOC_IMG = [];
CHAPTERS.forEach((c, i) => {
  const src = `toc/${String(i + 1).padStart(2, '0')}.jpg`, im = new Image();
  im.onload = () => { TOC_IMG[i] = src; const el = document.querySelector(`.tc[data-i="${i}"]`); el.style.setProperty('--img', `url(${src})`); el.classList.add('img'); };
  im.src = src;
});
// 둘째 장부터는 그 장의 첫 화면 앞에 「피드로 돌아온」 화면을 끼운다
CHAPTERS.forEach((c, i) => {
  if (i === 0) return;
  const el = document.createElement('section'); el.className = 'slide hub'; el.dataset.k = 'hub'; el.dataset.ch = i; el.dataset.steps = 1; el.dataset.label = `피드 → ${c.t}`;
  el.innerHTML = `<div class="ab hub-k fx-up" data-s="0">다음 피드 · ${i + 1} / ${CHAPTERS.length}</div><div class="ab hub-no fx-up" data-s="0" style="--d:.15s">${String(i + 1).padStart(2, '0')}</div><div class="ab hub-t words" data-s="0" style="--d:.3s">${c.t}</div><div class="ab hub-d fx-up" data-s="0" style="--d:.7s">${c.d}</div><img class="ab hub-art fx-up" data-s="0" style="--d:.45s" src="toc/${String(i + 1).padStart(2, '0')}.jpg" alt="" onerror="this.remove()"><div class="ab hub-prog fx-up" data-s="0" style="--d:.9s">${CHAPTERS.map((_, j) => `<i class="${j < i ? 'done' : j === i ? 'now' : ''}"></i>`).join('')}</div><aside class="notes">(피드로 돌아옴 — → 를 누르면 커서가 「${c.t}」 칸을 누른다)</aside>`;
  document.querySelector(`.slide[data-k="${c.first}"]`).before(el);
});
const slides = [...document.querySelectorAll('.slide')];

// 커서 — 휘어진 길로 미끄러져 가서, 누르고(움찔 · 물결), 칸이 화면 가득 커지며 그 장으로 들어간다
const cursor = $('cursor'), CUR = { x: 1700, y: 960, raf: 0, turn: 0 };
const stagePt = (el) => { const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(), k = W / sr.width; return { x: (r.left - sr.left) * k, y: (r.top - sr.top) * k, w: r.width * k, h: r.height * k }; };
const placeCursor = () => (cursor.style.transform = `translate(${CUR.x - 8}px,${CUR.y - 6}px)`);
function glide(tx, ty, dur) {
  return new Promise((res) => {
    cancelAnimationFrame(CUR.raf); const x0 = CUR.x, y0 = CUR.y, t0 = performance.now();
    if (reduce) { CUR.x = tx; CUR.y = ty; placeCursor(); res(); return; }
    // 가운데가 살짝 휘는 길(손목으로 미는 느낌) + 끝에서 부드럽게 멈춤
    const dx = tx - x0, dy = ty - y0, L = Math.hypot(dx, dy) || 1, bend = Math.min(90, L * .18), nx = -dy / L, ny = dx / L;
    const stepf = (now) => { const p = clamp((now - t0) / dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, b = Math.sin(e * Math.PI) * bend;
      CUR.x = x0 + dx * e + nx * b; CUR.y = y0 + dy * e + ny * b; placeCursor(); if (p < 1) CUR.raf = requestAnimationFrame(stepf); else res(); };
    CUR.raf = requestAnimationFrame(stepf);
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
let clicking = false;
async function hubEnter(ch, firstTime) {
  const turn = ++CUR.turn;
  document.querySelectorAll('.tc').forEach((t, i) => { t.classList.toggle('seen', i < ch); t.classList.remove('hover', 'press'); });
  cursor.style.opacity = 1; placeCursor();
  await wait(firstTime ? 2600 : 1500); if (turn !== CUR.turn) return;      // 폰이 자리 잡을 때까지
  const r = stagePt(document.querySelector(`.tc[data-i="${ch}"]`));
  await glide(r.x + r.w * .58, r.y + r.h * .62, 1050); if (turn !== CUR.turn) return;
  document.querySelector(`.tc[data-i="${ch}"]`).classList.add('hover');
}
async function hubClick() {
  if (clicking) return; clicking = true;
  const ch = +slides[cur].dataset.ch, tile = document.querySelector(`.tc[data-i="${ch}"]`), turn = ++CUR.turn;
  let r = stagePt(tile);
  if (Math.hypot(CUR.x - (r.x + r.w * .58), CUR.y - (r.y + r.h * .62)) > 30) await glide(r.x + r.w * .58, r.y + r.h * .62, 650);   // 아직 안 갔으면 서둘러 간다
  tile.classList.add('hover'); await wait(140);
  cursor.classList.add('down'); tile.classList.add('press');
  const rp = $('ripple'); rp.style.setProperty('--x', CUR.x + 'px'); rp.style.setProperty('--y', CUR.y + 'px'); rp.classList.remove('go'); void rp.offsetWidth; rp.classList.add('go');
  await wait(170); cursor.classList.remove('down'); tile.classList.remove('press');
  // 칸이 화면 가득 커진다
  r = stagePt(tile); const z = $('zoom');
  z.querySelector('u').textContent = String(ch + 1).padStart(2, '0'); z.querySelector('b').textContent = CHAPTERS[ch].t;
  z.style.transition = 'none'; const img = TOC_IMG[ch]; z.classList.toggle('img', !!img);
  z.style.background = img ? `#030D30 url(${img}) right center / auto 100% no-repeat` : `linear-gradient(150deg,${TONE[ch][0]},${TONE[ch][1]})`;
  Object.assign(z.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', opacity: 1, borderRadius: '6px' }); void z.offsetWidth;
  z.style.transition = reduce ? 'none' : 'left .6s cubic-bezier(.7,0,.2,1),top .6s cubic-bezier(.7,0,.2,1),width .6s cubic-bezier(.7,0,.2,1),height .6s cubic-bezier(.7,0,.2,1),border-radius .6s,opacity .45s';
  Object.assign(z.style, { left: '0px', top: '0px', width: W + 'px', height: H + 'px', borderRadius: '0px' }); z.classList.add('full');
  cursor.style.opacity = 0;
  await wait(1050);
  if (turn === CUR.turn) go(cur + 1, 0);
  await wait(60); z.style.opacity = 0; z.classList.remove('full'); clicking = false;
}
function counter(el, target, t, at, dur) {
  const v = Math.round(target * (1 - Math.pow(1 - clamp((t - at) / dur), 4)));
  el.textContent = fmt(v); return v;
}
const LIGHT = { hub: [1480, 520], why1: [760, 320], why2: [1450, 560], first: [1430, 520], stuck: [960, 560], era: [1500, 600], answer: [1380, 520], how: [520, 520], rules: [960, 560], demo: [960, 480], fake: [1400, 500], rule: [1440, 540], prompt: [900, 660], bug: [1460, 660], learn: [960, 640], end: [1600, 520] };
const SL = {
  hub: { phone: 'hub' },
  why1: { phone: 'hidden' },
  why2: { phone: 'hidden', step: (s) => { $('fan').classList.toggle('s1', s === 1); $('fan').classList.toggle('s2', s >= 2); } },
  first: { phone: 'first' },
  stuck: { phone: 'stuck', step: (s) => phone.classList.toggle('pulse', s >= 3) },
  era: { phone: 'hidden' },
  answer: { phone: 'answer' },
  how: { phone: 'how', step: (s) => $('rail').style.setProperty('--p', (s + 1) / 4) },
  demo: { phone: 'hidden' },
  fake: { phone: 'hidden', step: (s) => $('card').classList.toggle('flag', s >= 1) },
  rule: { phone: 'hidden' },
  prompt: { phone: 'hidden', step: (s) => $('old').classList.toggle('struck', s >= 1) },
  bug: { phone: 'hidden', step: (s) => stage.classList.toggle('lightsout', s >= 3), frame: (s, ts, now) => { counter($('clock'), NUMBERS.caseSeconds, ts.slide, .4, 2.2); laptopFrame(s, ts.step, now); } },
  learn: { phone: 'hidden' },
  rules: { phone: 'hidden' },
  end: { phone: 'end' },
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
  if (slides[cur].dataset.k === 'hub') { if (fresh) hubEnter(+slides[cur].dataset.ch, from < 0); } else { CUR.turn++; cursor.style.opacity = 0; }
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
function next() { if (clicking) return; if (slides[cur].dataset.k === 'hub' && cur < slides.length - 1) { hubClick(); return; } if (step < steps(cur) - 1) go(cur, step + 1); else if (cur < slides.length - 1) go(cur + 1, 0); }
function prev() { if (step > 0) go(cur, step - 1); else if (cur > 0) go(cur - 1, steps(cur - 1) - 1); }

function tick(now) {
  const sl = SL[slides[cur].dataset.k] || {};
  const ts = reduce ? { slide: 99, step: 99 } : { slide: (now - slideT0) / 1000, step: (now - stepT0) / 1000 };
  laptop.g.visible = false;
  space.frame(now, cur, slides[cur].dataset.k === 'end' && step >= 1);
  sl.frame?.(step, ts, now);
  // 3D 가 없는 장은 그리지 않는다(빈 캔버스만 지움)
  if (laptop.g.visible) renderer.render(scene, camera); else renderer.clear();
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
