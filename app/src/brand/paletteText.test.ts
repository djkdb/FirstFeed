import { describe, expect, it } from 'vitest';
import { contrast, parseHex, parsePaste } from './paletteText.ts';

describe('팔레트 색 코드 입력', () => {
  it('# 없이 · 소문자 · 세 자리도 #RRGGBB 로 맞춘다', () => {
    expect(parseHex('0e1116')).toBe('#0E1116');
    expect(parseHex(' #10b981 ')).toBe('#10B981');
    expect(parseHex('#abc')).toBe('#AABBCC');
    expect(parseHex('파랑')).toBeNull();
    expect(parseHex('#12345')).toBeNull();
  });

  it('역할 이름이 없으면 주색 · 보조색 · 강조색 · 배경 · 글자 순서로', () => {
    expect(parsePaste('#007EEC, #699EFE, #A7C2FE, #0E1116, #F2F3F5')).toEqual({
      primary: '#007EEC',
      secondary: '#699EFE',
      accent: '#A7C2FE',
      background: '#0E1116',
      text: '#F2F3F5',
    });
  });

  it('줄에 역할 이름이 있으면 그 칸에 넣고, 없는 칸은 비워 둔다', () => {
    expect(parsePaste('배경: #ffffff\n글자 #111111\n주색 = 007eec')).toEqual({ background: '#FFFFFF', text: '#111111', primary: '#007EEC' });
  });

  it('# 없는 세 자리는 역할 이름이 있는 줄에서만 색으로 읽는다', () => {
    expect(parsePaste('글자 222')).toEqual({ text: '#222222' });
    expect(parsePaste('카드 123장')).toEqual({});
  });

  it('명암비는 흰 바탕 검정 글자가 21:1', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  });
});
