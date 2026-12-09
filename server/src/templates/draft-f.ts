// 시안 F · 그림 바탕 표지 (결정 2026-10-18 · 그림 바탕 표지, FR-MK-8 되돌림).
// 운영 계정 게시물 구성: 그림이 카드 전체를 채우고 왼쪽 아래에 배지(칩) · 큰 제목(강조 한 줄) · 작은 안내문(부제).
// 표지·릴스 표지는 그림을 깐다. 마무리는 그림을 올렸을 때만 그림 바탕(가운데 글 · 전체 띠, 2026-12-09), 본문은 시안 A 글자 틀 그대로.
// - 그림 위 글자: 아래쪽 어두운 그라데이션(진하기 shade). 실제로 그린 PNG 에서 글자 뒤 명암비를 재서 모자라면 진하게 다시 그린다(photo-frame.ts)
// - 그림이 없으면 브랜드 주색 단색 바탕 — 표지 후보는 그림 프롬프트가 나오기 전에 그려지므로(결정)
// - 배지·제목·안내문은 모두 글 칸(data-slot)이라 격자 안전 영역 검사(feed 좌우 34px · reel 위아래 240px)를 그대로 받는다
import { contrastRatio } from '../brand/limits.ts';
import { baseCss, esc, inkOn, weight, actionRow } from './base.ts';
import { draftA } from './draft-a.ts';
import { textToHtml } from './text.ts';
import { FRAME_SIZE, type BrandLook, type Draft, type FrameContent, type PhotoOpts } from './types.ts';

const WHITE = '#FFFFFF';

/**
 * 그림 위 강조 글자색: 띠 색(어두운 띠 = 검정 · 밝은 막 = 종이색)과 가장 대비가 큰 팔레트 색이 4.5:1 이상이면 그 색,
 * 아니면 글자색 그대로 + 주색 밑줄 띠 (팔레트 밖 색을 지어내지 않는다)
 */
function photoMark(look: BrandLook, behind: string): string {
  const p = look.palette;
  const best = [p.accent, p.primary, p.secondary].sort((a, b) => contrastRatio(b, behind) - contrastRatio(a, behind))[0]!;
  if (contrastRatio(best, behind) >= 4.5) return `.mk{color:${best}}`;
  return `.mk{background:linear-gradient(transparent 80%, ${p.primary} 80%, ${p.primary} 94%, transparent 94%)}`;
}

/**
 * 밝은 막 위 강조: 글자는 본문과 같은 어두운 색, 뒤에 강조색 형광펜 띠. 처음엔 주색 글자로 했다가 옅은 막 너머 그림(라벤더 물결)과
 * 3.6:1 밖에 안 나와 어두운 띠로 밀려났다(2026-12-09 실제 캐릭터 배경) — 글자색이 제목과 같으면 명암비도 제목과 같다
 */
const lightMark = (look: BrandLook) => `.mk{background:linear-gradient(transparent 58%, ${look.palette.accent} 58%, ${look.palette.accent} 92%, transparent 92%)}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

function css(look: BrandLook, s: number, w: number, h: number, o: PhotoOpts): string {
  const p = look.palette;
  const photo = !!o.background;
  // 밝은 막 모드: 팔레트의 글자색 · 바탕색 중 어두운 쪽이 글자, 밝은 쪽이 막(어두운 테마 브랜드도 그대로 맞게)
  const [ink, paper] = [p.text, p.background].sort((a, b) => contrastRatio(b, WHITE) - contrastRatio(a, WHITE)) as [string, string];
  const light = photo && o.mode === 'light';
  const fg = photo ? (light ? ink : WHITE) : inkOn(p.primary, look);
  const veil = light ? rgb(paper) : '0,0,0';
  const shade = Math.min(1, Math.max(0, o.shade ?? 0));
  return `${baseCss(look, w, h)}
[data-card]{background:${p.primary};color:${fg}}
.bg{position:absolute;inset:0;background:#000 url("${o.background ?? ''}") center/cover no-repeat}
/* 아래에서 위로 옅어지는 어두운 띠 — 글자가 있는 아래쪽 40% 는 같은 진하기 */
.shade{position:absolute;inset:0;background:linear-gradient(to top, rgba(${veil},${shade}) 0%, rgba(${veil},${shade}) 40%, rgba(${veil},0) 78%)}
.inner{position:relative;flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;padding:0 76px 96px}
.chip{display:inline-block;white-space:nowrap;border-radius:999px;padding:14px 28px;font-size:${Math.round(26 * s)}px;font-weight:${weight(look.bodyFont, 700)};
  line-height:1;background:${photo ? p.primary : p.background};color:${inkOn(photo ? p.primary : p.background, look)}}
h1{font-size:${Math.round(92 * s)}px;font-weight:${weight(look.titleFont, 800)};line-height:1.16;letter-spacing:-.03em;margin-top:30px}
.sub{margin-top:24px;font-size:${Math.round(32 * s)}px;line-height:1.45;font-weight:${weight(look.bodyFont, 500)}}
${light ? lightMark(look) : photo ? photoMark(look, '#000000') : `.mk{text-decoration:underline;text-decoration-thickness:.08em;text-underline-offset:.12em}`}
/* 마무리(CTA) 그림 바탕: 띠 대신 카드 전체에 같은 진하기(사용자 결정 2026-12-09 — 캐릭터는 표지 · 마무리 배경에만).
   글은 위쪽 가운데 — 캐릭터는 아래 3분의 1(배경 프롬프트). 가운데에 두면 부제가 캐릭터 머리에 겹쳤다(실제 배경으로 확인) */
.closing .shade{background:rgba(${veil},${shade})}
.closing .inner{justify-content:flex-start;align-items:center;text-align:center;padding:300px 80px 0}
.closing h2{font-size:${Math.round(76 * s)}px;font-weight:${weight(look.titleFont, 800)};line-height:1.22;letter-spacing:-.03em;margin-bottom:34px}
.closing .sub{font-size:${Math.round(38 * s)}px;line-height:1.6}
/* 릴스 표지: 격자가 위아래 240px 를 자른다 — 아래 여백을 그만큼 더 */
.reel .inner{padding:0 80px 336px}
.reel h1{font-size:${Math.round(112 * s)}px;line-height:1.08}
.reel .chip{font-size:${Math.round(34 * s)}px;padding:18px 34px}
`;
}

export const draftF: Draft = {
  id: 'F',
  name: '그림 바탕 표지',
  photoCover: true,
  description: '표지·릴스 표지는 올린 그림을 꽉 채워 깔고 왼쪽 아래에 배지·큰 제목·안내문. 그림이 없으면 주색 단색. 마무리는 그림을 올리면 그림 바탕(가운데 글), 본문은 시안 A',
  html(look: BrandLook, c: FrameContent, s: number, o: PhotoOpts = {}): string {
    // 마무리는 그림을 올렸을 때만 그림 바탕 — 없으면 시안 A 글자 틀 그대로(지금까지 만든 세트가 바뀌지 않게)
    if (c.kind === 'body' || (c.kind === 'closing' && !o.background)) return draftA.html(look, c, s);
    if (c.kind === 'closing') {
      const { width, height } = FRAME_SIZE.closing;
      const sub = c.sub
        ? `<div class="sub" data-slot="sub" data-max-lines="2" data-on-photo>${textToHtml(c.sub)}</div>`
        : look.handle
          ? `<div class="sub" data-slot="handle" data-max-lines="1" data-on-photo>@${esc(look.handle)}</div>`
          : '';
      const card = `<div data-card class="closing"><div class="bg"></div><div class="shade"></div><div class="inner">
        ${actionRow(`${c.headline}\n${c.sub ?? ''}`)}
        <h2 class="title" data-slot="headline" data-max-lines="3" data-on-photo>${textToHtml(c.headline)}</h2>
        ${sub}
      </div></div>`;
      return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height, o)}</style></head><body>${card}</body></html>`;
    }
    const { width, height } = FRAME_SIZE[c.kind];
    const photo = o.background ? `<div class="bg"></div><div class="shade"></div>` : '';
    // data-on-photo: 그림 위에 올라가는 글 칸 — 렌더링이 이 칸들의 글자 뒤 명암비를 잰다
    const on = o.background ? ' data-on-photo' : '';
    const chip = c.chip ? `<span class="chip" data-slot="chip" data-max-lines="1">${esc(c.chip)}</span>` : '';
    const sub = c.kind === 'cover' && c.sub ? `<div class="sub" data-slot="sub" data-max-lines="2"${on}>${textToHtml(c.sub)}</div>` : '';
    const card = `<div data-card class="${c.kind === 'cover' ? 'cover' : 'reel'}">${photo}<div class="inner" data-region>
        ${chip}
        <h1 class="title" data-slot="headline" data-max-lines="3"${on}>${textToHtml(c.headline)}</h1>
        ${sub}
      </div></div>`;
    return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css(look, s, width, height, o)}</style></head><body>${card}</body></html>`;
  },
};
