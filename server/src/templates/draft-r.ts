// 시안 R · 운영 계정 뉴스 요약 — 운영자 계정(@zun_it_, 사용자 「내 틀로 가도 돼」 2026-12-10) 카드 세트를 그대로 옮긴 틀.
// 표지 · 릴스 표지 = 시안 F(그림 꽉 + 왼쪽 아래 칩 · 큰 제목). 본문 = 위 사진 + 어두운 판에 「번호 | 제목」 · 네모 점 불릿 · 출처 상자 · 워드마크.
// 마무리 = 어두운 단색 가운데 한 문장 + 행동 아이콘 + 워드마크.
// - 어두운 판 = 팔레트의 글자색 · 바탕색 중 어두운 쪽, 글자는 밝은 쪽(팔레트 규칙이 그 짝의 4.5:1 을 보장). 밝은 테마 브랜드도 본문은 어둡다 — 운영 계정 틀이 그렇다
// - 불릿 = 원고 단락(빈 줄 · 줄바꿈)마다 하나. 단락이 하나면 문장 끝(다 · 요 · 죠 + 마침표)에서 나눈다 — 글은 바꾸지 않고 자르기만
// - 출처 상자 = content.source(소재 원문에 있던 주소 · @아이디, cards/source-label.ts)가 있을 때만. 없으면 칸이 없다(지어내지 않음)
import { contrastRatio } from '../brand/limits.ts';
import { accentOn, actionRow, baseCss, esc, inkOn, markCss, weight, wordmark } from './base.ts';
import { draftF } from './draft-f.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent, type PhotoOpts } from './types.ts';

const WHITE = '#FFFFFF';

/** 어두운 판 · 그 위 글자 */
export function panelColors(look: BrandLook): { panel: string; fg: string } {
  const p = look.palette;
  const [dark, light] = [p.text, p.background].sort((a, b) => contrastRatio(b, WHITE) - contrastRatio(a, WHITE)) as [string, string];
  return { panel: dark, fg: light };
}

/** 원고 → 불릿 줄들. 단락이 여럿이면 단락마다, 하나면 문장마다 */
export function bulletsOf(text: string): string[] {
  // AI 는 한 문장을 읽기 좋게 줄바꿈하기도 한다(실제 생성 2026-12-10) — 묶음(빈 줄 사이)이 문장으로 끝나면 끝맺지 않은 줄을 다음 줄에 잇고,
  // 「지원 기간 / 11월 1일~15일」 처럼 이름 · 숫자 두 줄은 한 줄로. 낱말 목록은 줄마다 그대로
  const paras = text.trim().split(/\n\s*\n/).flatMap((block) => {
    const lines = block.split('\n').map((s) => s.trim()).filter(Boolean);
    const ends = (s: string) => /[.!?][*'"’”)]*$/.test(s);
    if (lines.length === 2 && !ends(lines[0]!) && /^\**\d/.test(lines[1]!)) return [lines.join(' ')];
    if (!lines.length || !ends(lines.at(-1)!)) return lines;
    const out: string[] = [];
    for (const l of lines) {
      if (out.length && !ends(out.at(-1)!)) out[out.length - 1] += ` ${l}`;
      else out.push(l);
    }
    return out;
  });
  if (paras.length > 1) return paras;
  const one = paras[0] ?? '';
  // 「다.」 · 「요.」 · 「죠.」 · 「!」 · 「?」 뒤 공백에서만 — 「1.5」 · 「v2.」 같은 숫자 · 영문 점은 자르지 않는다
  const parts = one.split(/(?<=[다요죠][.!?]|[!?])\s+/).map((s) => s.trim()).filter(Boolean);
  return parts.length ? parts : [one];
}

const rgba = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

function css(look: BrandLook, s: number, w: number, h: number, hasPhoto: boolean): string {
  const p = look.palette;
  const { panel, fg } = panelColors(look);
  const acc = accentOn(panel, look, fg) ?? fg;
  return `${baseCss(look, w, h)}
[data-card]{background:${panel};color:${fg}}
${markCss(panel, look, fg)}
.chip{display:inline-block;white-space:nowrap;border-radius:999px;padding:13px 26px;font-size:${Math.round(26 * s)}px;font-weight:${weight(look.bodyFont, 700)};line-height:1;background:${p.primary};color:${inkOn(p.primary, look)}}
.pg{white-space:nowrap;border-radius:999px;padding:12px 22px;font-size:24px;font-weight:${weight(look.bodyFont, 700)};line-height:1;letter-spacing:.08em;background:${rgba(panel, 0.72)};color:${fg}}
.wm{font-weight:${weight(look.titleFont, 700)};letter-spacing:.3em;line-height:1;font-size:26px;color:${fg}}
.wm span{opacity:.4}.wm span.on{opacity:1;color:${acc}}
/* 본문 — 위 사진, 아래 판 */
.body .pic{position:absolute;left:0;right:0;top:0;height:${hasPhoto ? 600 : 0}px;background:${p.secondary} center/cover no-repeat}
.body .fade{position:absolute;left:0;right:0;top:${hasPhoto ? 420 : 0}px;height:${hasPhoto ? 182 : 0}px;background:linear-gradient(to bottom, ${rgba(panel, 0)}, ${panel})}
.body .top{position:absolute;left:64px;right:64px;top:56px;display:flex;justify-content:space-between;align-items:center;z-index:2}
.body .inner{position:relative;flex:1;display:flex;flex-direction:column;padding:${hasPhoto ? 628 : 190}px 72px 64px}
.body .mid{flex:1;display:flex;flex-direction:column;justify-content:${hasPhoto ? 'flex-start' : 'center'}}
.body .no{display:${hasPhoto ? 'none' : 'block'};font-family:inherit;font-size:200px;font-weight:${weight(look.titleFont, 800)};line-height:.9;letter-spacing:-.04em;color:${acc};margin-bottom:36px}
.body h2{font-size:${Math.round(58 * s)}px;font-weight:${weight(look.titleFont, 800)};line-height:1.22;letter-spacing:-.025em;margin-bottom:${Math.round(34 * s)}px}
.body h2 .n{color:${acc}}
.body h2 .bar{opacity:.35;font-weight:400;margin:0 .32em}
.body ul{list-style:none;display:flex;flex-direction:column;gap:${Math.round(22 * s)}px}
.body li{position:relative;padding-left:${Math.round(40 * s)}px;font-size:${Math.round(35 * s)}px;line-height:1.5;opacity:.92}
.body li::before{content:'';position:absolute;left:0;top:.52em;width:${Math.round(15 * s)}px;height:${Math.round(15 * s)}px;border-radius:3px;background:${acc}}
.body .src{flex:none;margin-top:28px;border-left:6px solid ${acc};border-radius:14px;background:${rgba(fg, 0.07)};padding:20px 26px;font-size:${Math.round(27 * s)}px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.body .src b{color:${acc};margin-right:.5em}
.body .foot{flex:none;display:flex;justify-content:flex-end;margin-top:26px}
/* 마무리 — 어두운 단색 가운데 */
.closing .inner{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 90px}
.closing h2{font-size:${Math.round(74 * s)}px;font-weight:${weight(look.titleFont, 800)};line-height:1.28;letter-spacing:-.03em;margin-bottom:30px}
.closing .sub{font-size:${Math.round(36 * s)}px;line-height:1.55;opacity:.7}
.closing .acts{margin:46px 0 0 !important}
.closing .wm{position:absolute;bottom:88px;left:0;right:0;text-align:center;font-size:36px}
`;
}

function wm(look: BrandLook): string {
  const m = wordmark(look);
  if (!m) return '';
  // 운영 계정 로고는 끝 글자에 색 — 시안 A(첫 글자)와 반대
  return `<div class="wm" data-box="wordmark">${[...m].map((c, i) => `<span${i === m.length - 1 ? ' class="on"' : ''}>${esc(c)}</span>`).join('')}</div>`;
}

const two = (n: number) => String(n).padStart(2, '0');

export const draftR: Draft = {
  id: 'R',
  name: '뉴스 요약 (내 계정 틀)',
  description: '운영 계정 카드 그대로 — 표지는 그림 꽉(F), 본문은 위 사진 + 어두운 판에 「번호 | 제목」 · 네모 점 불릿 · 출처 상자, 마무리는 어두운 단색 가운데 한 문장',
  bodyPhoto: true,
  photoCover: true,
  html(look: BrandLook, c: FrameContent, s: number, o: PhotoOpts = {}): string {
    if (c.kind === 'cover' || c.kind === 'reel_cover') return draftF.html(look, c, s, o);
    const { width, height } = FRAME_SIZE[c.kind];
    let card: string;
    if (c.kind === 'body') {
      // 사진은 글 칸이 아니라 바탕(시안 F 처럼) — 칩 · 쪽수는 제 판 위에 있어 사진과 겹쳐도 읽힌다. 제목부터는 사진 아래에서 시작
      const pic = o.background ? `<div class="pic" style="background-image:url('${o.background.replace(/['"\\)]/g, '')}')"></div>` : '';
      const n = c.page - 1; // 표지가 1쪽 — 본문 번호는 1부터
      const items = bulletsOf(c.text)
        .map((t) => `<li>${textToHtml(t)}</li>`)
        .join('');
      const src = c.source ? `<div class="src" data-slot="source" data-max-lines="1"><b>★ 출처</b>${esc(c.source)}</div>` : '';
      card = `<div data-card class="body">${pic}${pic ? '<div class="fade"></div>' : ''}
        <div class="top">${c.chip ? `<span class="chip" data-slot="chip" data-max-lines="1">${esc(c.chip)}</span>` : '<span></span>'}<span class="pg" data-box="page">${two(c.page)} / ${two(c.total)}</span></div>
        <div class="inner"><div class="mid" data-region>
          <div class="no" aria-hidden="true">${two(n)}</div>
          <h2 class="title" data-slot="title" data-max-lines="2">${pic ? `<span class="n">${n}</span><span class="bar">|</span>` : ''}${textToHtml(c.title)}</h2>
          <ul data-slot="text">${items}</ul>
        </div>${src}<div class="foot">${wm(look)}</div></div></div>`;
      return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height, !!pic)}</style></head><body>${card}</body></html>`;
    }
    card = `<div data-card class="closing"><div class="inner">
        <h2 class="title" data-slot="headline" data-max-lines="3">${textToHtml(c.headline)}</h2>
        ${c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2">${textToHtml(c.sub)}</div>` : look.handle ? `<div class="sub" data-slot="handle" data-max-lines="1">@${esc(look.handle)}</div>` : ''}
        ${actionRow(`${c.headline}\n${c.sub ?? ''}`, 56)}
      </div>${wm(look)}</div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height, false)}</style></head><body>${card}</body></html>`;
  },
};
