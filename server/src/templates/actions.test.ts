// 마무리(CTA) 카드의 행동 아이콘 줄(2026-12-09) — 마무리 글이 권하는 행동만 채운다
import { describe, expect, it } from 'vitest';
import { actionRow, actionsIn } from './base.ts';

describe('마무리 행동 아이콘', () => {
  it('글이 권하는 행동을 찾는다 — 저장 · 댓글 · 좋아요 · 공유, 없으면 저장', () => {
    expect(actionsIn('모아 써 볼 때 꺼내 보게 저장해 두세요\n궁금한 기능은 댓글로 물어봐 주세요')).toEqual(['comment', 'save']);
    expect(actionsIn('도움이 됐다면 좋아요 · 친구에게 공유')).toEqual(['like', 'share']);
    expect(actionsIn('오늘도 수고했어요')).toEqual(['save']);
  });
  it('네 아이콘을 늘 그리고, 고른 것만 채운다 · 글 칸과 겹침을 검사받는 상자(data-box)', () => {
    const h = actionRow('댓글로 알려 주세요');
    expect(h).toContain('data-box="actions"');
    expect(h.match(/<svg/g)).toHaveLength(4);
    expect(h.match(/fill="currentColor"/g)).toHaveLength(1); // 댓글만
  });
});
