// 대본 → 편집 화면(2026-12-09): 자막 · 큰 제목 · (v2) 문장마다 장면, 영상이 든 장면은 건드리지 않음
import { describe, expect, it } from 'vitest';
import { getSetting } from '../config.ts';
import { checkMotion } from './motionCheck.ts';
import { LAYOUTS } from './layouts.ts';
import { FPS, newReelDoc, STYLE_PRESETS, type Palette, type ReelDoc } from './model.ts';
import { scriptToTimeline, type ScriptSentence } from './scriptTimeline.ts';

const palette: Palette = { primary: '#10b981', secondary: '#1e293b', accent: '#fde047', background: '#0b1220', text: '#e2e8f0' };
const guide = { x: 0, y: 240, w: 1080, h: 1440 };
const v2: ScriptSentence[] = [
  { say: '영수증 214장이 서류를 붙였어요.', on_screen: '영수증 214장', beat: 'hook', shot: '영수증 뭉치를 펼친 손' },
  { say: '강점 칸에 성실하다고만 쓰면 아무도 안 믿어요.', on_screen: null, beat: 'tension', shot: '빈 지원서 강점 칸' },
  { say: '정산은 12번, 늦은 정산은 0번이었어요.', on_screen: '정산 12번 · 지각 0번', beat: 'point', shot: '정산 표에 0 동그라미' },
  { say: '셀 수 있는 걸 찾으면 그게 강점이에요.', on_screen: null, beat: 'point', shot: '장부를 넘기는 손' },
  { say: '여러분 강점 칸에는 어떤 숫자가 들어가요?', on_screen: null, beat: 'action', shot: '강점 칸에 숫자를 적는 손' },
];

describe('대본 → 편집 화면', () => {
  it('v2: 문장마다 장면 하나(이름 = 비트 · 장면 지시), 시간은 자막과 같고 카메라가 문장마다 바뀐다', () => {
    const r = scriptToTimeline(newReelDoc('시험'), v2, { totalSeconds: 20 });
    expect(r.scenesLaid).toBe(true);
    expect(r.doc.scenes.map((s) => s.name)).toEqual(['1. 훅 · 영수증 뭉치를 펼친 손', '2. 문제 · 빈 지원서 강점 칸', '3. 핵심 · 정산 표에 0 동그라미', '4. 핵심 · 장부를 넘기는 손', '5. 할 일 · 강점 칸에 숫자를 적는 손']);
    // 훅 문장은 큰 제목만(아래 테스트) — 자막은 둘째 문장부터, 장면 시간은 그 문장의 자막 · 제목과 같다
    const subs = r.doc.texts.filter((t) => t.subtitle);
    expect(subs).toHaveLength(4);
    const hook = r.doc.texts.find((t) => !t.subtitle && t.start === 0)!;
    [hook, ...subs].forEach((t, i) => expect([r.doc.scenes[i]!.start, r.doc.scenes[i]!.duration]).toEqual([t.start, t.duration]));
    for (let i = 1; i < r.doc.scenes.length; i++) expect(r.doc.scenes[i]!.camera).not.toBe(r.doc.scenes[i - 1]!.camera);
    // 비트가 바뀌는 곳만 넘김 효과, 같은 비트(핵심 → 핵심)는 컷
    expect(r.doc.scenes.map((s) => s.transition ?? 'cut')).toEqual(['cut', 'slide-up', 'slide-up', 'cut', 'slide-up']);
    expect(r.frames).toBe(20 * FPS);
  });
  it('훅 제목은 첫 프레임부터(등장 없음), 나머지 제목은 솟음 — 모션 규칙을 통과한다', () => {
    const r = scriptToTimeline(newReelDoc('시험'), v2, { totalSeconds: 20 });
    const titles = r.doc.texts.filter((t) => !t.subtitle);
    expect(titles.map((t) => [t.text, t.motion?.enter])).toEqual([['영수증 214장', 'none'], ['정산 12번 · 지각 0번', 'rise']]);
    expect(r.replacedTitles).toBe(1); // 새 릴스의 「첫 1초에 결과부터」
    expect(checkMotion(r.doc, palette, guide, getSetting(null, 'reels.motion')).filter((x) => x.level === 'error')).toEqual([]);
  });
  it('훅 문장: 첫 화면에는 큰 제목 하나만 — 같은 뜻의 자막을 빼고 제목을 비운 자막 자리(아래쪽 가운데)로 (2026-12-09 전체 평가)', () => {
    const r = scriptToTimeline(newReelDoc('시험'), v2, { totalSeconds: 20 });
    const atStart = r.doc.texts.filter((t) => t.start === 0);
    expect(atStart.map((t) => [t.text, t.subtitle])).toEqual([['영수증 214장', false]]);
    expect(atStart[0]!.style.y).toBe(LAYOUTS.full.hook.y);
    // 둘째 이후 제목은 원래 자리(위쪽) — 그 아래 자막과 겹치지 않게
    expect(r.doc.texts.find((t) => t.text === '정산 12번 · 지각 0번')!.style.y).toBe(STYLE_PRESETS.title.style.y);
    // 훅에 화면 글자가 없으면 자막을 그대로 둔다(첫 화면이 비지 않게)
    const plain = scriptToTimeline(newReelDoc('시험'), v2.map((x, i) => (i === 0 ? { ...x, on_screen: null } : x)), { totalSeconds: 20 });
    expect(plain.doc.texts.filter((t) => t.subtitle)).toHaveLength(5);
  });
  it('v1(장면 지시 없음)은 장면을 그대로 둔다 — 자막 · 제목만', () => {
    const base = newReelDoc('시험');
    const r = scriptToTimeline(base, v2.map(({ say, on_screen }) => ({ say, on_screen })), { totalSeconds: 20 });
    expect(r.scenesLaid).toBe(false);
    expect(r.doc.scenes).toBe(base.scenes);
    expect(r.doc.memo).toBe('');
  });
  it('영상 · 사진을 넣은 장면이 있으면 장면은 건드리지 않고 지시를 메모로', () => {
    const base: ReelDoc = { ...newReelDoc('시험'), memo: '내 메모' };
    base.scenes[0] = { ...base.scenes[0]!, media: { src: '/x.mp4', kind: 'video', trim: 0 } };
    const r = scriptToTimeline(base, v2, { totalSeconds: 20 });
    expect(r.scenesLaid).toBe(false);
    expect(r.doc.scenes).toBe(base.scenes);
    expect(r.doc.memo).toContain('내 메모');
    expect(r.doc.memo).toContain('3. 핵심 · 정산 표에 0 동그라미 — 정산은 12번');
  });
  it('목소리로 읽었으면 문장마다 실제 소리 시간 + 쉼', () => {
    const timing = v2.map((_, i) => ({ start: i * 100, duration: 80 }));
    const r = scriptToTimeline(newReelDoc('시험'), v2, { totalSeconds: 0, timing, gapFrames: 20 });
    expect(r.doc.scenes.map((s) => [s.start, s.duration])).toEqual([[0, 100], [100, 100], [200, 100], [300, 100], [400, 80]]);
    expect(r.frames).toBe(480);
  });
});
