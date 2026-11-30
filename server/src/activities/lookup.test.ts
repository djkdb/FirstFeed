// 공고 찾아 활동 칸 채우기(결정 2026-11-30) — 검색만 · 허용 목록 사이트만 받기 · 원문 대조 · 걸린 칸 비우기 · 저장 안 하는 초안
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider, type FakeStep } from '../ai/testing/fake-provider.ts';
import { setSetting } from '../config.ts';
import { openDb } from '../db/index.ts';
import { fetchPageText, fillFromText, hostOf, htmlToText, searchActivity, type FillOut } from './lookup.ts';
import { listActivities } from './store.ts';

const TODAY = '2026-11-30';
const H = { 'content-type': 'application/json', host: '127.0.0.1:4317' };
// AI 생성 가상 모집 공고(실제 기관 아님)
const PAGE = `[별빛시청] 별빛 서포터즈 5기 모집
주최: 별빛시청 홍보과
모집 기간: 2026.11.01 ~ 2026.11.20
활동 기간: 2026.12.01 ~ 2027.02.28
활동 내용: 월 2회 별빛 명소 소개 콘텐츠
필수 표기: #별빛서포터즈 #별빛시청
문의: 카카오톡 채널 별빛서포터즈센터`;

const good = (): FillOut => ({
  name: { text: '별빛 서포터즈 5기', quote: '별빛 서포터즈 5기 모집' },
  org: { text: '별빛시청 홍보과', quote: '주최: 별빛시청 홍보과' },
  period_quote: '활동 기간: 2026.12.01 ~ 2027.02.28',
  contact: { text: '카카오톡 채널 별빛서포터즈센터', quote: '문의: 카카오톡 채널 별빛서포터즈센터' },
  marks: [
    { text: '#별빛서포터즈', quote: '필수 표기: #별빛서포터즈 #별빛시청' },
    { text: '#별빛시청', quote: '필수 표기: #별빛서포터즈 #별빛시청' },
  ],
});

const setup = (steps: FakeStep[] = []) => {
  const db = openDb(':memory:');
  const provider = new FakeProvider(steps);
  return { db, provider, ai: new AiService({ db, provider }) };
};

describe('공고 찾기', () => {
  it('웹은 「검색만」으로 부르고, 허용 목록에 없는 사이트는 앱이 받지 않는 후보로 표시한다', async () => {
    const out = { candidates: [
      { title: '별빛 서포터즈 5기 모집', url: 'https://linkareer.com/activity/1', org: '별빛시청', why: '이름 · 기수 일치' },
      { title: '별빛시청 공지', url: 'https://www.example.go.kr/notice/5', org: '별빛시청', why: '공식 공고' },
    ] };
    const { db, ai, provider } = setup([{ structured: out }]);
    setSetting(db, 'activities.fetchAllowedHosts', ['www.example.go.kr']);
    const r = await searchActivity(ai, { name: '별빛 서포터즈', org: null });
    expect(provider.calls[0]!.web).toBe('search');
    expect(r.status === 'found' && r.candidates.map((c) => [c.host, c.fetchable])).toEqual([
      ['linkareer.com', false],
      ['www.example.go.kr', true],
    ]);
  });
  it('웹 주소가 아니면 다시 쓰게 한다', async () => {
    const bad = { candidates: [{ title: 't', url: 'linkareer 공고', org: null, why: '' }] };
    const { ai } = setup([{ structured: bad }, { structured: { candidates: [] } }]);
    expect(await searchActivity(ai, { name: '별빛', org: null })).toEqual({ status: 'found', candidates: [] });
  });
});

describe('공고 페이지 받기', () => {
  const okFetch = (async () => new Response('<html><script>var x=1</script><h1>별빛 &amp; 서포터즈</h1><p>활동 기간: 2026.12.01 ~ 2027.02.28</p></html>', { headers: { 'content-type': 'text/html; charset=utf-8' } })) as typeof fetch;
  it('허용 목록에 없는 사이트(링커리어 등)는 요청을 보내지 않는다', async () => {
    const { db } = setup();
    let called = 0;
    const f = (async () => (called++, new Response(''))) as typeof fetch;
    await expect(fetchPageText(db, 'https://linkareer.com/activity/1', f)).rejects.toThrow('직접 열지 않아요');
    expect(called).toBe(0);
  });
  it('허용 목록 사이트는 https 만 · 리디렉션은 따라가지 않는다 · 글만 남긴다', async () => {
    const { db } = setup();
    setSetting(db, 'activities.fetchAllowedHosts', ['www.example.go.kr']);
    await expect(fetchPageText(db, 'http://www.example.go.kr/a', okFetch)).rejects.toThrow('직접 열지 않아요');
    await expect(fetchPageText(db, 'https://www.example.go.kr/a', (async () => new Response(null, { status: 302, headers: { location: 'https://evil.example/' } })) as typeof fetch)).rejects.toThrow('옮겨졌어요');
    expect(await fetchPageText(db, 'https://www.example.go.kr/a', okFetch)).toBe('별빛 & 서포터즈\n활동 기간: 2026.12.01 ~ 2027.02.28');
  });
  it('HTML → 글', () => {
    expect(htmlToText('<style>a{}</style><div>가&nbsp;나</div><div>&#45796;</div>')).toBe('가 나\n다');
    expect(hostOf('javascript:alert(1)')).toBeNull();
  });
});

describe('공고 글에서 채우기', () => {
  it('원문 대조를 통과한 칸만, 기간은 코드가 인용에서 읽는다(모집 기간이 아니라 활동 기간)', async () => {
    const { ai } = setup([{ structured: good() }]);
    const r = await fillFromText(ai, PAGE, 'https://linkareer.com/activity/1', undefined, TODAY);
    expect(r).toMatchObject({
      status: 'filled',
      draft: { name: '별빛 서포터즈 5기', org: '별빛시청 홍보과', startsOn: '2026-12-01', endsOn: '2027-02-28', contact: '카카오톡 채널 별빛서포터즈센터', marks: ['#별빛서포터즈', '#별빛시청'], sourceUrl: 'https://linkareer.com/activity/1', dropped: 0 },
    });
  });
  it('원문에 없는 연락처 · 바꿔 쓴 기관 이름은 재작성 2회 뒤에도 걸리면 그 칸만 비운다', async () => {
    const bad = good();
    bad.contact = { text: '카카오톡 채널 별빛서포터스센터', quote: '문의: 카카오톡 채널 별빛서포터즈센터' }; // 한 글자 다른 연락처
    bad.org = { text: '별빛 시청', quote: '주최: 별빛시청 홍보과' }; // 띄어쓰기만 다르면 같은 글로 본다(인용 대조는 공백 무시)
    const { ai } = setup([{ structured: bad }, { structured: bad }, { structured: bad }]);
    const r = await fillFromText(ai, PAGE, null, undefined, TODAY);
    expect(r.status === 'filled' && [r.draft.contact, r.draft.org, r.draft.dropped]).toEqual([null, '별빛 시청', 1]);
  });
});

describe('API', () => {
  it('허용 안 된 주소만 주면 거절, 붙여넣은 글로 초안 → 출처 주소와 함께 저장', async () => {
    const { db, ai } = setup([{ structured: good() }]);
    const app = createApp({ db, ai, today: () => TODAY });
    const post = (path: string, body: unknown) => app.request(`/api/activities${path}`, { method: 'POST', headers: H, body: JSON.stringify(body) });
    const denied = await post('/lookup/fill', { sourceUrl: 'https://linkareer.com/activity/1', text: null });
    expect(denied.status).toBe(400);
    expect(((await denied.json()) as { error: string }).error).toContain('붙여넣어');
    const { jobId } = (await (await post('/lookup/fill', { sourceUrl: 'https://linkareer.com/activity/1', text: PAGE })).json()) as { jobId: string };
    let job: { phase: string; result: { draft: { name: string; sourceUrl: string } } } | null = null;
    for (let i = 0; i < 50; i++) {
      job = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as typeof job;
      if (job!.phase !== 'running') break;
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(job!.result.draft).toMatchObject({ name: '별빛 서포터즈 5기', sourceUrl: 'https://linkareer.com/activity/1' });
    expect(listActivities(db, 1)).toEqual([]); // 초안은 저장하지 않는다
    await post('', { name: job!.result.draft.name, org: null, startsOn: '2026-12-01', endsOn: '2027-02-28', contact: null, marks: [], color: null, sourceUrl: job!.result.draft.sourceUrl });
    expect(listActivities(db, 1)[0]).toMatchObject({ name: '별빛 서포터즈 5기', sourceUrl: 'https://linkareer.com/activity/1' });
  });
});
