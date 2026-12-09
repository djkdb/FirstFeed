import { describe, expect, it } from 'vitest';
import { commentPromptIssues, noBaitIssues } from '../publish/caption.ts';
import { cleanCta, ctaCaptionLine, ctaClosing } from './cta.ts';
import { sourceLabel } from './source-label.ts';

describe('댓글 키워드 마무리 (결정 2026-12-10)', () => {
  it('키워드는 따옴표를 벗기고, 띄어쓰기 · 긴 키워드 · 빈 보낼 것은 거절한다', () => {
    expect(cleanCta({ keyword: " '페이블' ", offer: '  원본 6개 +  해 볼 링크 ' })).toEqual({ keyword: '페이블', offer: '원본 6개 + 해 볼 링크' });
    expect(() => cleanCta({ keyword: '두 낱말', offer: '원본' })).toThrow(/띄어쓰기/);
    expect(() => cleanCta({ keyword: '가'.repeat(13), offer: '원본' })).toThrow(/12자/);
    expect(() => cleanCta({ keyword: '페이블', offer: ' ' })).toThrow(/24자/);
  });
  it('마무리 · 캡션 문장은 두 값으로 코드가 만든다 — 사용자가 적지 않은 말을 더하지 않는다', () => {
    const c = { keyword: '페이블', offer: '원본 6개' };
    expect(ctaClosing(c)).toEqual({ kind: 'closing', headline: "댓글에 '페이블' 쓰면\n원본 6개\n보내드려요", sub: null });
    expect(ctaCaptionLine(c)).toBe("댓글에 '페이블' 남겨 주시면 원본 6개 보내드릴게요.");
  });
  it('켠 세트의 AI 캡션: 질문 규칙 대신 어느 줄에도 약속이 없어야 한다 · 끈 세트는 지금처럼 질문 + 약속 금지', () => {
    expect(noBaitIssues(['첫 줄', '써 보신 분 있나요?'])).toEqual([]);
    expect(noBaitIssues(['댓글 남기면 보내 드려요', '끝'])).toHaveLength(1);
    expect(commentPromptIssues(['첫 줄', '댓글 남기면 보내 드려요?']).map((i) => i.code)).toContain('comment_bait');
  });
});

describe('출처 상자 글 (시안 R)', () => {
  it('소재 원문의 첫 주소 도메인, 없으면 첫 @아이디, 둘 다 없으면 null', () => {
    expect(sourceLabel('발표 글 https://www.Example.com/news/1 참고. @someone 도 말함')).toBe('example.com');
    expect(sourceLabel('X 에서 @felix.dev. 가 올린 글')).toBe('@felix.dev');
    expect(sourceLabel(`메일 ${['me', 'example.com'].join('@')} 으로`)).toBeNull();
    expect(sourceLabel('출처 없는 글')).toBeNull();
    expect(sourceLabel('내 글\n\n@my_id ・ 시리즈', 'my_id')).toBeNull(); // 내 서명은 출처가 아니다
  });
});
