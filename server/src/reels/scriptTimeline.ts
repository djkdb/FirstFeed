// 대본 → 편집 화면(2026-12-09 고도화). 화면(ScriptPanel)에 있던 「넣기」를 순수 함수로 옮겨 테스트한다.
// 문장 하나 = 자막 하나 · 화면 글자 = 같은 시간의 큰 제목. 대본 v2 가 장면 지시(shot)를 내면 문장마다 장면을 하나씩 깐다 —
// 장면 이름이 「무엇을 보여 줄지」라 사용자는 그 자리에 찍은 영상 · 사진만 끌어 넣으면 된다. 문장마다 카메라 움직임이 바뀌어
// 몇 초마다 화면이 달라진다(릴스-계획.md 14장). 이미 영상 · 사진을 넣은 장면이 있으면 장면은 건드리지 않고 지시를 메모로 남긴다.
import { layoutOf, placeTitles } from './layouts.ts';
import { defaultTextStyle, FPS, scriptToSubtitles, STYLE_PRESETS, uid, type Camera, type ReelDoc, type Scene, type TextClip, type TextMotion, type Transition } from './model.ts';

export type ScriptBeat = 'hook' | 'tension' | 'point' | 'payoff' | 'action';
export interface ScriptSentence {
  say: string;
  on_screen: string | null;
  beat?: ScriptBeat;
  shot?: string | null;
}
export const BEAT_LABEL: Record<ScriptBeat, string> = { hook: '훅', tension: '문제', point: '핵심', payoff: '결과', action: '할 일' };
/** 비트 이모지 — 편집 화면이 글 대신 뱃지로 보인다(사용자 「글들이 너무 많아, 뱃지나 이모티콘으로」 2026-12-09) */
export const BEAT_EMOJI: Record<ScriptBeat, string> = { hook: '🎣', tension: '❓', point: '💡', payoff: '✅', action: '👉' };
/** 장면 이름(「3. 핵심 · 장면 지시」)을 화면용으로 나눈다 — 이름은 그대로 저장하고 보일 때만 이모지 + 지시 */
export function splitSceneName(name: string): { beat: ScriptBeat | null; text: string } {
  const m = /^\d+\.\s*(훅|문제|핵심|결과|할 일)\s*·\s*(.*)$/.exec(name);
  if (!m) return { beat: null, text: name };
  const beat = (Object.keys(BEAT_LABEL) as ScriptBeat[]).find((k) => BEAT_LABEL[k] === m[1]) ?? null;
  return { beat, text: m[2]! };
}

/** 문장마다 바뀌는 카메라 — 같은 움직임이 연달아 오지 않게 돈다. 훅은 확대로 시작 */
const CAMERAS: Camera[] = ['zoom-in', 'pan-up', 'zoom-out', 'pan-down'];
/** 비트가 바뀌는 곳만 부드럽게 넘기고, 같은 비트 안에서는 컷(빠르게) */
const beatTransition = (prev: ScriptBeat | undefined, cur: ScriptBeat | undefined): Transition => (prev && cur && prev !== cur ? (cur === 'payoff' ? 'zoom' : 'slide-up') : 'cut');

/**
 * 제목 글자 움직임 — 훅 제목은 **첫 프레임부터 다 보이게**(등장 없음): 인스타는 첫 프레임 문구를 「릴스의 헤드라인」이라 하고
 * 3초 안에 넘긴 비율을 따로 잰다(릴스-계획.md 14장). 나머지 제목은 아래에서 솟음. 짧으면 움직임 없이
 */
function titleMotion(duration: number, hook: boolean): TextMotion | undefined {
  const enter = hook ? 0 : 8;
  const exit = 6;
  if (duration < enter + exit + 12) return undefined;
  return { enter: hook ? 'none' : 'rise', enterFrames: enter, exit: 'fade', exitFrames: exit, emphasis: [], accent: 'none', accentColor: 'accent', loop: 'none' };
}

export interface TimelineResult {
  doc: ReelDoc;
  /** 바꾼 큰 제목 수(있던 것) */
  replacedTitles: number;
  /** 장면을 새로 깔았나(false 면 영상이 든 장면이 있어 메모로 남김) */
  scenesLaid: boolean;
  frames: number;
}

/**
 * timing 이 있으면(목소리로 읽음) 문장마다 그 시간, 없으면 글자 수로 나눈 추정(totalSeconds).
 * gapFrames 는 목소리 문장 사이 쉼 — 자막 · 장면은 다음 문장 전까지 이어진다
 */
export function scriptToTimeline(doc: ReelDoc, sentences: ScriptSentence[], opts: { totalSeconds: number; timing?: Array<{ start: number; duration: number }>; gapFrames?: number }): TimelineResult {
  const gap = opts.gapFrames ?? 0;
  const timing = opts.timing;
  const frames = timing ? Math.max(FPS, ...timing.map((t) => t.start + t.duration)) : Math.max(FPS, Math.round(opts.totalSeconds * FPS));
  const sub = doc.texts.find((t) => t.subtitle)?.style ?? defaultTextStyle();
  const est = scriptToSubtitles(sentences.map((x) => x.say).join('\n'), 0, frames, sub);
  const subs = timing ? est.map((s, i) => ({ ...s, start: timing[i]!.start, duration: timing[i]!.duration + (i < timing.length - 1 ? gap : 0) })) : est;
  // 있던 「큰 제목」은 대본의 화면 글자와 같은 자리에 겹쳐 글자가 엉킨다(시뮬레이션 2026-11-30) — 대본에 화면 글자가 있으면 같이 바꾼다
  const isBigTitle = (t: TextClip) => !t.subtitle && t.style.preset === 'title';
  const hasScreen = sentences.some((x) => x.on_screen);
  const replacedTitles = hasScreen ? doc.texts.filter(isBigTitle).length : 0;
  // 훅(첫 문장)에 화면 글자가 있으면 첫 화면에는 그 큰 제목 하나만 — 같은 뜻의 자막을 같이 두면 첫 1초에 같은 말이 두 번 보이고
  // 제목은 위 · 자막은 아래로 시선이 갈린다(2026-12-09 전체 평가 · Claude · GPT 둘 다 지적). 목소리는 문장 전체를 그대로 읽는다.
  // 제목 자리는 릴스 틀(layouts.ts)이 정한다 — 기본 틀은 훅 제목을 비운 자막 자리(아래쪽 가운데)로: 위쪽 가운데는 캐릭터 · 인물 얼굴이
  // 오기 쉬운 자리라 그림과 겹쳤다(릴스 3 첫 프레임). 훅 = 0프레임에 시작하는 큰 제목
  const hookOnly = !!sentences[0]?.on_screen;
  const titles: TextClip[] = placeTitles(
    sentences.flatMap((x, i) => {
      if (!x.on_screen) return [];
      const motion = titleMotion(subs[i]!.duration, i === 0);
      const style = { ...defaultTextStyle(), ...STYLE_PRESETS.title.style };
      return [{ id: uid(), start: subs[i]!.start, duration: subs[i]!.duration, text: x.on_screen, subtitle: false, style, ...(motion ? { motion } : {}) }];
    }),
    layoutOf(doc),
  );
  const texts = [...doc.texts.filter((t) => !t.subtitle && !(hasScreen && isBigTitle(t))), ...(hookOnly ? subs.slice(1) : subs), ...titles];

  // 장면 — 대본에 장면 지시가 있을 때만. 영상 · 사진이 든 장면이 하나라도 있으면 사용자가 만든 것이라 건드리지 않는다
  const shots = sentences.map((x) => x.shot?.trim() ?? '');
  const hasShots = shots.some(Boolean);
  const userMedia = doc.scenes.some((s) => s.media !== null);
  let scenes = doc.scenes;
  let memo = doc.memo;
  let scenesLaid = false;
  if (hasShots && !userMedia) {
    scenes = sentences.map((x, i): Scene => {
      const beat = x.beat ? `${BEAT_LABEL[x.beat]} · ` : '';
      const t = subs[i]!;
      const transition = i === 0 ? undefined : beatTransition(sentences[i - 1]!.beat, x.beat);
      return {
        id: uid(),
        name: `${i + 1}. ${beat}${shots[i] || x.say.slice(0, 20)}`,
        start: t.start,
        duration: t.duration,
        media: null,
        bg: null,
        camera: CAMERAS[i % CAMERAS.length],
        ...(transition && transition !== 'cut' ? { transition, transitionFrames: 8 } : {}),
      };
    });
    scenesLaid = true;
  } else if (hasShots) {
    const note = ['[대본 장면 지시]', ...sentences.map((x, i) => `${i + 1}. ${x.beat ? `${BEAT_LABEL[x.beat]} · ` : ''}${shots[i] || '—'} — ${x.say}`)].join('\n');
    memo = memo ? `${memo}\n\n${note}` : note;
  }
  return { doc: { ...doc, texts, scenes, memo }, replacedTitles, scenesLaid, frames };
}
