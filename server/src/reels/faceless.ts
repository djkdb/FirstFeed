// 얼굴 없는 정보 릴스 틀(2026-12-11, 자동 릴스) — 대본 → 편집 화면을 「AI 정보 크리에이터」 꼴로 한 번에 깐다.
// 첫 판(문장마다 그라데이션 + 큰 글자)은 사용자가 「정말 별로」 — 글자만 바뀌는 슬라이드였다. 그래서 운영자가 재 둔 AI 정보 릴스 6편의
// 숫자(장면 평균 1.4~1.8초 · 첫 컷 1초 안팎 · 3초에 컷 3~4번)와 보이는 문법(말 한 줄마다 다른 물건에 낱말 · 작은 자막 + 핵심 낱말만 강조 ·
// 증거 화면으로 줌)을 목표로 다시 짰다:
//   문장마다 소품(입력창 · 목록 · 숫자 · 낱말 카드, props.ts) → 긴 문장은 컷 2개(같은 소품을 확 당긴 컷 또는 출처 화면) ·
//   목록은 항목마다 컷 · 자막은 아래에 작게(숫자 · 영문만 강조색) · 큰 제목은 소품이 대신한다.
// 시간은 scriptToTimeline(목소리 시간 또는 글자 수 추정)이 정한 문장 시간을 그대로 쓰고, 그 안을 나눌 뿐이다.
// 움직임 값은 모션 규칙(reels.motion: 자막 등장 8 · 퇴장 6 프레임 이하, 강조 2개 이하) 안에서만 쓴다.
import { scriptToTimeline, type ScriptSentence, type TimelineResult } from './scriptTimeline.ts';
import { defaultTextStyle, FPS, STYLE_PRESETS, uid, W, type Camera, type Prop, type ReelDoc, type Scene, type TextClip, type TextMotion, type ThemedLook } from './model.ts';
import { propFor } from './props.ts';

export interface FacelessShot {
  sentence: number;
  /** 편집 화면 · 영상이 읽는 주소(릴스 미디어 주소) */
  src: string;
  host: string;
}

/** 강조할 낱말 — 화면 글자 안의 숫자(단위 붙은 채) 먼저, 없으면 영문 이름 하나. 글자 안에 실제로 있는 것만(모션 규칙) */
export function emphasisWord(text: string): string | null {
  const num = /\d[\d,.]*\s?(?:%|배|개|명|원|초|분|시간|일|주|달|년|만|억|천|가지|단계|번|위|GB|MB|K|k)?/.exec(text);
  if (num) return num[0].trim();
  const en = /\/?[A-Za-z][A-Za-z0-9+.#-]{1,}/.exec(text);
  return en ? en[0] : null;
}

/** 비트마다 바탕 결 — 어두운 계열만(흰 글자 · 밝은 카드가 늘 읽힌다). 두 번째 컷은 옆 결로 바꿔 컷이 보이게 */
const LOOK: Record<string, [ThemedLook, ThemedLook]> = {
  hook: ['aurora', 'night'],
  tension: ['night', 'deep'],
  point: ['deep', 'aurora3'],
  payoff: ['aurora3', 'aurora'],
  action: ['aurora2', 'night'],
};

/** 컷 하나의 최소 길이(초) — 이보다 짧으면 쪼개지 않는다. 레퍼런스 최소 장면이 0.3~0.4초지만 말과 같이 읽혀야 해서 0.8초 */
const MIN_CUT = 0.8;
/** 이 길이(초)를 넘는 문장은 컷 2개로 — 레퍼런스 장면 평균 1.4~1.8초 */
const SPLIT_OVER = 2.2;

const subMotion = (word: string | null, onPhoto: boolean): TextMotion => ({
  enter: 'rise',
  enterFrames: 6,
  exit: 'fade',
  exitFrames: 4,
  // 사진 위(출처 화면)에서는 색만 바꾼 글자가 읽히는지 잴 수 없어 형광펜 — 모션 규칙 emphasis_unknown_bg
  emphasis: word ? [{ word, style: onPhoto ? 'highlight' : 'color' }] : [],
  accent: 'none',
  accentColor: 'accent',
  loop: 'none',
});

interface Cut {
  start: number;
  duration: number;
  prop?: Prop;
  shot?: FacelessShot;
  camera: Camera;
  look: ThemedLook;
  name: string;
}

/** 문장 하나(start ~ start+duration)를 컷으로 나눈다 */
function cutsFor(x: ScriptSentence, i: number, total: number, start: number, duration: number, shot: FacelessShot | undefined): Cut[] {
  const prop = propFor(x, i, total);
  const beat = x.beat ?? (i === 0 ? 'hook' : i === total - 1 ? 'action' : 'point');
  const [lookA, lookB] = LOOK[beat] ?? ['night', 'deep'];
  const name = `${i + 1}. ${(x.on_screen ?? x.say).slice(0, 18)}`;
  const sec = duration / FPS;
  // 목록: 항목마다 컷(말이 항목을 읽는 동안 하나씩 켜진다) — 컷이 너무 짧아지면 항목을 묶는다
  if (prop.kind === 'list') {
    const n = Math.max(1, Math.min(prop.items.length, Math.floor(sec / MIN_CUT)));
    const per = Math.floor(duration / n);
    return Array.from({ length: n }, (_, j) => {
      const active = n === 1 ? prop.items.length - 1 : Math.round(((j + 1) * (prop.items.length - 1)) / n);
      return { start: start + j * per, duration: j === n - 1 ? duration - j * per : per, prop: { ...prop, active, settled: j > 0 }, camera: j === 0 ? 'zoom-in' : 'none', look: lookA, name: `${name} (${j + 1})` };
    });
  }
  const first: Cut = { start, duration, prop, camera: 'zoom-in', look: lookA, name };
  if (sec < SPLIT_OVER && !shot) return [first];
  // 두 번째 컷 — 출처 화면이 있으면 그 화면으로 확 당기고, 없으면 같은 소품(다 된 모습)을 확 당긴다(점프 줌)
  const a = Math.round(duration * (shot ? 0.45 : 0.55));
  const b: Cut = shot
    ? { start: start + a, duration: duration - a, shot, camera: 'punch', look: lookB, name: `${name} · 출처` }
    : { start: start + a, duration: duration - a, prop: { ...prop, settled: true } as Prop, camera: 'punch', look: lookB, name: `${name} · 당김` };
  return [{ ...first, duration: a }, b];
}

export function facelessTimeline(doc: ReelDoc, sentences: ScriptSentence[], opts: { totalSeconds: number; timing?: Array<{ start: number; duration: number }>; gapFrames?: number; shots: FacelessShot[] }): TimelineResult {
  // 장면 지시가 없는 대본(v1)이어도 문장마다 시간을 받게 — 장면은 여기서 새로 깐다
  const withShot = sentences.map((x) => ({ ...x, shot: x.shot?.trim() || x.say.slice(0, 24) }));
  // 장면 · 글자는 모두 새로 깐다 — 같은 릴스에 자동 만들기를 다시 돌렸을 때 앞 판의 제목 · 출처 글자가 남아 겹쳤다(2026-12-11 확인).
  // 올린 파일 목록(assets) · 소리는 그대로 둔다
  const base: ReelDoc = { ...doc, layout: 'full', scenes: [], texts: [] };
  const r = scriptToTimeline(base, withShot, opts);
  const shotAt = new Map(opts.shots.map((s) => [s.sentence, s]));
  // 문장 시간 = scriptToTimeline 이 깐 문장 장면(목소리 시간 · 쉼 포함)
  const cuts = r.doc.scenes.flatMap((s, i) => cutsFor(sentences[i]!, i, sentences.length, s.start, s.duration, shotAt.get(i)));
  const scenes: Scene[] = cuts.map((c) => ({
    id: uid(),
    name: c.name,
    start: c.start,
    duration: c.duration,
    media: c.shot ? { src: c.shot.src, kind: 'image', trim: 0 } : null,
    bg: c.shot ? null : { kind: 'themed', look: c.look },
    camera: c.camera,
    ...(c.prop ? { prop: c.prop } : {}),
  }));
  const onShotAt = (frame: number) => cuts.some((c) => c.shot && frame >= c.start && frame < c.start + c.duration);

  // 큰 제목은 소품이 대신한다 — 같은 말이 두 번 보이지 않게. 자막은 아래에 작게(흰 글씨 검정 테두리), 숫자 · 영문만 강조
  const texts: TextClip[] = r.doc.texts
    .filter((t) => t.subtitle || t.style.preset !== 'title')
    .map((t) => {
      if (!t.subtitle) return t;
      const onShot = onShotAt(t.start) || onShotAt(t.start + t.duration - 1);
      // 출처 화면(흰 페이지) 위에서는 테두리 글씨가 페이지 글자와 엉켜 검정 박스로(2026-12-11 프레임 판)
      const style = { ...t.style, ...(onShot ? STYLE_PRESETS.blackbox.style : STYLE_PRESETS.stroke.style), size: 54, y: 1440, width: 920 };
      return { ...t, style, motion: subMotion(emphasisWord(t.text), onShot) };
    });
  // 출처 화면 컷에는 어디서 온 화면인지 작게 — 남의 페이지를 보이는 만큼 출처를 밝힌다
  for (const c of cuts) {
    if (!c.shot) continue;
    texts.push({ id: uid(), start: c.start, duration: c.duration, text: `출처 · ${c.shot.host}`, subtitle: false, style: { ...defaultTextStyle(), preset: 'blackbox', size: 34, bold: false, x: W / 2, y: 1600, width: 840 } });
  }
  return { ...r, doc: { ...r.doc, scenes, texts, bg: { kind: 'themed', look: 'night' }, progress: 'accent' } };
}
