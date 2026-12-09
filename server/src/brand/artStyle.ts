// 그림 스타일(2026-12-09 사용자 지시 「이미지들이 너무 짜쳐 · 스타일 여러 개 선택 · 개인화 · 개성 고도화」).
// 예전 그림체는 「flat vector illustration」 한 줄이라 재질 · 빛 · 바탕 · 분위기가 비어 있었고, 그림 도구가 그 빈칸을 밋밋한 기본값으로 채웠다.
// 스타일마다 재질 · 빛 · 바탕을 팔레트 색으로 적어 둔 표 하나를 캐릭터 · 프로필 · 하이라이트 프롬프트가 같이 쓴다(순수 함수 — 화면이 그대로 불러 쓴다).
// - 화가 · 작품 이름 · 「in the style of …」는 쓰지 않는다(카드 그림 규칙과 같은 이유). 사진 말(photo · realistic · 3d render · cinematic · lens …)도 쓰지 않는다 —
//   카드 그림 규칙(server/src/brand/visual.ts PHOTO)이 사람과 같이 있으면 막는 말이라, 사람형 캐릭터에 붙어도 규칙을 통과해야 한다(character.test.ts 가 모든 조합을 잰다)
import { luminance } from '../reels/color.ts';
import type { Palette } from '../reels/model.ts';

export type ArtMedium = '2d' | '3d';

export interface ArtStyle {
  id: string;
  ko: string;
  /** 고를 때 보이는 한 줄 설명 */
  desc: string;
  /** 3D 면 캐릭터의 「선 · 채색」 단계를 쓰지 않는다(입체 재질 · 빛이 대신한다) */
  medium: ArtMedium;
  /** 프롬프트에 들어갈 영어 구절(재질 · 빛 · 마감) — 팔레트 색을 넣어 만든다 */
  en: (c: Palette) => string;
  /** 이 스타일에 맞는 바탕 — 캐릭터에서 바탕을 따로 고르면 그것을 쓴다(둘이 같이 있으면 어두운 바탕 · 흰 바탕이 부딪힌다) */
  bg: (c: Palette) => string;
}

/** 팔레트에서 더 어두운 칸(글자색 · 바탕색 중) — 어두운 바탕 스타일에 쓴다. 밝은 글자 팔레트(어두운 바탕)도 그대로 맞는다 */
export const darkOf = (c: Palette) =>
  luminance(c.text) <= luminance(c.background) ? c.text : c.background;
const lightOf = (c: Palette) =>
  luminance(c.text) > luminance(c.background) ? c.text : c.background;

const s = (
  id: string,
  ko: string,
  desc: string,
  medium: ArtMedium,
  en: (c: Palette) => string,
  bg: (c: Palette) => string,
): ArtStyle => ({ id, ko, desc, medium, en, bg });

/**
 * 순서 = 고르는 화면의 순서. id 는 저장된 캐릭터(spec.style)가 쓰므로 바꾸지 않는다 —
 * 예전 id(flat · webtoon · sticker · pixel · lineart · storybook · clay)는 그대로 두고 구절만 풍성하게, 새 스타일은 뒤에 붙인 id 로
 */
export const ART_STYLES: readonly ArtStyle[] = [
  s(
    'neon3d',
    '3D 네온 피규어',
    '어두운 바탕 · 반짝이는 피규어 재질 · 주색 네온 테두리 빛',
    '3d',
    (c) =>
      `premium 3D designer vinyl toy figure, glossy smooth plastic and soft matte fabric materials, soft studio key light with a glowing ${c.primary} neon rim light outlining the silhouette, subtle bloom, crisp clean edges, high detail`,
    (c) => `deep dark ${darkOf(c)} background`,
  ),
  s(
    'clay',
    '말랑 파스텔 3D',
    '말랑한 점토 · 인형 같은 둥근 입체 · 밝고 포근한 빛',
    '3d',
    () =>
      `soft rounded 3D figure like a squishy clay or plush toy, matte pastel materials with gentle subsurface glow, soft diffused lighting and soft contact shadows, cozy and cute mood`,
    (c) => `bright airy ${lightOf(c)} background`,
  ),
  s(
    'glass3d',
    '유리 아이콘 3D',
    '반투명 유리 · 아크릴 재질 · 은은한 그라데이션 빛',
    '3d',
    (c) =>
      `glossy 3D icon style, frosted translucent glass and smooth acrylic materials, soft gradient light from ${c.primary} to ${c.secondary}, gentle reflections and highlights`,
    (c) => `clean minimal ${lightOf(c)} background`,
  ),
  s(
    'iso',
    '아이소메트릭 미니어처',
    '작은 섬 위의 장난감 세계 · 정돈된 구도',
    '3d',
    () =>
      `isometric miniature diorama, a tiny toy world on a small floating platform, soft top lighting with gentle shadows, tidy balanced composition`,
    (c) => `${c.background} background`,
  ),
  s(
    'flat',
    '굵은 플랫 벡터',
    '단단한 도형 · 그라데이션 없음 · 또렷한 실루엣',
    '2d',
    () =>
      `bold flat vector illustration, simple geometric shapes, limited brand palette, crisp edges, no gradients, strong readable silhouette`,
    (c) => `plain ${c.background} background`,
  ),
  s(
    'sticker',
    '스티커',
    '두꺼운 흰 테두리 · 반짝이는 스티커 마감',
    '2d',
    () =>
      `die-cut sticker illustration with a thick white outline and a soft drop shadow, vivid flat colors, glossy sticker finish`,
    (c) => `plain ${c.background} background`,
  ),
  s(
    'riso',
    '리소 인쇄',
    '두 가지 잉크가 겹친 인쇄 · 거친 입자 · 종이 질감',
    '2d',
    (c) =>
      `risograph print illustration, two-ink overprint look in ${c.primary} and ${c.accent}, visible grain texture, slightly offset color layers`,
    (c) => `warm paper-like ${lightOf(c)} background`,
  ),
  s(
    'lineart',
    '미니멀 선화',
    '한 굵기 선 · 강조색 한 점 · 넉넉한 여백',
    '2d',
    (c) =>
      `minimal line art illustration, single-weight ${darkOf(c)} lines, one ${c.accent} spot color, lots of empty space`,
    (c) => `calm ${lightOf(c)} background`,
  ),
  s(
    'webtoon',
    '웹툰',
    '깔끔한 선 · 2단 명암 · 생기 있는 표정',
    '2d',
    () =>
      `Korean webtoon-style illustration, clean confident line work, two-tone cel shading, lively expressive face`,
    (c) => `bright ${c.background} background`,
  ),
  s(
    'pixel',
    '픽셀 아트',
    '또렷한 픽셀 · 적은 색 · 게임 같은 느낌',
    '2d',
    () =>
      `crisp 32-bit pixel art, limited palette, clean pixel clusters, no anti-aliasing`,
    (c) => `plain ${c.background} background`,
  ),
  s(
    'storybook',
    '수채 그림책',
    '번지는 물감 · 종이 결 · 따뜻한 손그림',
    '2d',
    () =>
      `warm watercolor picture-book illustration, soft washes and visible paper texture, gentle hand-drawn edges`,
    (c) => `soft ${lightOf(c)} background`,
  ),
];

/** 예전 그림체 id → 지금 id(2026-12-09 에 합침). 저장한 캐릭터 · 선택을 읽을 때 거친다 */
const LEGACY: Record<string, string> = {
  chibi: 'webtoon',
  crayon: 'lineart',
  watercolor: 'storybook',
};

export const artStyle = (id: string): ArtStyle | undefined =>
  ART_STYLES.find((x) => x.id === (LEGACY[id] ?? id));
export const normalizeStyleId = (id: string): string =>
  artStyle(id) ? (LEGACY[id] ?? id) : 'flat';

/** 브랜드에서 고를 수 있는 스타일 수 — 첫 번째가 기본 */
export const MAX_ART_STYLES = 3;

/**
 * 그림 프롬프트에 스타일을 붙인다 — 앞에 둔다(그림 도구는 앞의 말을 더 무겁게 본다).
 * AI 가 만든 프롬프트에는 「flat illustration」 같은 그림체 말이 이미 있을 수 있어, 이 스타일이 우선이라고 밝힌다
 */
export function withStyle(
  prompt: string,
  styleId: string | null | undefined,
  c: Palette | null,
): string {
  const st = styleId ? artStyle(styleId) : undefined;
  if (!st || !c) return prompt;
  return `Art style (use this over any other style words below): ${st.en(c)}, ${st.bg(c)}. ${prompt.trim()}`;
}
