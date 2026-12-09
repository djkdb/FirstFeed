// 그림 스타일 표(2026-12-09): 모든 스타일 구절이 그림 규칙(사진 말 · 화가 이름)에 걸리지 않고, 붙이는 순서가 맞는지
import { describe, expect, it } from 'vitest';
import { withPalette } from '../cards/imageName.ts';
import { ART_STYLES, darkOf, withStyle } from './artStyle.ts';
import { imagePromptIssues } from './visual.ts';

const palette = { primary: '#2F5BEA', secondary: '#8FB3FF', accent: '#FFC845', background: '#F7F9FF', text: '#1A1F36' };

describe('그림 스타일', () => {
  it('id 가 겹치지 않고, 구절에 팔레트 색만 쓴다', () => {
    expect(new Set(ART_STYLES.map((s) => s.id)).size).toBe(ART_STYLES.length);
    for (const s of ART_STYLES) {
      const text = `${s.en(palette)} ${s.bg(palette)}`;
      for (const hex of text.match(/#[0-9a-f]{6}/gi) ?? []) expect(Object.values(palette), s.id).toContain(hex);
    }
  });
  it('어느 스타일을 붙여도 그림 프롬프트 규칙(그림체 사람 · 사진 말 · 실존 인물 이름)을 통과한다', () => {
    const card = 'Flat illustration of a student at a desk with a laptop, 1:1, no text.';
    for (const s of ART_STYLES) {
      const codes = imagePromptIssues('x', { prompt: withStyle(card, s.id, palette), filename: 'a.png' }, [], 'illustrated').map((i) => i.code);
      expect(codes, s.id).toEqual([]);
    }
  });
  it('스타일은 앞에, 팔레트는 뒤에 — 팔레트를 먼저 붙여야 스타일 속 색 코드 때문에 팔레트가 빠지지 않는다', () => {
    const base = 'A small cloud mascot, 1:1, 1080x1080, no text.';
    const out = withStyle(withPalette(base, palette), 'neon3d', palette);
    expect(out.startsWith('Art style')).toBe(true);
    expect(out).toContain('Use only this brand color palette');
    expect(withPalette(withStyle(base, 'neon3d', palette), palette)).not.toContain('Use only this brand color palette'); // 반대 순서면 빠진다
    expect(withStyle(base, null, palette)).toBe(base);
    expect(withStyle(base, 'neon3d', null)).toBe(base);
  });
  it('어두운 칸은 글자색 · 바탕색 중 더 어두운 쪽(어두운 바탕 팔레트도)', () => {
    expect(darkOf(palette)).toBe('#1A1F36');
    expect(darkOf({ ...palette, background: '#0b1220', text: '#e2e8f0' })).toBe('#0b1220');
  });
});
