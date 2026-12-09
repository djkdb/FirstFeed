// 시안 O · 모눈 스크랩북 — 옅은 모눈 종이 위에 종이 조각을 붙이고 모서리에 마스킹 테이프(강조색).
// 본문에 사진이 있으면 테이프로 붙인 사진, 없으면 종이 조각에 설명. 글이 있는 종이는 기울이지 않고 뒤 종이만 기울인다(측정 · 가독성).
// 손글씨는 배지 · 아이디에만(포인트 칸 글꼴). 리서치(2026-12-09): 다이어리 · 스크랩 감성 카드
import { accentFontOf, actionRow, baseCss, esc, family, markCss, mix, photoBox, scriptFontOf, tintFor, weight } from './base.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent, type PhotoOpts } from './types.ts';

function css(look: BrandLook, s: number, w: number, h: number): string {
  const p = look.palette;
  const hand = accentFontOf(look);
  const script = scriptFontOf(look);
  // 모눈 바탕: 바탕색을 보조색 쪽으로 — 그 위에 바로 쓰는 배지 · 아이디도 4.5:1 이 남게
  const ground = tintFor(p.background, p.secondary, p.text, 0.4);
  const grid = mix(ground, p.text, 0.08);
  const back = mix(p.background, p.primary, 0.35);
  return `${baseCss(look, w, h, [hand, script])}
[data-card]{color:${p.text};background-color:${ground};background-image:linear-gradient(${grid} 2px, transparent 2px),linear-gradient(90deg, ${grid} 2px, transparent 2px);background-size:54px 54px;background-position:-2px -2px}
${markCss(p.background, look)}
.inner{flex:1;display:flex;flex-direction:column;padding:80px 76px 92px}
.mid{flex:1;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;flex:none}
.chip{display:inline-block;white-space:nowrap;font-family:${family(hand)};font-size:${Math.round(70 * s)}px;line-height:1.2}
.pg{font-family:${family(script)};font-size:52px;white-space:nowrap}
.hd{font-family:${family(script)};font-size:54px;white-space:nowrap}
/* 종이 조각: 뒤 종이(기울임) + 앞 종이(바로) + 테이프 두 장 */
.scrap{position:relative;margin:0 10px}
.scrap>.back{position:absolute;inset:0;background:${back};transform:rotate(-2.2deg);border-radius:6px}
.scrap>.front{position:relative;background:${p.background};border-radius:6px;padding:64px 60px;box-shadow:0 10px 0 color-mix(in srgb, ${p.text} 8%, transparent)}
.tape{position:absolute;width:170px;height:52px;background:${p.accent};opacity:.72;z-index:2}
.tape.l{left:-34px;top:-20px;transform:rotate(-24deg)}
.tape.r{right:-34px;top:-20px;transform:rotate(22deg)}
/* 표지 */
.cover .mid{justify-content:center;gap:52px}
.cover h1{font-size:${Math.round(86 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.16;letter-spacing:-.035em}
.cover .sub{margin-top:30px;font-size:${Math.round(34 * s)}px;line-height:1.5;opacity:.8}
.cover .foot{flex:none;display:flex;justify-content:flex-end}
/* 본문 */
.body .mid{justify-content:center}
.body h2{font-size:${Math.round(54 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.24;letter-spacing:-.02em;margin-bottom:26px}
.body .txt{font-size:${Math.round(34 * s)}px;line-height:1.65}
.body .pic{position:relative;flex:none;height:520px;margin:52px 40px 56px;padding:22px 22px 22px;background:${p.background};transform:rotate(-1.5deg);box-shadow:0 10px 0 color-mix(in srgb, ${p.text} 8%, transparent)}
.body .pic .photo{width:100%;height:100%;background:${p.secondary} center/cover no-repeat}
.body .words{padding:0 12px}
/* 마무리 */
.closing .mid{justify-content:center}
.closing .front{display:flex;flex-direction:column;align-items:center;text-align:center}
.closing h2{font-size:${Math.round(70 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.2;margin-bottom:24px}
.closing .sub{font-size:${Math.round(34 * s)}px;opacity:.78}
.closing .foot{flex:none;display:flex;justify-content:center;margin-top:48px}
/* 릴스 표지 */
.reel .inner{justify-content:center;padding:0 60px}
.reel .mid{flex:none;gap:56px;align-items:center;text-align:center}
.reel .scrap{align-self:stretch}
.reel h1{font-size:${Math.round(108 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.08;letter-spacing:-.045em}
.reel .chip{font-size:${Math.round(84 * s)}px}
`;
}

const scrap = (inner: string) => `<div class="scrap"><div class="back"></div><div class="front">${inner}</div><i class="tape l"></i><i class="tape r"></i></div>`;

export const draftO: Draft = {
  id: 'O',
  name: '모눈 스크랩북',
  description: '모눈 종이 위에 테이프로 붙인 종이 조각. 본문 사진은 테이프로 붙인 사진으로, 배지 · 아이디는 손글씨',
  bodyPhoto: true,
  html(look: BrandLook, c: FrameContent, s: number, photo?: PhotoOpts): string {
    const { width, height } = FRAME_SIZE[c.kind];
    const chip = (t: string | null | undefined) => (t ? `<span class="chip" data-slot="chip" data-max-lines="1">${esc(t)}</span>` : '<span></span>');
    const hd = look.handle ? `<span class="hd" data-box="handle">@${esc(look.handle)}</span>` : '';
    let card: string;
    if (c.kind === 'cover')
      card = `<div data-card class="cover"><div class="inner">
        <div class="mid" data-region>
          <div>${chip(c.chip)}</div>
          ${scrap(`<h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}`)}
        </div>
        <div class="foot">${hd}</div></div></div>`;
    else if (c.kind === 'body') {
      const pic = photoBox(photo?.background);
      const words = `<h2 class="title" data-slot="title" data-max-lines="2">${textToHtml(c.title)}</h2><div class="txt" data-slot="text">${textToHtml(c.text)}</div>`;
      card = `<div data-card class="body"><div class="inner">
        <div class="top">${chip(c.chip)}<span class="pg" data-box="page">${c.page} / ${c.total}</span></div>
        <div class="mid" data-region>
          ${pic ? `<div class="pic">${pic}<i class="tape l"></i><i class="tape r"></i></div><div class="words">${words}</div>` : scrap(words)}
        </div></div></div>`;
    } else if (c.kind === 'closing')
      card = `<div data-card class="closing"><div class="inner"><div class="mid" data-region>
        ${scrap(`${actionRow(`${c.headline}\n${c.sub ?? ''}`)}<h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2>${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}`)}
        </div>
        <div class="foot">${hd}</div></div></div>`;
    else
      card = `<div data-card class="reel"><div class="inner"><div class="mid" data-region>
        <div>${chip(c.chip)}</div>
        ${scrap(`<h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1>`)}
      </div></div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height)}</style></head><body>${card}</body></html>`;
  },
};
