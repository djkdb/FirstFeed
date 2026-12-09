// 시안 L · 채팅 말풍선 — 제목은 보낸 말풍선(주색), 부제 · 설명은 받은 말풍선(바탕색을 글자 쪽으로 살짝 섞은 색).
// 위쪽 줄은 아이디 + 작은 동그라미뿐 — 특정 메신저 화면(로고 · 아이콘 · 읽음 표시)을 따라 그리지 않는다.
// 리서치(2026-12-09 템플릿 다양화): 대화형 카드는 「질문 → 답」 흐름을 한 장에 보여 줘 정보 카드보다 덜 딱딱하다
import { contrastRatio } from '../brand/limits.ts';
import { actionRow, baseCss, esc, inkOn, markCss, tintFor, weight } from './base.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent } from './types.ts';

/** 보낸 말풍선 색: 주색 위 글자가 4.5:1 이 안 되는 팔레트(바탕색을 바꾼 표지 변형 등)에서는 글자색을 뒤집어 쓴다 */
function sentColor(look: BrandLook): string {
  const p = look.palette;
  return Math.max(contrastRatio(p.text, p.primary), contrastRatio(p.background, p.primary)) >= 4.5 ? p.primary : p.text;
}

function css(look: BrandLook, s: number, w: number, h: number): string {
  const p = look.palette;
  const sent = sentColor(look);
  const ink = inkOn(sent, look);
  const got = tintFor(p.background, p.text, p.text, 0.09);
  return `${baseCss(look, w, h)}
[data-card]{background:${p.background};color:${p.text}}
.inner{flex:1;display:flex;flex-direction:column;padding:72px 64px 88px}
.top{display:flex;align-items:center;gap:20px;flex:none;padding-bottom:36px;border-bottom:3px solid color-mix(in srgb, ${p.text} 12%, transparent)}
.dot{width:64px;height:64px;border-radius:50%;background:${sent};flex:none}
.hd{font-size:30px;font-weight:${weight(look.bodyFont, 700)};white-space:nowrap}
.pg{margin-left:auto;font-size:26px;font-weight:${weight(look.bodyFont, 700)};opacity:.5;white-space:nowrap}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;gap:28px}
.b{max-width:88%;padding:30px 40px;border-radius:44px;line-height:1.4}
.b.got{align-self:flex-start;background:${got};border-bottom-left-radius:12px}
.b.sent{align-self:flex-end;background:${sent};color:${ink};border-bottom-right-radius:12px}
.got ${markCss(got, look)}
.sent .mk{color:inherit;background:none;text-decoration:underline;text-decoration-thickness:.1em;text-underline-offset:.14em}
.chip{font-size:${Math.round(30 * s)}px;font-weight:${weight(look.bodyFont, 700)};white-space:nowrap;padding:20px 32px}
/* 표지 */
.cover h1{font-size:${Math.round(84 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.16;letter-spacing:-.03em}
.cover .sub{font-size:${Math.round(34 * s)}px}
/* 본문 — 제목은 받은 말풍선, 설명은 보낸 말풍선 */
.body .mid{justify-content:flex-start;padding-top:44px}
.body h2{font-size:${Math.round(50 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.25;letter-spacing:-.02em}
.body .txt{font-size:${Math.round(34 * s)}px;line-height:1.62}
/* 마무리 */
.closing .mid{align-items:center;text-align:center}
.closing .acts{color:${p.text}}
.closing h2{font-size:${Math.round(68 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.2}
.closing .sub{font-size:${Math.round(34 * s)}px}
.closing .b{align-self:center}
/* 릴스 표지 — 말풍선이 격자에 남는 가운데에 */
.reel .inner{padding:0 60px;justify-content:center}
.reel .mid{flex:none;gap:36px}
.reel h1{font-size:${Math.round(108 * s)}px;font-weight:${weight(look.titleFont, 900)};line-height:1.08;letter-spacing:-.045em}
.reel .chip{font-size:${Math.round(40 * s)}px}
.reel .b{align-self:center;text-align:center}
`;
}

export const draftL: Draft = {
  id: 'L',
  name: '채팅 말풍선',
  description: '제목은 보낸 말풍선(주색), 부제 · 설명은 받은 말풍선. 위쪽에 아이디만 둔 대화 화면 모양',
  html(look: BrandLook, c: FrameContent, s: number): string {
    const { width, height } = FRAME_SIZE[c.kind];
    const top = (right = '') => `<div class="top"><div class="dot"></div>${look.handle ? `<span class="hd" data-box="handle">@${esc(look.handle)}</span>` : ''}${right}</div>`;
    const chip = (t: string | null | undefined) => (t ? `<div class="b got chip" data-slot="chip" data-max-lines="1">${esc(t)}</div>` : '');
    let card: string;
    if (c.kind === 'cover')
      card = `<div data-card class="cover"><div class="inner">${top()}
        <div class="mid" data-region>
          ${chip(c.chip)}
          <div class="b sent"><h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1></div>
          ${c.sub ? `<div class="b got sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div></div></div>`;
    else if (c.kind === 'body')
      card = `<div data-card class="body"><div class="inner">${top(`<span class="pg" data-box="page">${c.page} / ${c.total}</span>`)}
        <div class="mid" data-region>
          <div class="b got"><h2 class="title" data-slot="title" data-max-lines="2">${textToHtml(c.title)}</h2></div>
          <div class="b sent"><div class="txt" data-slot="text">${textToHtml(c.text)}</div></div>
        </div></div></div>`;
    else if (c.kind === 'closing')
      card = `<div data-card class="closing"><div class="inner">${top()}
        <div class="mid" data-region>
          ${actionRow(`${c.headline}\n${c.sub ?? ''}`)}
          <div class="b sent"><h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2></div>
          ${c.sub ? `<div class="b got sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : ''}
        </div></div></div>`;
    else
      card = `<div data-card class="reel"><div class="inner"><div class="mid" data-region>
        ${chip(c.chip)}
        <div class="b sent"><h1 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h1></div>
      </div></div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height)}</style></head><body>${card}</body></html>`;
  },
};
