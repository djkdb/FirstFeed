// 얼굴 없는 정보 릴스 틀(2026-12-11, 자동 릴스) — 대본 → 편집 화면을 「AI 정보 크리에이터」 꼴로 한 번에 깐다.
// 그 꼴(사용자가 말한 레퍼런스의 보이는 문법): 어두운 바탕 · 문장마다 바뀌는 화면 · 큰 화면 글자 + 숫자 강조색 · 아래 진행 막대 ·
// 근거가 있는 문장은 출처 페이지(형광펜 칠한 곳)로 천천히 확대. 얼굴 · 캐릭터 영상이 없어도 영상이 비지 않게 한다.
// 자막 · 큰 제목 · 장면 시간은 scriptToTimeline 한 곳이 정하고(테스트 있음) 여기서는 모양만 바꾼다 — 사용자는 편집 화면에서 그대로 고친다.
// 움직임 값은 모션 규칙(reels.motion: 자막 등장 8 · 퇴장 6 프레임 이하, 강조 2개 이하) 안에서만 쓴다.
import { scriptToTimeline, type ScriptSentence, type TimelineResult } from './scriptTimeline.ts';
import { defaultTextStyle, STYLE_PRESETS, uid, W, type ReelDoc, type Scene, type TextClip, type TextMotion, type ThemedLook } from './model.ts';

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
  const en = /[A-Za-z][A-Za-z0-9+.#-]{1,}/.exec(text);
  return en ? en[0] : null;
}

/** 출처 화면이 없는 장면의 바탕 — 비트마다 결이 바뀌게(어두운 계열만: 흰 글자가 늘 읽힌다) */
const LOOK: Record<string, ThemedLook> = { hook: 'aurora', tension: 'night', point: 'deep', payoff: 'aurora3', action: 'aurora2' };

/** 사진 위(출처 화면)에서는 색만 바꾼 글자가 읽히는지 잴 수 없어 형광펜(highlight)으로 — 모션 규칙 emphasis_unknown_bg */
const fade = (enter: TextMotion['enter'], enterFrames: number, exitFrames: number, word: string | null, accent: TextMotion['accent'] = 'none', onPhoto = false): TextMotion => ({
  enter,
  enterFrames,
  exit: exitFrames ? 'fade' : 'none',
  exitFrames,
  emphasis: word ? [{ word, style: onPhoto ? 'highlight' : 'color' }] : [],
  accent,
  accentColor: 'accent',
  loop: 'none',
});

export function facelessTimeline(doc: ReelDoc, sentences: ScriptSentence[], opts: { totalSeconds: number; timing?: Array<{ start: number; duration: number }>; gapFrames?: number; shots: FacelessShot[] }): TimelineResult {
  // 장면 지시가 없는 대본(v1)이어도 문장마다 장면을 깔게 — 지시 칸이 비면 말의 앞부분이 장면 이름이 된다
  const withShot = sentences.map((x) => ({ ...x, shot: x.shot?.trim() || x.say.slice(0, 24) }));
  // 사용자가 넣어 둔 장면 · 글자는 바꾸지 않고 새로 깐다 — 자동 만들기는 새 릴스에서 시작하는 것이 전제(화면이 새 릴스를 만든다)
  const base: ReelDoc = { ...doc, layout: 'full', scenes: [], texts: doc.texts.filter((t) => !t.subtitle && t.style.preset !== 'title') };
  const r = scriptToTimeline(base, withShot, opts);
  const shotAt = new Map(opts.shots.map((s) => [s.sentence, s]));

  const scenes: Scene[] = r.doc.scenes.map((s, i) => {
    const shot = shotAt.get(i);
    const beat = sentences[i]?.beat ?? (i === 0 ? 'hook' : i === sentences.length - 1 ? 'action' : 'point');
    return shot
      ? { ...s, media: { src: shot.src, kind: 'image', trim: 0 }, bg: null, camera: 'zoom-in', transition: 'zoom', transitionFrames: 8 }
      : { ...s, bg: { kind: 'themed', look: LOOK[beat] ?? 'night' }, camera: s.camera ?? 'zoom-in' };
  });
  const sceneOf = (t: TextClip) => r.doc.scenes.findIndex((s) => t.start >= s.start && t.start < s.start + s.duration);

  const extra: TextClip[] = [];
  const texts = r.doc.texts.map((t): TextClip => {
    const i = sceneOf(t);
    const onShot = shotAt.has(i);
    if (t.subtitle) {
      // 자막: 흰 글씨 검정 테두리 · 숫자는 강조색. 출처 화면 위에서는 형광펜(화면 가운데)을 가리지 않게 아래로
      const style = { ...t.style, ...STYLE_PRESETS.stroke.style, size: 64, ...(onShot ? { y: 1460 } : {}) };
      return { ...t, style, motion: fade('fade', 6, 4, emphasisWord(t.text), 'none', onShot) };
    }
    if (t.style.preset === 'title') {
      const hook = t.start === 0;
      const word = emphasisWord(t.text);
      if (onShot) {
        // 출처 화면 위의 제목은 위쪽 검정 박스 — 형광펜 자리를 비운다
        const style = { ...t.style, ...STYLE_PRESETS.blackbox.style, size: 66, y: 420 };
        return { ...t, style, motion: fade('drop', 8, 6, word, 'none', true) };
      }
      // 훅 제목은 첫 프레임부터 다 보이게(인스타 「릴스 헤드라인」 — scriptToTimeline 과 같은 이유), 나머지는 튀어나오며 숫자 강조 + 밑줄 막대
      return { ...t, motion: hook ? fade('none', 0, 6, word) : fade('pop', 12, 6, word, word ? 'bar' : 'none') };
    }
    return t;
  });
  // 출처 화면 장면에는 어디서 온 화면인지 작게 — 남의 페이지를 보이는 만큼 출처를 밝힌다
  for (const [i, shot] of shotAt) {
    const s = scenes[i];
    if (!s) continue;
    extra.push({ id: uid(), start: s.start, duration: s.duration, text: `출처 · ${shot.host}`, subtitle: false, style: { ...defaultTextStyle(), preset: 'blackbox', size: 34, bold: false, x: W / 2, y: 1640, width: 840 } });
  }
  return { ...r, doc: { ...r.doc, scenes, texts: [...texts, ...extra], bg: { kind: 'themed', look: 'night' }, progress: 'accent' } };
}
