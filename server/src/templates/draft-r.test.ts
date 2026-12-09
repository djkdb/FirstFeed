import { describe, expect, it } from 'vitest';
import { bulletsOf } from './draft-r.ts';

describe('시안 R 불릿 나누기', () => {
  it('단락이 여럿이면 단락마다, 하나면 문장 끝에서 — 숫자 · 버전의 점은 자르지 않는다', () => {
    expect(bulletsOf('첫째 줄\n\n둘째 줄')).toEqual(['첫째 줄', '둘째 줄']);
    expect(bulletsOf('v1.5 로 바뀌었어요. 가격은 3.5배예요. 끝!')).toEqual(['v1.5 로 바뀌었어요.', '가격은 3.5배예요.', '끝!']);
    expect(bulletsOf('한 문장뿐')).toEqual(['한 문장뿐']);
  });
});
