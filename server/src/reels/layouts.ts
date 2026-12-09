// 릴스 틀(레이아웃) — 화면 · 영상 · 「편집 화면에 넣기」 · 테스트가 같이 쓰는 표 하나(결정 2026-12-09 릴스 틀).
// 틀은 「장면을 어디에 그리고 · 제목 · 자막을 어디에 두고 · 어떤 표시(번호 · ✕/✓ · 전/후)를 얹는가」만 정한다.
// 색은 팔레트, 글꼴은 브랜딩 키트 그대로 — 틀이 새 색 · 글꼴을 들이지 않는다.
// 레퍼런스(릴스-계획.md 15장): 기본형 · 화면 녹화 + 얼굴 버블 · 번호 리스트 · 실수 → 정답 · 비포 → 애프터 · 제목 띠(레터박스)
import { H, W, type Box, type ReelDoc, type Scene, type TextClip } from './model.ts';
import { splitSceneName, type ScriptBeat } from './scriptTimeline.ts';

export type LayoutId = 'full' | 'titlebar' | 'bubble' | 'list' | 'fix' | 'split';
export const LAYOUT_IDS: LayoutId[] = ['full', 'titlebar', 'bubble', 'list', 'fix', 'split'];

/**
 * 인스타 UI 가림 — **외부 참고값 · 미확인**(Hopper HQ 2026-09-18 · Socialync 2026-10-11 중 가장 보수적인 값).
 * 결정 0-9(실제 화면으로 재기 전엔 선을 긋지 않음)는 그대로 — 가이드 선으로 쓰지 않고, 틀이 글자를 놓는 자리만 이 안쪽에 둔다
 */
export const REF_SAFE = { top: 270, bottom: H - 670, side: 65, rightCorner: { x: W - 230, y: H - 770 } } as const;

export interface Anchor {
  x: number;
  y: number;
  width: number;
  /** 없으면 큰 제목 프리셋 크기 그대로 */
  size?: number;
}

export interface Layout {
  id: LayoutId;
  label: string;
  emoji: string;
  /** 한 줄 설명 — 어떤 릴스에 맞는지 */
  fits: string;
  /** 장면(영상 · 사진 · 배경)을 그리는 칸 — null 이면 화면 전체 */
  media: Box | null;
  /** 훅(첫 문장) 큰 제목 · 나머지 큰 제목 · 자막 자리 */
  hook: Anchor;
  title: Anchor;
  subtitle: Anchor;
  /** 위 제목 띠(titlebar) — 띠 위 글자는 띠 색 기준으로 읽힌다 */
  band?: Box;
  /** 얼굴 · 캐릭터 동그라미 칸(bubble) — 가운데 · 반지름 */
  bubble?: { cx: number; cy: number; r: number };
  /** 장면 표시(번호 · ✕/✓ · 전/후)를 다는 곳 */
  mark?: { x: number; y: number };
}

const TITLE_SIZE = 120;
/**
 * 기본 자리 — 큰 제목은 위, 훅 제목과 자막은 아래 가운데(얼굴 · 캐릭터 머리를 피함). 자막 · 훅은 지금 기본 자막 자리(SUBTITLE_Y)보다
 * 조금 위 — 세 줄 자막 · 두 줄 훅이 오른쪽 아래 버튼 칸(REF_SAFE.rightCorner) 위에서 끝나게(layouts.test.ts 가 잰다)
 */
const LOW = 970;
const BASE = { hook: { x: W / 2, y: LOW, width: 840, size: 104 }, title: { x: W / 2, y: 520, width: 840 }, subtitle: { x: W / 2, y: LOW, width: 840 } };

export const LAYOUTS: Record<LayoutId, Layout> = {
  full: { id: 'full', label: '기본', emoji: '🎬', fits: '장면을 꽉 채우고 제목 · 자막만 — 캐릭터 · 얼굴 영상', media: null, ...BASE },
  titlebar: {
    id: 'titlebar',
    label: '제목 띠',
    emoji: '🪧',
    fits: '위 제목 띠 + 가운데 화면 — 스크린샷 · 화면 녹화',
    // 띠는 위 가림(270) 바로 아래부터, 화면 칸은 띠 아래에서 격자(3:4) 아래 끝까지
    band: { x: 0, y: 240, w: W, h: 300 },
    media: { x: 90, y: 560, w: 900, h: 1100 },
    hook: { x: W / 2, y: 405, width: 940, size: 96 },
    title: { x: W / 2, y: 405, width: 940, size: 96 },
    subtitle: BASE.subtitle,
  },
  bubble: {
    id: 'bubble',
    label: '얼굴 버블',
    emoji: '🫧',
    fits: '화면을 크게, 얼굴 · 캐릭터는 오른쪽 위 동그라미 — 앱 사용법',
    media: null,
    bubble: { cx: 870, cy: 425, r: 140 },
    hook: { x: 390, y: 425, width: 620, size: 96 },
    title: { x: 390, y: 425, width: 620, size: 96 },
    subtitle: BASE.subtitle,
  },
  list: { id: 'list', label: '번호 리스트', emoji: '🔢', fits: '「핵심」 문장마다 1/3 · 2/3 번호 — 팁 N가지', media: null, ...BASE, title: { ...BASE.title, y: 610 }, mark: { x: W / 2, y: 350 } },
  fix: { id: 'fix', label: '실수 → 정답', emoji: '⭕', fits: '「문제」는 ✕ 흔한 실수, 「핵심 · 결과」는 ✓ 이렇게 — 흔한 실수', media: null, ...BASE, title: { ...BASE.title, y: 610 }, mark: { x: W / 2, y: 340 } },
  split: {
    id: 'split',
    label: '전 → 후',
    emoji: '🪞',
    fits: '「결과」 장면에서 앞 장면과 위아래로 — 개선 결과',
    media: null,
    ...BASE,
    // 「결과」 장면에서는 위 칸(전) 가운데 — 아래 칸(후)에는 자막이 온다
    title: { ...BASE.title, y: 600 },
    mark: { x: 150, y: 330 },
  },
};

export const layoutOf = (doc: Pick<ReelDoc, 'layout'>): Layout => LAYOUTS[doc.layout ?? 'full'] ?? LAYOUTS.full;

/** 비포 → 애프터의 위 · 아래 칸 — 격자(3:4) 안을 반씩 */
export const SPLIT_TOP: Box = { x: 0, y: 240, w: W, h: 720 };
export const SPLIT_BOTTOM: Box = { x: 0, y: 960, w: W, h: 720 };

export type SceneMark = { kind: 'number'; text: string } | { kind: 'wrong'; text: string } | { kind: 'right'; text: string } | { kind: 'split'; before: string };

/**
 * 장면마다 얹을 표시 — 장면 이름의 비트(「2. 핵심 · …」, 「편집 화면에 넣기」가 붙인다)로 정한다.
 * 사용자가 장면 이름을 바꿔 비트가 없어지면 표시도 없다(틀이 내용을 짐작하지 않는다)
 */
export function sceneMarks(doc: Pick<ReelDoc, 'layout' | 'scenes'>): Map<string, SceneMark> {
  const out = new Map<string, SceneMark>();
  const id = doc.layout ?? 'full';
  const sorted = [...doc.scenes].sort((a, b) => a.start - b.start);
  const beatOf = (s: Scene): ScriptBeat | null => splitSceneName(s.name).beat;
  if (id === 'list') {
    const points = sorted.filter((s) => beatOf(s) === 'point');
    points.forEach((s, i) => out.set(s.id, { kind: 'number', text: `${i + 1}/${points.length}` }));
  } else if (id === 'fix') {
    for (const s of sorted) {
      const b = beatOf(s);
      if (b === 'tension') out.set(s.id, { kind: 'wrong', text: '✕ 흔한 실수' });
      else if (b === 'point' || b === 'payoff') out.set(s.id, { kind: 'right', text: '✓ 이렇게' });
    }
  } else if (id === 'split') {
    // 「결과」 장면마다 바로 앞의 결과가 아닌 장면을 위(전)에 — 앞 장면이 없으면 나누지 않는다
    sorted.forEach((s, i) => {
      if (beatOf(s) !== 'payoff') return;
      const before = sorted
        .slice(0, i)
        .reverse()
        .find((x) => beatOf(x) !== 'payoff');
      if (before) out.set(s.id, { kind: 'split', before: before.id });
    });
  }
  return out;
}

/** 큰 제목인가(자막이 아닌 「큰 제목」 프리셋) */
const isTitle = (t: TextClip) => !t.subtitle && t.style.preset === 'title';
const place = (t: TextClip, a: Anchor): TextClip => ({ ...t, style: { ...t.style, x: a.x, y: a.y, width: a.width, ...(a.size ? { size: a.size } : t.style.preset === 'title' ? { size: TITLE_SIZE } : {}) } });

/** 큰 제목만 틀 자리로 — 훅 = 0프레임에 시작하는 큰 제목(「편집 화면에 넣기」 · 처음 릴스 둘 다 0에서 시작) */
export function placeTitles(texts: TextClip[], layout: Layout): TextClip[] {
  return texts.map((t) => (isTitle(t) ? place(t, t.start === 0 ? layout.hook : layout.title) : t));
}

/**
 * 틀 바꾸기 — 큰 제목 · 자막을 그 틀 자리로 옮긴다(옮긴 글자는 다시 끌어 옮길 수 있고, 편집 되돌리기 한 번으로 취소).
 * 그 밖의 글자 · 장면 · 배경은 건드리지 않는다
 */
export function applyLayout(doc: ReelDoc, id: LayoutId): ReelDoc {
  const l = LAYOUTS[id];
  const texts = placeTitles(doc.texts, l).map((t) => (t.subtitle ? place(t, l.subtitle) : t));
  return { ...doc, layout: id, texts };
}
