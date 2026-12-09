// 댓글 키워드 마무리 (사용자 결정 2026-12-10 「직접 넣었을 때만」 · 레퍼런스 분석: 정보 계정 게시물의 34% 가 댓글 > 좋아요 — 「댓글에 'OO' 남기면 보내드림」).
// 약속은 계정 주인만 할 수 있어서 AI 가 쓰지 않는다: 사용자가 키워드와 보낼 것을 적으면 마무리 카드 · 캡션 마지막 줄의 문장을 **코드가** 이 두 값으로 만든다.
// 적지 않았으면 지금처럼 캡션 규칙이 「하지 않은 약속」을 막는다(publish/caption.ts COMMENT_BAIT)
import type { Db } from '../db/index.ts';
import type { ClosingContent } from '../templates/types.ts';
import { redrawClosing } from './recolor.ts';
import { ctaPrevClosing, getSet, setCta } from './store.ts';

export class CtaError extends Error {}

export interface Cta {
  keyword: string;
  offer: string;
}

/** 카드 · 캡션에 들어갈 모양으로 다듬고 검사 — 키워드는 댓글에 그대로 칠 낱말이라 짧고 따옴표 · 줄바꿈 없이 */
export function cleanCta(input: Cta): Cta {
  const keyword = input.keyword.trim().replace(/^['"‘’“”]+|['"‘’“”]+$/g, '');
  const offer = input.offer.trim().replace(/\s+/g, ' ');
  if (!keyword || keyword.length > 12 || /[\s'"‘’“”]/.test(keyword)) throw new CtaError('키워드는 띄어쓰기 · 따옴표 없이 12자 안으로 적어 주세요. 예: 페이블');
  if (!offer || offer.length > 24 || /\n/.test(offer)) throw new CtaError('보낼 것은 한 줄 24자 안으로 적어 주세요. 예: 원본 6개 + 해 볼 링크');
  return { keyword, offer };
}

export const ctaClosing = (c: Cta): ClosingContent => ({ kind: 'closing', headline: `댓글에 '${c.keyword}' 쓰면\n${c.offer}\n보내드려요`, sub: null });
export const ctaCaptionLine = (c: Cta) => `댓글에 '${c.keyword}' 남겨 주시면 ${c.offer} 보내드릴게요.`;

/**
 * 켜기(cta) · 끄기(null). 켜면 마무리 카드를 약속 문장으로 다시 그린다(처음 켤 때 원래 마무리를 남겨 둠), 끄면 원래 마무리로 되돌린다.
 * 다시 그린 마무리가 넘치면 아무것도 저장하지 않고 이유를 돌려준다
 */
export async function applyCta(db: Db, dataDir: string, setId: number, input: Cta | null): Promise<{ ok: true; cta: Cta | null } | { ok: false; problems: string[] }> {
  const set = getSet(db, setId);
  if (!set) throw new CtaError('카드 세트를 찾지 못했습니다.');
  const closing = set.cards.find((c) => c.kind === 'closing');
  if (!closing) throw new CtaError('이 세트에는 마무리 카드가 없어요.');
  const cta = input ? cleanCta(input) : null;
  const prev = ctaPrevClosing(db, setId);
  const content = cta ? ctaClosing(cta) : prev ? (JSON.parse(prev) as ClosingContent) : null;
  if (!content) {
    setCta(db, setId, null, null); // 켠 적이 없다 — 끌 것도 없다
    return { ok: true, cta: null };
  }
  const r = await redrawClosing(db, dataDir, setId, undefined, content);
  if (!r.ok || !r.png) return { ok: false, problems: [...r.shorten.map((x) => x.message), ...r.problems.map((x) => x.message)].slice(0, 3) };
  setCta(db, setId, cta, cta ? (prev ?? JSON.stringify(closing.content)) : null);
  return { ok: true, cta };
}
