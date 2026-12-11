// 주제로 자동 릴스(2026-12-11): 문장 ↔ 사실 짝짓기 · 출처 화면에서 찾을 조각 · 얼굴 없는 정보 릴스 틀(모션 규칙 통과)
import { describe, expect, it } from 'vitest';
import { getSetting } from '../config.ts';
import { matchFacts, tokensOf } from './auto.ts';
import { emphasisWord, facelessTimeline } from './faceless.ts';
import { checkMotion } from './motionCheck.ts';
import { newReelDoc, type Palette } from './model.ts';
import type { ScriptSentence } from './scriptTimeline.ts';
import { shotNeedles, shotTokens } from './sourceShot.ts';

const palette: Palette = { primary: '#2F6BFF', secondary: '#1B2440', accent: '#8FB0FF', background: '#0b1220', text: '#e2e8f0' };
const guide = { x: 0, y: 240, w: 1080, h: 1440 };
const facts = [
  { text: 'Claude Code 는 터미널에서 코드를 고치는 도구다.', snippet: 'Claude Code is an agentic coding tool that lives in your terminal.', title: 'Claude Code overview' },
  { text: '새 판은 한 번에 최대 10개의 작업을 동시에 돌린다.', snippet: 'run up to 10 tasks in parallel', title: 'Release notes' },
];
const script: ScriptSentence[] = [
  { say: 'Claude Code, 아직 채팅으로만 써요?', on_screen: '아직 채팅만?', beat: 'hook', shot: '채팅창' },
  { say: '복사해서 붙이느라 시간이 다 가요.', on_screen: null, beat: 'tension', shot: '복붙하는 손' },
  { say: 'Claude Code 는 터미널에서 바로 코드를 고쳐요.', on_screen: '터미널에서 바로', beat: 'point', shot: '터미널' },
  { say: '작업은 10개까지 동시에 돌릴 수 있어요.', on_screen: '동시에 10개', beat: 'point', shot: '작업 목록' },
  { say: '오늘 터미널에서 한 번 켜 보세요.', on_screen: null, beat: 'action', shot: '터미널 켜기' },
];

describe('문장 ↔ 사실 짝짓기', () => {
  it('낱말: 숫자는 쉼표를 지우고, 영문은 소문자, 한글은 두 글자 이상', () => {
    expect([...tokensOf('팔로워 1,500명 Claude Code 가')]).toEqual(['팔로워', '1500', 'claude', 'code']);
  });
  it('겹침이 가장 큰 사실 하나, 훅 · 마지막 문장은 출처 화면을 쓰지 않는다', () => {
    expect(matchFacts(script, facts, 2)).toEqual([null, null, 0, 1, null]);
  });
  it('주제 낱말 · 사실 절반 이상에 든 낱말만 겹치면 짝짓지 않는다(다른 기능 화면이 붙지 않게)', () => {
    const many = [
      { text: 'Claude Code 에 세션 간 메시징이 생겼다', snippet: 'Claude Code sessions can message each other', title: 'whats-new' },
      { text: 'Claude Code 의 /usage 는 한도를 쓰는 요소를 보여 준다', snippet: 'Claude Code /usage breaks down plan limits', title: 'whats-new' },
      { text: 'Claude Code 에 /cd 명령이 생겼다', snippet: 'Claude Code /cd moves the session', title: 'whats-new' },
    ];
    const s: ScriptSentence[] = [
      script[0]!,
      { say: 'Claude Code 를 켜 보세요.', on_screen: null, beat: 'point', shot: '' },
      { say: 'Claude Code 에서 /usage 로 한도를 봐요.', on_screen: '/usage', beat: 'point', shot: '' },
      script[4]!,
    ];
    expect(matchFacts(s, many, 2, 'Claude Code 새 기능')).toEqual([null, null, 1, null]);
  });
  it('겹침이 기준보다 적으면 짝짓지 않는다', () => {
    expect(matchFacts(script, facts, 5)).toEqual([null, null, null, null, null]);
  });
});

describe('출처 화면에서 찾을 조각', () => {
  it('요약을 「…」 · 문장 끝에서 잘라 긴 것부터, 12자 미만은 뺀다', () => {
    expect(shotNeedles('Claude Code is an agentic coding tool. It lives in your terminal... and so on')).toEqual(['Claude Code is an agentic coding tool.', 'It lives in your terminal']);
    expect(shotNeedles('짧다 … 짧아')).toEqual([]);
    // 풀어 쓴 요약에서 찾을 낱말 — 흔한 낱말(added · week · which)은 빼고, 숫자는 쉼표를 지우고, 한글은 끝 조사 한 글자를 뗀다
    expect(shotTokens('Week 24 added fallbackModel, which configures up to three fallback models tried in order.')).toEqual(['24', 'fallbackmodel', 'configures', 'three', 'fallback', 'models', 'tried', 'order']);
    expect(shotTokens('/usage 개선: 1,500 사용자를')).toEqual(['/usage', '1500', '개선', '사용자']);
  });
});

describe('얼굴 없는 정보 릴스 틀', () => {
  it('강조할 낱말은 숫자(단위 포함) 먼저, 없으면 영문 이름', () => {
    expect(emphasisWord('동시에 10개')).toBe('10개');
    expect(emphasisWord('Claude Code 켜기')).toBe('Claude');
    expect(emphasisWord('아직 채팅만?')).toBeNull();
  });
  it('문장마다 장면 · 출처 화면 장면은 사진 + 확대 + 출처 글자, 나머지는 어두운 바탕 · 진행 막대 · 모션 규칙 통과', () => {
    const r = facelessTimeline(newReelDoc('자동'), script, { totalSeconds: 20, shots: [{ sentence: 3, src: '/api/reels/1/media/a.png', host: 'docs.example.com' }] });
    expect(r.doc.scenes).toHaveLength(5);
    expect(r.doc.scenes[3]).toMatchObject({ media: { src: '/api/reels/1/media/a.png', kind: 'image' }, camera: 'zoom-in' });
    expect(r.doc.scenes.filter((s) => s.media === null).every((s) => s.bg?.kind === 'themed')).toBe(true);
    expect(r.doc.progress).toBe('accent');
    expect(r.doc.layout).toBe('full');
    const credit = r.doc.texts.find((t) => t.text === '출처 · docs.example.com')!;
    expect([credit.start, credit.duration]).toEqual([r.doc.scenes[3]!.start, r.doc.scenes[3]!.duration]);
    // 숫자가 든 제목은 그 숫자를 강조 — 출처 화면(사진) 위라 색 대신 형광펜(모션 규칙 emphasis_unknown_bg)
    expect(r.doc.texts.find((t) => t.text === '동시에 10개')!.motion?.emphasis).toEqual([{ word: '10개', style: 'highlight' }]);
    const plain = facelessTimeline(newReelDoc('자동'), script, { totalSeconds: 20, shots: [] });
    expect(plain.doc.texts.find((t) => t.text === '동시에 10개')!.motion?.emphasis).toEqual([{ word: '10개', style: 'color' }]);
    expect(checkMotion(r.doc, palette, guide, getSetting(null, 'reels.motion')).filter((x) => x.level === 'error')).toEqual([]);
  });
  it('장면 지시가 없는 대본(v1)도 문장마다 장면을 깐다', () => {
    const v1 = script.map(({ say, on_screen }) => ({ say, on_screen }));
    const r = facelessTimeline(newReelDoc('자동'), v1, { totalSeconds: 20, shots: [] });
    expect(r.doc.scenes).toHaveLength(5);
  });
});
