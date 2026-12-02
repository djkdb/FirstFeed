// 뒤 배경의 「우주」 — 발표 전체가 한 공간이고, 장을 넘길 때마다 카메라가 다음 자리로 날아간다(별이 빛줄기로 늘어남).
// 운영자 계정 기념 릴스의 결(별 · 빛 번짐 · 폭죽)을 발표 바탕으로: 가우시안 점 · 더하기 섞기 · 닫힌 식 폭죽. 글과 폰은 그 위에 얹힌다.
import * as THREE from 'three';

const W = 1920, H = 1080, GAP = 70;                       // 장 사이 거리
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rng = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const C1 = [.655, .761, .996], C2 = [.412, .62, .996], C3 = [0, .494, .925], CW = [1, 1, 1];

const PV = `attribute vec3 color; attribute float alpha; attribute float psize; varying vec3 vC; varying float vA;
  void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.); gl_Position = projectionMatrix*mv; float z = -mv.z, px = psize*2015./max(z, .001), k = 1.;
    if (px < 1.4) { k = px*px/1.96; px = 1.4; } gl_PointSize = px*2.4; vC = color; vA = z > .3 ? alpha*k : 0.; }`;
const PF = `varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord*2.-1.; float d2 = dot(q, q); if (d2 > 1.) discard; float r2 = d2*5.76; float e = (exp(-r2*1.4) + .07*exp(-r2*.22))*vA; gl_FragColor = vec4(vC*e, e); }`;
const ADD = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };

export function createSpace(canvas, reduce) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .1, 600);
  // 별 — 카메라 둘레 상자 안에서 되감긴다(끝없이 날 수 있게)
  const N = 2600, BOX = [120, 70, 320], r = rng(7), base = new Float32Array(N * 3), tw = new Float32Array(N);
  const P = new Float32Array(N * 3), C = new Float32Array(N * 3), A = new Float32Array(N), S = new Float32Array(N);
  for (let i = 0; i < N; i++) { base.set([(r() - .5) * BOX[0], (r() - .5) * BOX[1], r() * BOX[2]], i * 3); const c = r() < .3 ? C2 : r() < .5 ? C1 : CW; C.set(c, i * 3); S[i] = .05 + .16 * r() ** 3; tw[i] = r() * 6.283; }
  const g = new THREE.BufferGeometry(); const at = (a, k) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', at(P, 3)); g.setAttribute('color', at(C, 3)); g.setAttribute('alpha', at(A, 1)); g.setAttribute('psize', at(S, 1));
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, ...ADD })); stars.frustumCulled = false; scene.add(stars);
  // 빛줄기(빠를 때만)
  const LP = new Float32Array(N * 6), LC = new Float32Array(N * 6), lg = new THREE.BufferGeometry();
  lg.setAttribute('position', at(LP, 3)); lg.setAttribute('color', at(LC, 3));
  const streaks = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); streaks.frustumCulled = false; scene.add(streaks);
  // 폭죽(마지막 장) — 닫힌 식: 끌림 + 중력, 지난 순간 넷을 같이 그려 꼬리
  const FN = 30000, FP = new Float32Array(FN * 3), FC = new Float32Array(FN * 3), FA = new Float32Array(FN), FS = new Float32Array(FN), fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute('position', at(FP, 3)); fgeo.setAttribute('color', at(FC, 3)); fgeo.setAttribute('alpha', at(FA, 1)); fgeo.setAttribute('psize', at(FS, 1));
  const fw = new THREE.Points(fgeo, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, ...ADD })); fw.frustumCulled = false; scene.add(fw);
  const SHELL = [[.2, 4, 3.6, -10, 700, 9], [.9, -9, 4.4, -8, 420, 6.5], [1.5, 10.5, -1.5, -6, 420, 6], [2.3, 1, 5.2, -14, 800, 10], [3.1, -3, 5.6, -10, 520, 7.5], [3.9, 9, 4, -5, 380, 5.5], [4.8, 5.5, 1.5, -16, 900, 11]]
    .map(([t, x, y, z, n, v], bi) => { const q = rng(500 + bi), ps = []; for (let j = 0; j < n; j++) { const u = q() * 2 - 1, th = q() * 6.283, s = Math.sqrt(1 - u * u); ps.push([s * Math.cos(th), u, s * Math.sin(th), v * (.82 + .18 * Math.sqrt(q())), 1.7 + .6 * q(), q() * 6.283, j % 3 === 0 ? CW : [C1, C2, C3][bi % 3]]); } return { t, x, y, z, ps }; });
  const LOOP = 7.5;
  let z = 0, lastZ = 0, last = performance.now(), fwT0 = -1;

  function fireworks(t, zc) {
    let n = 0; const put = (x, y, zz, c, a, s) => { if (n >= FN || a < .003) return; FP.set([x, y, zz], n * 3); FC.set(c, n * 3); FA[n] = a; FS[n] = s; n++; };
    if (t >= 0) { const tl = t % LOOP;
      for (const B of SHELL) { const tau0 = tl - B.t; if (tau0 < -.6 || tau0 > 3) continue;
        if (tau0 < 0) { const u = 1 - Math.pow(-tau0 / .6, 3); for (let k = 0; k < 8; k++) put(B.x, B.y - 10 * (1 - u) - k * .12, zc + B.z, CW, .9 * (1 - k / 8), .1); continue; }
        put(B.x, B.y, zc + B.z, CW, .8 * Math.exp(-tau0 * 14), 1.2); put(B.x, B.y, zc + B.z, C3, .05 * Math.min(1, tau0 * 3) * Math.exp(-tau0 * .5), 14);
        for (const p of B.ps) for (let k = 0; k < 4; k++) { const tau = tau0 - k * .03; if (tau < 0 || tau > p[4]) continue; const f = (1 - Math.exp(-1.9 * tau)) / 1.9, life = tau / p[4];
          let a = Math.pow(1 - life, 1.4) * Math.min(1, tau * 25) * (1 - k / 4) * 1.5; if (life > .55) a *= .55 + .45 * Math.sin(tau * 38 + p[5]);
          const c = tau < .25 ? CW : p[6]; put(B.x + p[0] * p[3] * f, B.y + p[1] * p[3] * f - .5 * tau * tau, zc + B.z + p[2] * p[3] * f, c, a, .1); } } }
    for (const k of ['position', 'color', 'alpha', 'psize']) fgeo.attributes[k].needsUpdate = true; fgeo.setDrawRange(0, n); fw.visible = n > 0;
  }

  return {
    resize(pr) { renderer.setPixelRatio(pr); renderer.setSize(W, H, false); },
    // idx: 지금 장 번호 · party: 폭죽을 쏠지
    frame(now, idx, party) {
      const dt = Math.min(.1, (now - last) / 1000); last = now;
      const tgt = -idx * GAP; z += (tgt - z) * (reduce ? 1 : 1 - Math.exp(-dt * 3.0));
      const speed = Math.abs(z - lastZ) / Math.max(dt, .001); lastZ = z;
      const t = now / 1000, sway = reduce ? 0 : 1;
      cam.position.set(Math.sin(t * .11) * .6 * sway, Math.cos(t * .09) * .35 * sway, z + 20); cam.lookAt(Math.sin(t * .07) * .4 * sway, 0, z - 40);
      cam.rotation.z = Math.sin(t * .05) * .01 + clamp(speed / 400) * .05 * Math.sign(tgt - z || 1);
      const len = Math.min(26, speed * .035), sb = clamp(speed / 60);
      for (let i = 0; i < N; i++) { const j = i * 3;
        // 카메라 앞 상자 안으로 되감기
        let zz = base[j + 2] - ((z + 20) % BOX[2]); zz = ((zz % BOX[2]) + BOX[2]) % BOX[2]; const wz = z + 20 - zz, x = base[j], y = base[j + 1];
        P[j] = x; P[j + 1] = y; P[j + 2] = wz; const near = clamp(zz / 14) * clamp((BOX[2] - zz) / 60); A[i] = (.5 + .5 * Math.sin(t * 1.3 + tw[i])) * .9 * near;
        LP.set([x, y, wz, x, y, wz - len * Math.sign(tgt - z || 1) * -1], i * 6); const b = sb * near * .7; LC.set([C[j] * b, C[j + 1] * b, C[j + 2] * b, 0, 0, 0], i * 6); }
      for (const k of ['position', 'alpha']) g.attributes[k].needsUpdate = true; lg.attributes.position.needsUpdate = true; lg.attributes.color.needsUpdate = true; streaks.visible = speed > 4;
      if (party && fwT0 < 0) fwT0 = t; if (!party) fwT0 = -1;
      fireworks(party && !reduce ? t - fwT0 : -1, z);
      renderer.render(scene, cam);
    },
  };
}
