// 시안 Q · 체크리스트 노트 — 점 모눈 종이, 본문 단락마다 앞에 빈 체크 상자(따라 하는 순서 카드에 어울리게).
// 배지는 손글씨 + 손으로 그린 듯한 동그라미(강조색), 아이디는 영문 필기체. 체크 표시는 표지 · 마무리의 장식 하나에만 — 글 내용을 「끝냈다」고 말하지 않으려고.
// 리서치(2026-12-09): 저장을 부르는 「체크리스트형」 카드뉴스
import { accentFontOf, accentOn, actionRow, baseCss, esc, family, markCss, mix, scriptFontOf, weight } from './base.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent } from './types.ts';

function css(look: BrandLook, s: number, w: number, h: number): string {
  const p = look.palette;
  const hand = accentFontOf(look);
  const script = scriptFontOf(look);
  const acc = accentOn(p.background, look) ?? p.text;
  const dot = mix(p.background, p.text, 0.2);
  return `${baseCss(look, w, h, [hand, script])}
[data-card]{color:${p.text};background-color:${p.background};background-image:radial-gradient(${dot} 2.4px, transparent 2.6px);background-size:48px 48px;background-position:24px 24px}
${markCss(p.background, look)}
.inner{flex:1;display:flex;flex-direction:column;padding:84px 80px 96px}
.mid{flex:1;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;flex:none}
/* 배지 — 손글씨 + 동그라미 */
.chip{display:inline-block;white-space:nowrap;font-family:${family(hand)};font-size:${Math.round(66 * s)}px;line-height:1.1;padding:14px 34px;border:4px solid ${acc};border-radius:50% 46% 52% 44% / 56% 50% 48% 52%;transform:rotate(-2deg)}
.pg{font-family:${family(script)};font-size:52px;opacity:.6;white-space:nowrap}
.hd{font-family:${family(script)};font-size:54px;white-space:nowrap}
/* 체크 상자 — 손으로 그린 듯 살짝 비뚤게 */
.box{display:inline-block;flex:none;width:.9em;height:.9em;border:.1em solid currentColor;border-radius:.14em;transform:rotate(-3deg);position:relative}
.box.on::after{content:'';position:absolute;left:.22em;top:-.12em;width:.32em;height:.62em;border:solid ${acc};border-width:0 .13em .13em 0;transform:rotate(40deg)}
/* 표지 */
.cover .mid{justify-content:center}
.cover h1{margin-top:52px;font-size:${Math.round(92 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.15;letter-spacing:-.035em}
.cover .sub{margin-top:34px;font-size:${Math.round(34 * s)}px;line-height:1.5;opacity:.8}
.cover .foot{flex:none;display:flex;justify-content:space-between;align-items:center}
.cover .foot .box{font-size:64px}
/* 본문 — 단락마다 체크 상자 */
.body h2{margin-top:52px;font-size:${Math.round(56 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.24;letter-spacing:-.02em}
.body .txt{margin-top:44px;font-size:${Math.round(35 * s)}px;line-height:1.62}
.body .it{display:flex;gap:.55em;align-items:flex-start}
.body .it+.it{margin-top:.7em}
.body .it .box{margin-top:.33em}
.body .it>div{flex:1;min-width:0}
/* 마무리 */
.closing .mid{justify-content:center}
.closing h2{font-size:${Math.round(74 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.2;margin-bottom:28px}
.closing .sub{font-size:${Math.round(36 * s)}px;opacity:.78}
.closing .foot{flex:none;display:flex;justify-content:space-between;align-items:center}
.closing .foot .box{font-size:64px}
/* 릴스 표지 */
.reel .inner{justify-content:center;padding:0 72px}
.reel .mid{flex:none}
.reel h1{margin-top:52px;font-size:${Math.round(116 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.08;letter-spacing:-.045em}
.reel .chip{font-size:${Math.round(80 * s)}px}
`;
}

/** 본문을 단락(빈 줄)마다 체크 상자 한 줄로. 단락이 하나뿐이면 상자 없이 — 상자 하나짜리 목록은 어색하다 */
function checklist(text: string): string {
  const paras = text.trim().split(/\n{2,}/).filter((x) => x.trim());
  if (paras.length < 2) return textToHtml(text);
  return paras.map((x) => `<div class="it"><i class="box"></i><div>${textToHtml(x)}</div></div>`).join('');
}

export const draftQ: Draft = {
  id: 'Q',
  name: '체크리스트 노트',
  description: '점 모눈 종이에 본문 단락마다 체크 상자. 배지는 손글씨 동그라미, 아이디는 영문 필기체',
  html(look: BrandLook, c: FrameContent, s: number): string {
    const { width, height } = FRAME_SIZE[c.kind];
    const chip = (t: string | null | undefined) => (t ? `<span class="chip" data-slot="chip" data-max-lines="1">${esc(t)}</span>` : '<span></span>');
    const hd = look.handle ? `<span class="hd" data-box="handle">@${esc(look.handle)}</span>` : '<span></span>';
    let card: string;
    if (c.kind === 'cover')
      card = `<div data-card class="cover"><div class="inner">
        <div class="mid" data-region>
          <div>${chip(c.chip)}</div>
          <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
          ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div>
        <div class="foot"><i class="box on"></i>${hd}</div></div></div>`;
    else if (c.kind === 'body')
      card = `<div data-card class="body"><div class="inner">
        <div class="top">${chip(c.chip)}<span class="pg" data-box="page">${c.page} / ${c.total}</span></div>
        <div class="mid" data-region>
          <h2 class="title" data-slot="title" data-max-lines="2">${textToHtml(c.title)}</h2>
          <div class="txt" data-slot="text">${checklist(c.text)}</div>
        </div></div></div>`;
    else if (c.kind === 'closing')
      card = `<div data-card class="closing"><div class="inner"><div class="mid" data-region>
        ${actionRow(`${c.headline}\n${c.sub ?? ''}`)}
        <h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div>
        <div class="foot"><i class="box on"></i>${hd}</div></div></div>`;
    else
      card = `<div data-card class="reel"><div class="inner"><div class="mid" data-region>
        <div>${chip(c.chip)}</div>
        <h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>
      </div></div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height)}</style></head><body>${card}</body></html>`;
  },
};
