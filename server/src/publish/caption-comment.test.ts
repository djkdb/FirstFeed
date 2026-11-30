// 캡션 댓글 유도 줄 규칙(FR-MK-7 · caption_min v2) — 마지막 줄은 물음표로 끝나는 질문 하나 · 하지 않은 약속 없음
import { describe, expect, it } from 'vitest';
import { commentPromptIssues } from './caption.ts';

const codes = (lines: string[]) => commentPromptIssues(lines).map((i) => `${i.where}:${i.code}`);

describe('댓글 유도 줄', () => {
  it('물음표로 끝나는 질문 하나면 통과', () => {
    expect(codes(['1단계 …', '여러분은 강점 칸에 어떤 숫자를 넣어 봤어요?'])).toEqual([]);
    expect(codes(['지금 가장 막히는 문항은 뭐예요？'])).toEqual([]);
  });
  it('질문이 없거나 둘이면 걸린다 — 마지막 줄 자리로 알린다', () => {
    expect(codes(['1단계 …', '숫자 하나부터 적어 보세요 👀'])).toEqual(['lines.1:comment_question_missing']);
    expect(codes(['어떤 숫자를 넣어 봤어요? 저는 214장이었는데요?'])).toEqual(['lines.0:comment_question_many']);
  });
  it('하지 않은 약속(자료 · DM 미끼)은 질문이어도 걸린다', () => {
    expect(codes(['댓글 남기면 양식 보내 드려요, 받아 볼래요?'])).toEqual(['lines.0:comment_bait']);
    expect(codes(['DM 주시면 첨삭해 드릴게요, 어때요?'])).toEqual(['lines.0:comment_bait']);
    // 「드려요」가 들어간 정중한 질문도 막힌다 — 미끼를 놓치는 것보다 낫다(재작성 한 번)
    expect(codes(['궁금한 점 남겨 주시면 다음 글로 정리해 드려요?'])).toEqual(['lines.0:comment_bait']);
  });
});
