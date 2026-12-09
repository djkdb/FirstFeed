// 세 시안이 같이 쓰는 바탕 CSS. 레퍼런스(references/card.html.j2)에 적힌 함정에서 가져온 규칙은 여기 한 곳에 둔다
import { contrastRatio } from '../brand/limits.ts';
import { fontById } from '../brand/fonts.ts';
import { fontFaceCss } from '../render/fonts-css.ts';
import type { BrandLook } from './types.ts';

export const family = (id: string) => `'${fontById(id)?.family ?? id}'`;
/** 그 폰트가 가진 굵기 중 원하는 것에 가장 가까운 값 — 없는 굵기를 쓰면 브라우저가 가짜 굵게를 만든다 */
export function weight(id: string, want: number): number {
  const ws = fontById(id)?.weights ?? [400];
  return ws.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
}

/**
 * 바탕 위에 글자로 쓸 강조색: 바탕과 큰 글자 기준(3:1) 이상이면서 글자색과 구별되는 색(둘 사이 1.4:1 이상).
 * 글자색과의 조건이 없으면 주색이 글자색과 거의 같은 팔레트(doyun 「퇴근 후 남색」 #1F2A44 vs #1F2433)에서 강조가 안 보인다 — 실제로 PNG 를 열어 보고 발견
 */
export function accentOn(bg: string, look: BrandLook, fg: string = look.palette.text): string | null {
  const p = look.palette;
  for (const c of [p.primary, p.accent, p.secondary]) if (contrastRatio(c, bg) >= 3 && contrastRatio(c, fg) >= 1.4) return c;
  return null;
}

/**
 * 강조(**…**) 모양: 쓸 강조색이 있으면 글자색, 없으면 글자는 그대로 두고 아래쪽에 형광펜 띠(보조색 또는 강조색).
 * 팔레트 밖의 색을 지어내지 않는다
 */
export function markCss(bg: string, look: BrandLook, fg: string = look.palette.text): string {
  const acc = accentOn(bg, look, fg);
  if (acc) return `.mk{color:${acc}}`;
  const p = look.palette;
  const band = [p.secondary, p.accent].find((c) => contrastRatio(fg, c) >= 4.5) ?? p.secondary;
  return `.mk{background:linear-gradient(transparent 58%, ${band} 58%, ${band} 92%, transparent 92%)}`;
}

/** 주색 바탕 위 글자색: 글자색·배경색 중 더 잘 읽히는 쪽 (팔레트 규칙이 4.5:1 을 보장) */
export function inkOn(bg: string, look: BrandLook): string {
  const p = look.palette;
  return contrastRatio(p.text, bg) >= contrastRatio(p.background, bg) ? p.text : p.background;
}

/** 워드마크: 아이디의 첫 마디(점·밑줄 앞) 대문자, 최대 8자. 아이디가 없으면 null */
export function wordmark(look: BrandLook): string | null {
  const h = look.handle?.split(/[._]/)[0]?.toUpperCase();
  return h ? h.slice(0, 8) : null;
}

/** 포인트 글꼴 — 안 골랐으면 손글씨 시안의 기본값(앱에 있는 한글 손글씨 · 영문 필기체 하나씩) */
export const accentFontOf = (look: BrandLook) => look.accentFont ?? 'nanum-pen-script';
export const scriptFontOf = (look: BrandLook) => look.scriptFont ?? 'caveat';

/** extraFonts: 제목 · 본문 말고 그 시안이 쓰는 글꼴(포인트 손글씨 등) — 불러오지 않은 글꼴로 그리면 대체 글꼴이 찍힌다 */
export function baseCss(look: BrandLook, w: number, h: number, extraFonts: string[] = []): string {
  return `
${fontFaceCss([look.titleFont, look.bodyFont, ...extraFonts])}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${w}px;height:${h}px}
body{
  font-family:${family(look.bodyFont)};
  /* 한글이 낱말 중간에서 쪼개지지 않게 (레퍼런스: 지우면 "다시" 가 "다 / 시") */
  word-break:keep-all;
  -webkit-font-smoothing:antialiased;
}
[data-card]{position:relative;width:${w}px;height:${h}px;overflow:hidden;display:flex;flex-direction:column}
/* flex 칸의 min-height:auto 는 "내용보다 작아지지 마라" — 글이 길면 칸이 카드 밖으로 자란다(레퍼런스 함정). 두 겹 다 눌러 준다 */
.inner,.mid{min-height:0}
.title{font-family:${family(look.titleFont)}}
.br{display:block;height:.62em}
`;
}

export const esc = (s: string | null | undefined) => (s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const hex = (c: string) => {
  const h = c.replace('#', '');
  const f = h.length === 3 ? [...h].map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
};
/** 두 팔레트 색 사이의 색(t = b 쪽 비율). 무늬 · 그라데이션의 옅은 쪽에만 쓴다 — 새 색을 지어내지 않고 팔레트 두 색을 섞는다 */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * 글자 뒤에 깔 섞은 색: a 에서 b 쪽으로 최대 maxT 만큼 섞되, 글자색(fg)과 4.5:1 이 남는 데까지만.
 * 팔레트 규칙은 글자 · 바탕 짝만 4.5:1 을 보장하므로, 그라데이션 끝색은 그 짝에서 멀어지지 않게 코드가 잰다
 */
export function tintFor(a: string, b: string, fg: string, maxT: number): string {
  for (let t = maxT; t > 0; t -= 0.05) {
    const c = mix(a, b, t);
    if (contrastRatio(fg, c) >= 4.5) return c;
  }
  return a;
}

/** 본문 사진 칸 (bodyPhoto 시안): 사진이 있을 때만. 사람이 올린 그림이라 규칙을 걸지 않고 그대로 채운다(결정 2026-10-18 · 사용자 그림) */
export const photoBox = (url: string | null | undefined, cls = 'photo') => (url ? `<div class="${cls}" data-box="photo" style="background-image:url('${url.replace(/['"\\)]/g, '')}')"></div>` : '');

/**
 * 마무리(CTA) 카드의 행동 아이콘 줄 — 좋아요 · 댓글 · 공유 · 저장(사용자 요청 2026-12-09 「댓글, 좋아요, 책갈피 이모티콘 등 사용」).
 * 마무리 글이 권하는 행동(저장 · 댓글 · 좋아요 · 공유)은 채운 모양, 나머지는 옅은 선 — 글이 아무것도 말하지 않으면 저장을 채운다(카드뉴스의 기본 행동).
 * 색은 글자색(currentColor)이라 어느 시안 · 그림 바탕에서도 글과 같은 명암비. 그림은 직접 그린 단순한 선(앱 로고 · 실제 UI 를 따라 그리지 않음).
 * data-box 라 글 칸과 겹치면 렌더링 검사가 잡는다. inline-flex 라 부모의 가운데 · 왼쪽 맞춤을 따른다
 */
export const ACTIONS = ['like', 'comment', 'share', 'save'] as const;
export type Action = (typeof ACTIONS)[number];
const ACTION_WORDS: Record<Action, RegExp> = {
  like: /좋아요|공감|하트/,
  comment: /댓글|물어|질문|남겨|알려 ?주/,
  share: /공유|보내|친구|태그해/,
  save: /저장|책갈피|북마크|꺼내 ?보/,
};
export function actionsIn(text: string): Action[] {
  const hit = ACTIONS.filter((a) => ACTION_WORDS[a].test(text));
  return hit.length ? hit : ['save'];
}
const ICON: Record<Action, string> = {
  like: 'M32 54 C10 39 4 28 4 19 C4 10 11 4 19 4 C25 4 29 7 32 12 C35 7 39 4 45 4 C53 4 60 10 60 19 C60 28 54 39 32 54 Z',
  comment: 'M32 6 C47 6 58 16 58 29 C58 42 47 52 32 52 C28 52 24 51 21 50 L8 56 L12 44 C8 40 6 35 6 29 C6 16 17 6 32 6 Z',
  share: 'M58 6 L6 26 L26 34 L34 56 Z M26 34 L58 6',
  save: 'M14 4 H50 V58 L32 44 L14 58 Z',
};
export function actionRow(text: string, size = 64): string {
  const on = new Set(actionsIn(text));
  const icons = ACTIONS.map((a) => {
    const fill = on.has(a) && a !== 'share' ? 'currentColor' : 'none';
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="opacity:${on.has(a) ? 1 : 0.38}" aria-label="${a}"><path d="${ICON[a]}" fill="${fill}" stroke="currentColor" stroke-width="${on.has(a) ? 4.5 : 3.5}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }).join('');
  return `<div class="acts" data-box="actions" style="display:inline-flex;gap:${Math.round(size * 0.55)}px;margin-bottom:${Math.round(size * 0.6)}px;align-self:auto">${icons}</div>`;
}
