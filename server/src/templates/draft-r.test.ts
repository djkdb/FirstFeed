import { describe, expect, it } from 'vitest';
import { bulletsOf } from './draft-r.ts';

describe('시안 R 불릿 나누기', () => {
  it('단락이 여럿이면 단락마다, 하나면 문장 끝에서 — 숫자 · 버전의 점은 자르지 않는다', () => {
    expect(bulletsOf('첫째 줄\n\n둘째 줄')).toEqual(['첫째 줄', '둘째 줄']);
    expect(bulletsOf('v1.5 로 바뀌었어요. 가격은 3.5배예요. 끝!')).toEqual(['v1.5 로 바뀌었어요.', '가격은 3.5배예요.', '끝!']);
    expect(bulletsOf('한 문장뿐')).toEqual(['한 문장뿐']);
  });

  it('문장 중간 줄바꿈은 잇고, 이름 · 숫자 두 줄은 한 줄로, 목록은 그대로', () => {
    expect(bulletsOf('2년 전일제 과정이고,\n50명 안팎을 뽑아요.\n\n학교와 겹치는지 보세요.')).toEqual(['2년 전일제 과정이고, 50명 안팎을 뽑아요.', '학교와 겹치는지 보세요.']);
    expect(bulletsOf('설명회\n10월 28일\n\n지원 기간\n**11월 1일~15일**')).toEqual(['설명회 10월 28일', '지원 기간 **11월 1일~15일**']);
    expect(bulletsOf('이런 프로젝트예요.\n\nkordoc\nKODA')).toEqual(['이런 프로젝트예요.', 'kordoc', 'KODA']);
  });
});
