// 시안 N · 줄노트 + 형광펜 — 바탕색 종이에 왼쪽 여백 선, 본문 글은 줄 위에 앉고, 강조(**…**)는 형광펜.
// 손글씨는 짧은 장식에만(배지 · 아이디) — 긴 글을 손글씨로 쓰면 읽기 어렵다(리서치 2026-12-09). 손글씨 글꼴은 브랜드의 포인트 칸(없으면 기본값)
import { accentFontOf, actionRow, baseCss, esc, family, mix, scriptFontOf, tintFor, weight } from './base.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent } from './types.ts';

function css(look: BrandLook, s: number, w: number, h: number): string {
  const p = look.palette;
  const hand = accentFontOf(look);
  const script = scriptFontOf(look);
  // 형광펜: 강조색을 바탕 쪽으로 옅게 — 글자와 4.5:1 이 남는 데까지만(tintFor)
  const pen = tintFor(p.background, p.accent, p.text, 0.7);
  const rule = mix(p.background, p.text, 0.14);
  const margin = mix(p.background, p.accent, 0.75);
  return `${baseCss(look, w, h, [hand, script])}
[data-card]{background:${p.background};color:${p.text}}
/* 왼쪽 여백 선 — 장식(글 칸과 겹치지 않는 자리) */
[data-card]::before{content:'';position:absolute;left:112px;top:0;bottom:0;width:4px;background:${margin}}
.mk{background:linear-gradient(transparent 52%, ${pen} 52%, ${pen} 94%, transparent 94%);padding:0 .08em}
.inner{flex:1;display:flex;flex-direction:column;padding:84px 80px 96px 156px}
.mid{flex:1;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;flex:none}
.chip{display:inline-block;white-space:nowrap;font-family:${family(hand)};font-size:${Math.round(70 * s)}px;line-height:1.4;padding:0 .08em}
.pg{font-family:${family(script)};font-size:52px;opacity:.6;white-space:nowrap}
.hd{font-family:${family(script)};font-size:54px;white-space:nowrap}
/* 표지 */
.cover .mid{justify-content:center}
.cover h1{font-size:${Math.round(92 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.16;letter-spacing:-.035em;margin-top:44px}
.cover .sub{margin-top:36px;font-size:${Math.round(34 * s)}px;line-height:1.5;opacity:.8}
.cover .foot{flex:none;display:flex;justify-content:flex-end}
/* 본문 — 글이 줄 위에 앉게: 줄 간격 = 글 줄 높이(1lh), 단락 사이 = 빈 줄 하나 */
.body h2{margin-top:48px;font-size:${Math.round(56 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.24;letter-spacing:-.02em}
.body .txt{margin-top:40px;font-size:${Math.round(35 * s)}px;line-height:1.75;background-image:repeating-linear-gradient(to bottom, transparent 0, transparent calc(1lh - 3px), ${rule} calc(1lh - 3px), ${rule} 1lh)}
.body .txt .br{height:1lh}
/* 마무리 */
.closing .mid{justify-content:center}
.closing h2{font-size:${Math.round(76 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.2;margin-bottom:28px}
.closing .sub{font-size:${Math.round(36 * s)}px;opacity:.78}
.closing .hd{margin-top:48px}
/* 릴스 표지 */
.reel .inner{justify-content:center;padding:0 72px 0 156px}
.reel .mid{flex:none}
.reel h1{font-size:${Math.round(118 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.1;letter-spacing:-.045em;margin-top:44px}
.reel .chip{font-size:${Math.round(84 * s)}px}
`;
}

export const draftN: Draft = {
  id: 'N',
  name: '줄노트 + 형광펜',
  description: '줄 쳐진 노트 종이에 여백 선. 강조는 형광펜, 배지와 아이디는 손글씨 · 필기체',
  html(look: BrandLook, c: FrameContent, s: number): string {
    const { width, height } = FRAME_SIZE[c.kind];
    const chip = (t: string | null | undefined) => (t ? `<span class="chip" data-slot="chip" data-max-lines="1">${esc(t)}</span>` : '<span></span>');
    const hd = look.handle ? `<span class="hd" data-box="handle">@${esc(look.handle)}</span>` : '';
    let card: string;
    if (c.kind === 'cover')
      card = `<div data-card class="cover"><div class="inner">
        <div class="mid" data-region>
          <div>${chip(c.chip)}</div>
          <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
          ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div>
        <div class="foot">${hd}</div></div></div>`;
    else if (c.kind === 'body')
      card = `<div data-card class="body"><div class="inner">
        <div class="top">${chip(c.chip)}<span class="pg" data-box="page">${c.page} / ${c.total}</span></div>
        <div class="mid" data-region>
          <h2 class="title" data-slot="title" data-max-lines="2">${textToHtml(c.title)}</h2>
          <div class="txt" data-slot="text">${textToHtml(c.text)}</div>
        </div></div></div>`;
    else if (c.kind === 'closing')
      card = `<div data-card class="closing"><div class="inner"><div class="mid" data-region>
        ${actionRow(`${c.headline}\n${c.sub ?? ''}`)}
        <h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        ${hd}
      </div></div></div>`;
    else
      card = `<div data-card class="reel"><div class="inner"><div class="mid" data-region>
        <div>${chip(c.chip)}</div>
        <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
      </div></div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height)}</style></head><body>${card}</body></html>`;
  },
};
