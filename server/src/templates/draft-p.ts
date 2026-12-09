// 시안 P · 폴더 인덱스 탭 — 바탕색 위에 탭이 달린 폴더. 표지 폴더는 주색, 본문 폴더는 바탕색을 주색 쪽으로 살짝 섞은 색.
// 탭에는 배지(없으면 아이디), 오른쪽 작은 탭에는 쪽수. 뒤에 다른 색 폴더 탭이 비쳐 「모아 둔 자료」 느낌을 준다.
// 리서치(2026-12-09): 정리 · 요약형 정보 계정에서 많이 쓰는 인덱스 탭 카드
import { contrastRatio } from '../brand/limits.ts';
import { accentOn, actionRow, baseCss, esc, inkOn, markCss, tintFor, weight } from './base.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent } from './types.ts';

function css(look: BrandLook, s: number, w: number, h: number): string {
  const p = look.palette;
  // 표지 폴더: 주색 — 그 위 글자가 4.5:1 이 안 되는 변형 팔레트면 글자색 폴더로 뒤집는다
  const face = Math.max(contrastRatio(p.text, p.primary), contrastRatio(p.background, p.primary)) >= 4.5 ? p.primary : p.text;
  const ink = inkOn(face, look);
  // 본문 · 마무리: 폴더는 바탕색, 바깥은 보조색 쪽으로 옅게(주색을 섞으면 탁한 회색이 됐다 — doyun PNG 로 확인)
  const paper = p.background;
  const desk = tintFor(p.background, p.secondary, p.text, 0.45);
  const peek = [p.secondary, p.accent].find((c) => contrastRatio(c, p.background) >= 1.25) ?? p.text;
  const peek2 = [p.accent, p.primary].find((c) => contrastRatio(c, desk) >= 1.25) ?? p.text;
  const acc = accentOn(paper, look) ?? p.text;
  return `${baseCss(look, w, h)}
[data-card]{background:${p.background};color:${p.text};padding:96px 64px 84px}
.folder{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}
/* 뒤에 비치는 폴더 탭 — 장식 */
.folder::before{content:'';position:absolute;right:40px;top:-58px;width:300px;height:90px;background:${peek};border-radius:24px 24px 0 0}
.tabs{flex:none;display:flex;align-items:flex-end;gap:14px;position:relative}
.tab{background:var(--f);color:var(--k);border-radius:24px 24px 0 0;padding:22px 40px 18px;font-size:${Math.round(28 * s)}px;font-weight:${weight(look.bodyFont, 700)};white-space:nowrap;line-height:1.1}
.tab.small{padding:16px 28px 14px;font-size:24px;opacity:.85}
.sheet{flex:1;min-height:0;display:flex;flex-direction:column;background:var(--f);color:var(--k);border-radius:0 28px 28px 28px;padding:64px 64px 72px;position:relative}
.mid{flex:1;display:flex;flex-direction:column}
.cover,.reel{--f:${face};--k:${ink}}
.body,.closing{--f:${paper};--k:${p.text};background:${desk}}
.body .folder::before,.closing .folder::before{background:${peek2}}
.cover .mk,.reel .mk{color:inherit;background:none;text-decoration:underline;text-decoration-thickness:.1em;text-underline-offset:.14em}
.body ${markCss(paper, look)}
.closing ${markCss(paper, look)}
/* 표지 */
.cover .mid{justify-content:flex-end}
.cover h1{font-size:${Math.round(92 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.14;letter-spacing:-.035em}
.cover .sub{margin-top:30px;font-size:${Math.round(34 * s)}px;line-height:1.5;opacity:.85}
.cover .hd{flex:none;margin-top:44px;font-size:28px;font-weight:${weight(look.bodyFont, 700)};opacity:.8;white-space:nowrap}
/* 본문 */
.body h2{font-size:${Math.round(56 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.22;letter-spacing:-.02em;padding-left:28px;border-left:10px solid ${acc}}
.body .txt{margin-top:40px;font-size:${Math.round(35 * s)}px;line-height:1.66;opacity:.9}
/* 마무리 */
.closing .mid{justify-content:center;align-items:center;text-align:center}
.closing h2{font-size:${Math.round(72 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.2;margin-bottom:26px}
.closing .sub{font-size:${Math.round(34 * s)}px;opacity:.78}
/* 릴스 표지 — 격자에 남는 가운데 높이에 폴더를 */
.reel{padding:330px 60px 300px}
.reel .mid{justify-content:center}
.reel h1{font-size:${Math.round(112 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.08;letter-spacing:-.045em}
.reel .tab{font-size:${Math.round(34 * s)}px}
`;
}

export const draftP: Draft = {
  id: 'P',
  name: '폴더 인덱스 탭',
  description: '탭이 달린 폴더 모양. 탭에 배지와 쪽수, 표지 폴더는 주색 · 본문 폴더는 옅은 주색, 뒤에 다른 색 탭이 비친다',
  html(look: BrandLook, c: FrameContent, s: number): string {
    const { width, height } = FRAME_SIZE[c.kind];
    const label = (t: string | null | undefined) =>
      t ? `<span class="tab" data-slot="chip" data-max-lines="1">${esc(t)}</span>` : look.handle ? `<span class="tab" data-box="handle">@${esc(look.handle)}</span>` : '<span class="tab">&nbsp;</span>';
    let card: string;
    if (c.kind === 'cover')
      card = `<div data-card class="cover"><div class="folder"><div class="tabs">${label(c.chip)}</div><div class="sheet"><div class="mid" data-region>
        <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div>${c.chip && look.handle ? `<div class="hd" data-box="handle">@${esc(look.handle)}</div>` : ''}</div></div></div>`;
    else if (c.kind === 'body')
      card = `<div data-card class="body"><div class="folder"><div class="tabs">${label(c.chip)}<span class="tab small" data-box="page">${c.page} / ${c.total}</span></div><div class="sheet"><div class="mid" data-region>
        <h2 class="title" data-slot="title" data-max-lines="2">${textToHtml(c.title)}</h2>
        <div class="txt" data-slot="text">${textToHtml(c.text)}</div>
        </div></div></div></div>`;
    else if (c.kind === 'closing')
      card = `<div data-card class="closing"><div class="folder"><div class="tabs">${label(null)}</div><div class="sheet"><div class="mid" data-region>
        ${actionRow(`${c.headline}\n${c.sub ?? ''}`)}
        <h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div></div></div></div>`;
    else
      card = `<div data-card class="reel"><div class="folder"><div class="tabs">${label(c.chip)}</div><div class="sheet"><div class="mid" data-region>
        <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
        </div></div></div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height)}</style></head><body>${card}</body></html>`;
  },
};
