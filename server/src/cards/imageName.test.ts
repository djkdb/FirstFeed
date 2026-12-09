// 사용자 시뮬레이션(2026-11-09)에서 찾은 것: 「4번 카드」 아래 card-03 이름 · 캐릭터 이름만 부르는 프롬프트
import { describe, expect, it } from 'vitest';
import { cardBackgroundName, cardImageName, withCharacter, withPalette } from './imageName.ts';

describe('카드 그림 이름 · 캐릭터 고정 설명', () => {
  it('파일 이름 번호를 화면 카드 번호(idx + 1)로 맞추고 뒤 이름은 남긴다', () => {
    expect(cardImageName(3, 'card-03-sixteen-clicks.png')).toBe('card-04-sixteen-clicks.png');
    expect(cardImageName(1, 'morning-drip.png')).toBe('card-02-morning-drip.png');
    expect(cardImageName(0, 'card-1.png')).toBe('card-01.png');
  });
  it('계정 캐릭터가 있으면 고정 설명을 앞에, 없으면 그대로', () => {
    expect(withCharacter('Flat illustration of Puff ...', { name: 'Puff', dna: 'a little ghost.' })).toBe('Puff: a little ghost. Flat illustration of Puff ...');
    expect(withCharacter('x', null)).toBe('x');
  });
  it('이름을 부르지 않는 프롬프트엔 붙이지 않는다 — 카드뉴스 캐릭터는 표지 · 마무리 배경에만(2026-12-09)', () => {
    expect(withCharacter('Flat illustration of a notebook, no text', { name: 'Puff', dna: 'a little ghost.' })).toBe('Flat illustration of a notebook, no text');
    expect(withCharacter('Puffy clouds', { name: 'Puff', dna: 'a little ghost.' })).toBe('Puffy clouds');
    expect(cardBackgroundName(0, 'cover')).toBe('card-01-cover-bg.png');
    expect(cardBackgroundName(6, 'closing')).toBe('card-07-closing-bg.png');
  });
});

describe('그림 프롬프트에 고른 팔레트 색 붙이기(2026-12-09)', () => {
  const colors = { primary: '#1F6F5C', secondary: '#A8D5C2', accent: '#FF8A3D', background: '#F7F5EF', text: '#1E2A28' };
  it('색이 없는 프롬프트엔 끝에 팔레트를 붙인다 — 마침표 · 빈칸은 하나로', () => {
    expect(withPalette('Flat minimal illustration of a notebook, no text, 1:1, 1080x1080. ', colors)).toBe(
      'Flat minimal illustration of a notebook, no text, 1:1, 1080x1080. Use only this brand color palette: background #F7F5EF, main #1F6F5C, light #A8D5C2, accent #FF8A3D, dark details #1E2A28.',
    );
  });
  it('이미 색 코드가 든 프롬프트 · 팔레트를 아직 안 골랐으면 그대로', () => {
    expect(withPalette('a cat in #2F5BEA hoodie', colors)).toBe('a cat in #2F5BEA hoodie');
    expect(withPalette('a notebook', null)).toBe('a notebook');
  });
});
