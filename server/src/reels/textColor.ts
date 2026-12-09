// 글자 「자동」 색 — 화면 · 영상 · 테스트가 같이 쓴다(영상 컴포지션은 글꼴 CSS 를 불러와 테스트에서 못 읽어서 따로)
import { contrast, readableOn, shade, themeColors } from './color.ts';
import type { Palette, ReelDoc, TextClip } from './model.ts';
import { layoutOf } from './layouts.ts';
import { bgTone } from './themed.ts';

/** 글자가 나올 때 그 뒤 배경의 대표 색 — 틀의 제목 띠 위면 띠 색, 아니면 그 시각의 장면(영상 · 사진이 있으면 모름) */
export function toneBehind(r: Pick<ReelDoc, 'scenes' | 'bg' | 'layout'>, t: TextClip, palette: Palette): string | null {
  const band = layoutOf(r).band;
  if (band && t.style.y >= band.y && t.style.y <= band.y + band.h) return titlePanel(palette);
  const s = r.scenes.find((x) => t.start >= x.start && t.start < x.start + x.duration);
  if (s?.media) return null;
  return bgTone(s?.bg ?? r.bg, palette);
}

/**
 * 'auto' 글자색: 박스가 있는 스타일은 박스에 맞추고(연한 박스 → 주색을 어둡게, 검정 박스 → 흰색),
 * 나머지는 뒤 배경이 밝으면 주색을 진하게, 어둡거나 모르면(사진 · 영상) 흰색. 어느 쪽이든 4.5:1 을 넘게 고른다
 */
export function textColor(t: TextClip, palette: Palette, behind: string | null = null): string {
  if (t.style.color !== 'auto') return t.style.color;
  const theme = palette.primary;
  if (t.style.preset === 'softbox') return themeColors(theme).softInk;
  if (t.style.preset === 'blackbox' || !behind || contrast('#ffffff', behind) >= 3) return '#ffffff';
  return [0.55, 0.7, 0.82].map((x) => shade(theme, x)).find((c) => contrast(c, behind) >= 4.5) ?? '#141418';
}

/** 강조 칠(highlight) · 띠(sweep) 위의 글자색 — 「자동」이면 그 칠 색 위에서 읽히는 색, 사람이 고른 색이면 그대로(규칙이 명암비를 잰다) */
export const inkOnAccent = (t: TextClip, accent: string) => (t.style.color === 'auto' ? readableOn(accent) : t.style.color);

/**
 * 사진 · 영상 위 큰 제목의 판 색 — 뒤 색을 모르니 개성색(주색)을 어둡게 한 판을 깔아 흰 글자가 늘 4.5:1.
 * 판이 없을 때 밝은 캐릭터 그림 위 흰 제목이 그림자만으로는 안 읽혔다(2026-12-09 전체 평가 · Claude · GPT 둘 다 지적)
 */
export function titlePanel(palette: Palette): string {
  return [0, 0.2, 0.4, 0.6, 0.8].map((x) => shade(palette.primary, x)).find((c) => contrast('#ffffff', c) >= 4.5) ?? '#141418';
}
/** 판을 까는 글자인가 — 큰 제목이 영상 · 사진 위에 놓일 때(뒤 색을 모를 때)만. 색 바탕 위에서는 지금처럼 글자만 */
export const onPanel = (t: TextClip, behind: string | null) => t.style.preset === 'title' && behind === null;

/** 글자 바로 뒤의 색 — 박스가 있는 스타일은 박스 색, 판을 깐 큰 제목은 판 색, 아니면 장면 배경(영상 · 사진이면 모름) */
export function glyphBehind(r: Pick<ReelDoc, 'scenes' | 'bg' | 'layout'>, t: TextClip, palette: Palette): string | null {
  if (t.style.preset === 'softbox') return themeColors(palette.primary).soft;
  if (t.style.preset === 'blackbox') return '#000000';
  const scene = toneBehind(r, t, palette);
  return onPanel(t, scene) ? titlePanel(palette) : scene;
}
