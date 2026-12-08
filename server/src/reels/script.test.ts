// 릴스 대본(FR-MK-4 · 2026-11-30) — 훅 원형 · 숫자 원형은 소재에 숫자가 있을 때만 · 첫 문장 = 고른 훅 · 길이 추정 · 근거 · 편집 화면에 넣을 결과
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { getSetting, setSetting } from '../config.ts';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider } from '../ai/testing/fake-provider.ts';
import { openDb } from '../db/index.ts';
import { text } from '../identity/model.ts';
import { createSession, saveProfileVersion } from '../identity/store.ts';
import { clockLikeIssues, estimateSeconds, generateScript, hookRules, normalizeScript, scriptContext, scriptRules, scriptSettings, spokenChars, structureIssues, type HookOut, type ScriptOut } from './script.ts';

const H = { 'content-type': 'application/json', host: '127.0.0.1:4317' };
// AI 생성 가상 소재
const SRC = '동아리 회계 1년 동안 영수증 214장을 정리했고 정산은 12번, 늦은 정산은 0번이었다. 강점 칸에 이 숫자를 넣었더니 서류에 붙었다.';

function setup(steps: Array<{ structured: unknown }> = []) {
  const db = openDb(':memory:');
  saveProfileVersion(
    db,
    1,
    { accountLine: '지원서 막힌 후배에게', accountLineOrigin: 'interview', audience: '대학생', audienceOrigin: 'interview', pillars: [], dropped: [], voiceRules: [text('존댓말로 짧게', 'interview')], avoid: [], unknown: [], presence: null },
    { reason: 'interview', sessionId: createSession(db, 1, {}), basedOn: null, jobId: null, activate: true },
  );
  // 이 파일의 가짜 대본은 비트 · 장면이 없는 v1 모양 — 판과 상관없는 동작을 보는 테스트라 v1 로 고정한다(v2 는 따로 켜서 본다)
  setSetting(db, 'prompts.activeVersions', { ...getSetting(db, 'prompts.activeVersions'), reel_hooks: 'v1', reel_script: 'v1' });
  const provider = new FakeProvider(steps);
  return { db, provider, ai: new AiService({ db, provider }) };
}

const hooks = (): HookOut => ({
  hooks: [
    { type: 'question', say: '강점 칸에 뭐라고 쓰세요?', on_screen: '강점 칸, 뭐라고?', first_scene: '빈 지원서 강점 칸' },
    { type: 'number', say: '영수증 214장이 서류를 붙였어요.', on_screen: '영수증 214장', first_scene: '영수증 뭉치를 펼친 손' },
    { type: 'twist', say: '성실함은 강점이 아니에요.', on_screen: '성실함 ≠ 강점', first_scene: '지운 문장' },
  ],
});
const script = (say0 = '영수증 214장이 서류를 붙였어요.'): ScriptOut => ({
  sentences: [
    { say: say0, on_screen: '영수증 214장' },
    { say: '동아리 회계를 1년 동안 맡으면서 영수증을 하나도 안 밀렸어요.', on_screen: null },
    { say: '정산은 12번, 늦은 정산은 0번이었어요.', on_screen: '정산 12번 · 지각 0번' },
    { say: '그냥 성실하다고 쓰지 말고 이 숫자를 강점 칸에 넣어 보세요.', on_screen: null },
    { say: '여러분 강점 칸에는 어떤 숫자를 넣을 수 있어요?', on_screen: null },
  ],
  cover: '영수증 214장이\n서류를 붙였다',
  glosses: [],
});

describe('훅 후보 규칙', () => {
  it('원형이 겹치거나, 소재에 숫자가 없는데 숫자 원형이면 걸린다', () => {
    const { db } = setup();
    const s = scriptSettings(db);
    const codes = (src: string, d: HookOut) => hookRules(scriptContext(db, 1, { source: src, setId: null }), s).flatMap((r) => r(d)).map((i) => `${i.where}:${i.code}`);
    expect(codes(SRC, hooks())).toEqual([]);
    const noNum = '강점 칸에 성실하다고만 쓰면 아무도 믿지 않는다. 활동 하나를 골라 셀 수 있는 것을 찾아라.';
    const d = hooks();
    d.hooks = [d.hooks[0]!, { ...d.hooks[0]!, say: '강점 칸 막히죠?' }, { type: 'number', say: '셀 수 있는 걸 찾아요.', on_screen: '세어 보기', first_scene: '손' }];
    expect(codes(noNum, d)).toEqual(['hooks.2.type:number_hook_without_number', 'hooks.1.type:hook_type_repeated']);
  });
  it('훅의 지어낸 숫자는 걸린다', () => {
    const { db } = setup();
    const d = hooks();
    d.hooks[1]!.say = '영수증 300장이 서류를 붙였어요.';
    const issues = hookRules(scriptContext(db, 1, { source: SRC, setId: null }), scriptSettings(db)).flatMap((r) => r(d));
    expect(issues.map((i) => i.code)).toContain('number_not_in_source');
  });
});

describe('대본 규칙', () => {
  it('통과하는 대본: 첫 문장 = 고른 훅, 15~30초, 근거 있는 숫자만', () => {
    const { db } = setup();
    const s = scriptSettings(db);
    const sec = estimateSeconds(script().sentences.map((x) => x.say), s.charsPerSec);
    expect(sec).toBeGreaterThan(s.minSeconds);
    expect(sec).toBeLessThan(s.maxSeconds);
    const issues = scriptRules(scriptContext(db, 1, { source: SRC, setId: null }), s, hooks().hooks[1]!).flatMap((r) => r(script()));
    expect(issues).toEqual([]);
  });
  it('고른 훅을 바꾸면 · 너무 짧으면 · 지어낸 숫자면 걸린다', () => {
    const { db } = setup();
    const s = scriptSettings(db);
    const short: ScriptOut = { ...script('다른 첫 문장이에요.'), sentences: [{ say: '다른 첫 문장이에요.', on_screen: null }, { say: '영수증이 500장이에요.', on_screen: null }] };
    const codes = scriptRules(scriptContext(db, 1, { source: SRC, setId: null }), s, hooks().hooks[1]!).flatMap((r) => r(short)).map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(['hook_changed', 'sentence_count', 'duration_out_of_range', 'number_not_in_source']));
  });
  it('시각 · 걸린 시간을 붙여 「1시 40분」처럼 쓰면 걸린다 — 소재에 같은 시각이 있으면 통과(측정 2026-12-01)', () => {
    const { db } = setup();
    const c = scriptContext(db, 1, { source: '주말 오후 1시에는 40분을 기다렸다. 막차는 11시 30분이다.', setId: null });
    expect(clockLikeIssues(c, 'cover', '온실 베이커리\n주말 1시 40분\n갈 만할까?').map((i) => i.code)).toEqual(['reads_as_clock']);
    expect(clockLikeIssues(c, 'cover', '주말 1시40분 대기')).toHaveLength(1);
    expect(clockLikeIssues(c, 'cover', '주말 1시 · 40분 대기')).toEqual([]);
    expect(clockLikeIssues(c, 'sentences.0.say', '막차는 11시 30분이에요.')).toEqual([]);
  });
  it('비트 · 장면(대본 v2): 훅 → 긴장 → 핵심 → 결과 → 행동, 첫 핵심은 일찍, 장면은 문장마다 다르게 — v1(비트 없음)엔 걸지 않는다', () => {
    const { db } = setup();
    const s = scriptSettings(db);
    const beats = ['hook', 'tension', 'point', 'point', 'action'] as const;
    const shots = ['영수증 뭉치를 펼친 손', '빈 지원서 강점 칸', '회계 장부 한 장', '정산 표에 0 동그라미', '강점 칸에 숫자를 적는 손'];
    const v2 = (): ScriptOut => ({ ...script(), sentences: script().sentences.map((x, i) => ({ ...x, beat: beats[i], shot: shots[i] })) });
    expect(structureIssues(script(), s)).toEqual([]);
    expect(structureIssues(v2(), s)).toEqual([]);
    expect(scriptRules(scriptContext(db, 1, { source: SRC, setId: null }), s, hooks().hooks[1]!).flatMap((r) => r(v2()))).toEqual([]);
    const codes = (f: (d: ScriptOut) => void) => { const d = v2(); f(d); return structureIssues(d, s).map((i) => `${i.where}:${i.code}`); };
    expect(codes((d) => (d.sentences[0]!.beat = 'point'))).toContain('sentences.0.beat:beat_first_not_hook');
    expect(codes((d) => (d.sentences[3]!.beat = 'tension'))).toContain('sentences.3.beat:beat_order');
    expect(codes((d) => (d.sentences[4]!.beat = 'payoff'))).toContain('sentences.4.beat:beat_last_not_action');
    expect(codes((d) => (d.sentences[3]!.beat = 'payoff'))).toContain('sentences:beat_too_few_points');
    expect(codes((d) => (d.sentences[2]!.shot = d.sentences[1]!.shot))).toContain('sentences.2.shot:shot_repeated');
    expect(codes((d) => (d.sentences[2]!.shot = ''))).toContain('sentences.2.shot:shot_missing');
    expect(codes((d) => delete d.sentences[1]!.beat)).toContain('sentences.1.beat:beat_missing');
    // 첫 핵심이 늦다: 긴 긴장 문장 둘
    expect(codes((d) => { d.sentences[1]!.say = '동아리 회계를 1년 동안 맡으면서 영수증을 하나도 안 밀렸어요 정말로요.'; d.sentences[2] = { ...d.sentences[2]!, beat: 'tension', say: '정산은 12번, 늦은 정산은 0번이었는데 아무도 몰랐어요.' }; d.sentences[3]!.beat = 'point'; })).toEqual(
      expect.arrayContaining(['sentences.3:point_too_late', 'sentences:beat_too_few_points']),
    );
  });
  it('읽는 글자는 공백 · 문장부호 · 이모지를 빼고 센다', () => {
    expect(spokenChars('안녕, 하세요! 👀')).toBe(5);
  });
});

describe('API', () => {
  it('훅 → 대본 작업, 숫자 원형이 걸려도 나머지 두 개 이상이면 다시 쓰지 않고 그 후보만 뺀다', async () => {
    const bad = hooks();
    bad.hooks[1]!.say = '영수증 300장이 서류를 붙였어요.';
    const { db, ai, provider } = setup([{ structured: bad }, { structured: script() }, { structured: { issues: [] } }]);
    const app = createApp({ db, ai });
    const poll = async (jobId: string) => {
      for (let i = 0; i < 50; i++) {
        const s = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as { phase: string; result: Record<string, unknown> };
        if (s.phase !== 'running') return s;
        await new Promise((r) => setTimeout(r, 20));
      }
      throw new Error('끝나지 않음');
    };
    expect((await app.request('/api/reels/script/hooks', { method: 'POST', headers: H, body: JSON.stringify({ source: '짧음', setId: null }) })).status).toBe(400); // 짧은 소재는 AI 를 부르기 전에 거절
    const h = (await (await app.request('/api/reels/script/hooks', { method: 'POST', headers: H, body: JSON.stringify({ source: SRC, setId: null }) })).json()) as { jobId: string };
    const hr = await poll(h.jobId);
    expect((hr.result.hooks as unknown[]).length).toBe(2);
    expect(provider.calls).toHaveLength(1);
    const w = (await (await app.request('/api/reels/script/write', { method: 'POST', headers: H, body: JSON.stringify({ source: SRC, setId: null, hook: hooks().hooks[1] }) })).json()) as { jobId: string };
    const wr = await poll(w.jobId);
    expect(wr.result).toMatchObject({ status: 'done', script: { cover: '영수증 214장이\n서류를 붙였다' } });
    expect(provider.calls[1]!.prompt).toContain('영수증 214장이 서류를 붙였어요.');
  });
});

describe('프롬프트 판에 맞는 대본 스키마(2026-12-09 측정: 한 스키마에 선택 칸을 두자 v1 에도 비트가 반쯤 채워져 저장 1/4)', () => {
  it('v1 은 비트 · 장면 칸이 없는 스키마, v2 는 둘 다 필수', async () => {
    const props = (j: Record<string, unknown>) => (((j.properties as Record<string, { items: { properties: object; required?: string[] } }>).sentences!.items));
    const one = setup([{ structured: script() }, { structured: { issues: [] } }]);
    await generateScript(one.ai, 1, { source: SRC, setId: null, hook: hooks().hooks[1]! });
    expect(Object.keys(props(one.provider.calls[0]!.jsonSchema).properties)).toEqual(['say', 'on_screen']);
    const beats = ['hook', 'tension', 'point', 'point', 'action'];
    const v2 = { ...script(), sentences: script().sentences.map((x, i) => ({ ...x, beat: beats[i], shot: ['영수증 뭉치', '빈 강점 칸', '회계 장부', '정산 표', '숫자를 적는 손'][i] })) };
    const two = setup([{ structured: v2 }, { structured: { issues: [] } }]);
    setSetting(two.db, 'prompts.activeVersions', { ...getSetting(two.db, 'prompts.activeVersions'), reel_script: 'v2' });
    const r = await generateScript(two.ai, 1, { source: SRC, setId: null, hook: hooks().hooks[1]! });
    expect(props(two.provider.calls[0]!.jsonSchema).required).toEqual(expect.arrayContaining(['beat', 'shot']));
    expect(r).toMatchObject({ status: 'done' });
  });
});

describe('다듬기 — 글자로 쓴 「\\n」(측정 2026-11-30: 8회 중 4회)', () => {
  it('표지는 줄바꿈으로, 문장은 빈칸으로 — 그 뒤에 규칙 · 자기 평가 · 저장', async () => {
    const raw = { ...script(), cover: '영수증 214장이\\n서류를 붙였다' };
    expect(normalizeScript(raw).cover).toBe('영수증 214장이\n서류를 붙였다');
    // 다듬지 않으면 「\n서류」의 n 이 영문 이름으로 잡히던 것 — 다듬은 뒤엔 규칙을 통과하고 다시 쓰지 않는다
    const { ai, provider } = setup([{ structured: raw }, { structured: { issues: [] } }]);
    const r = await generateScript(ai, 1, { source: SRC, setId: null, hook: hooks().hooks[1]! });
    expect(r).toMatchObject({ status: 'done', rewrites: 0, script: { cover: '영수증 214장이\n서류를 붙였다' } });
    expect(provider.calls[1]!.prompt).not.toContain('\\\\n'); // 자기 평가도 다듬은 결과를 본다
  });
});
