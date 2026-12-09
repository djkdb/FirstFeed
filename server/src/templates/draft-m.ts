// 시안 M · 브라우저 창 — 주색 바탕 위에 글자색 굵은 테두리 + 어긋난 그림자의 창 하나. 창 위 줄에는 동그라미 셋과 아이디 칸.
// 특정 브라우저 · 운영체제 화면을 따라 그리지 않는다(동그라미 색도 팔레트 안에서). 리서치(2026-12-09): 개발 · 도구 소개 계정에서 많이 쓰는 「창 프레임」 카드
import { contrastRatio } from '../brand/limits.ts';
import { accentOn, actionRow, baseCss, esc, markCss, weight } from './base.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent } from './types.ts';

function css(look: BrandLook, s: number, w: number, h: number): string {
  const p = look.palette;
  const acc = accentOn(p.background, look) ?? p.text;
  // 창 위 줄의 동그라미 — 바탕색과 구별되는 팔레트 색만(장식이라 명암비 3:1 은 따지지 않되 안 보이는 색은 뺀다)
  const dots = [p.primary, p.accent, p.secondary].map((c) => (contrastRatio(c, p.background) >= 1.3 ? c : p.text));
  return `${baseCss(look, w, h)}
[data-card]{background:${p.primary};color:${p.text};padding:88px 72px}
${markCss(p.background, look)}
.win{flex:1;min-height:0;display:flex;flex-direction:column;background:${p.background};border:6px solid ${p.text};border-radius:28px;box-shadow:18px 18px 0 ${p.text}}
.bar{flex:none;display:flex;align-items:center;gap:16px;padding:22px 28px;border-bottom:6px solid ${p.text}}
.bar i{width:26px;height:26px;border-radius:50%;border:4px solid ${p.text};flex:none}
.bar i:nth-child(1){background:${dots[0]}} .bar i:nth-child(2){background:${dots[1]}} .bar i:nth-child(3){background:${dots[2]}}
.addr{margin-left:18px;flex:1;min-width:0;border:4px solid ${p.text};border-radius:999px;padding:10px 26px;font-size:26px;font-weight:${weight(look.bodyFont, 700)};white-space:nowrap;overflow:hidden;display:flex;justify-content:space-between;gap:20px}
.addr .pg{opacity:.55}
.inner{flex:1;display:flex;flex-direction:column;padding:56px 60px 64px}
.mid{flex:1;display:flex;flex-direction:column}
.chip{align-self:flex-start;display:inline-block;white-space:nowrap;padding:10px 22px;border-radius:10px;background:${p.text};color:${p.background};font-size:${Math.round(26 * s)}px;font-weight:${weight(look.bodyFont, 700)};line-height:1.1}
/* 표지 */
.cover .mid{justify-content:center}
.cover h1{margin-top:36px;font-size:${Math.round(88 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.14;letter-spacing:-.035em}
.cover .sub{margin-top:30px;font-size:${Math.round(34 * s)}px;line-height:1.45;color:${acc}}
/* 본문 */
.body h2{margin-top:30px;font-size:${Math.round(56 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.22;letter-spacing:-.02em;padding-bottom:28px;border-bottom:4px dashed color-mix(in srgb, ${p.text} 35%, transparent)}
.body .txt{margin-top:32px;font-size:${Math.round(34 * s)}px;line-height:1.65;opacity:.9}
/* 마무리 */
.closing .mid{justify-content:center;align-items:center;text-align:center}
.closing h2{font-size:${Math.round(70 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.2;margin-bottom:26px}
.closing .sub{font-size:${Math.round(34 * s)}px;opacity:.75}
/* 릴스 표지 — 위아래는 격자에서 잘리므로 창을 가운데 높이로 */
.reel{padding:300px 64px}
.reel .mid{justify-content:center;align-items:center;text-align:center}
.reel .chip{align-self:center;font-size:${Math.round(36 * s)}px}
.reel h1{margin-top:36px;font-size:${Math.round(112 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.08;letter-spacing:-.045em}
`;
}

export const draftM: Draft = {
  id: 'M',
  name: '브라우저 창',
  description: '주색 바탕 위에 굵은 테두리 · 어긋난 그림자의 창. 창 위 줄에 동그라미 셋과 아이디 · 쪽수',
  html(look: BrandLook, c: FrameContent, s: number): string {
    const { width, height } = FRAME_SIZE[c.kind];
    const bar = (right = '') => `<div class="bar"><i></i><i></i><i></i><div class="addr" data-box="addr"><span>${look.handle ? `@${esc(look.handle)}` : ''}</span>${right}</div></div>`;
    const chip = (t: string | null | undefined) => (t ? `<span class="chip" data-slot="chip" data-max-lines="1">${esc(t)}</span>` : '');
    let card: string;
    if (c.kind === 'cover')
      card = `<div data-card class="cover"><div class="win">${bar()}<div class="inner"><div class="mid" data-region>
        ${chip(c.chip)}
        <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
      </div></div></div></div>`;
    else if (c.kind === 'body')
      card = `<div data-card class="body"><div class="win">${bar(`<span class="pg">${c.page} / ${c.total}</span>`)}<div class="inner"><div class="mid" data-region>
        ${chip(c.chip)}
        <h2 class="title" data-slot="title" data-max-lines="2">${textToHtml(c.title)}</h2>
        <div class="txt" data-slot="text">${textToHtml(c.text)}</div>
      </div></div></div></div>`;
    else if (c.kind === 'closing')
      card = `<div data-card class="closing"><div class="win">${bar()}<div class="inner"><div class="mid" data-region>
        ${actionRow(`${c.headline}\n${c.sub ?? ''}`)}
        <h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
      </div></div></div></div>`;
    else
      card = `<div data-card class="reel"><div class="win">${bar()}<div class="inner"><div class="mid" data-region>
        ${chip(c.chip)}
        <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
      </div></div></div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height)}</style></head><body>${card}</body></html>`;
  },
};
