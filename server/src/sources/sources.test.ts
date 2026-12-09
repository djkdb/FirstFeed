// 카드뉴스 소재 찾기 — 주제 리서치(가짜 AI) · RSS(가짜 fetch). 바깥으로 나가는 요청은 없다
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider, type FakeStep } from '../ai/testing/fake-provider.ts';
import { openDb } from '../db/index.ts';
import { piecesToSource, researchTopic } from './research.ts';
import { feedDate, parseFeed } from './rss.ts';

const H = { 'content-type': 'application/json', host: '127.0.0.1:4317' };
const setup = (steps: FakeStep[] = []) => {
  const db = openDb(':memory:');
  const provider = new FakeProvider(steps);
  return { db, provider, ai: new AiService({ db, provider }) };
};

// AI 생성 가상 자료(실제 서비스 · 기사 아님)
const fact = (over: Partial<Record<string, unknown>> = {}) => ({
  text: '모아노트 2.0 은 메모 검색이 3배 빨라졌다.',
  snippet: 'MoaNote 2.0 release: search is now 3x faster, says 모아노트 2.0 공지.',
  url: 'https://moanote.example.com/blog/2-0',
  title: '모아노트 2.0 출시',
  date: '2026-12-01',
  ...over,
});

describe('주제 리서치', () => {
  it('웹은 「검색만」으로 부르고, 사실 문장의 숫자가 자기 요약 글에 있으면 통과', async () => {
    const { ai, provider } = setup([{ structured: { facts: [fact()] } }]);
    const r = await researchTopic(ai, '모아노트 2.0');
    expect(provider.calls[0]!.web).toBe('search');
    expect(r.status === 'found' && r.facts.map((f) => [f.host, f.date])).toEqual([['moanote.example.com', '2026-12-01']]);
  });
  it('요약 글에 없는 숫자를 붙이면 다시 쓰게 하고, 끝내 못 고치면 실패(저장할 결과 없음)', async () => {
    const bad = { facts: [fact({ text: '모아노트 2.0 은 검색이 5배 빨라졌다.' })] };
    const { ai, provider } = setup([{ structured: bad }, { structured: bad }, { structured: bad }]);
    const r = await researchTopic(ai, '모아노트');
    expect(r.status).toBe('failed');
    expect(provider.calls[1]!.prompt).toContain('ungrounded_in_snippet');
  });
  it('웹 주소가 아니거나 같은 사실이 겹치면 다시 쓰게 한다 · 모양이 틀린 날짜는 null', async () => {
    const first = { facts: [fact({ url: '모아노트 블로그' }), fact(), fact()] };
    const fixed = { facts: [fact({ date: '12월 1일' })] };
    const { ai } = setup([{ structured: first }, { structured: fixed }]);
    const r = await researchTopic(ai, '모아노트');
    expect(r.status === 'found' && r.facts.map((f) => f.date)).toEqual([null]);
  });
});

describe('고른 조각 → 소재 원문', () => {
  it('사실 · 원문(요약) · 출처를 함께 싣는다 — 카드 근거 대조가 이 글로 된다', () => {
    const t = piecesToSource('주제 리서치 · 모아노트', [{ text: '검색이 3배 빨라졌다.', quote: 'search is now 3x faster', title: '모아노트 2.0 출시', url: 'https://moanote.example.com/b', date: '2026-12-01' }]);
    expect(t).toContain('1. 검색이 3배 빨라졌다.');
    expect(t).toContain('원문: search is now 3x faster');
    expect(t).toContain('출처: 모아노트 2.0 출시 (2026-12-01) — https://moanote.example.com/b');
  });
});

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>
<title><![CDATA[별빛 개발 블로그]]></title>
<item><title>모아노트 3.0 써 보기</title><link>https://starlight.example.com/p/3</link>
<pubDate>Tue, 08 Dec 2026 09:00:00 +0900</pubDate>
<description>&lt;p&gt;짧은 요약 &amp;amp; 소개&lt;/p&gt;</description>
<content:encoded><![CDATA[<p>모아노트 3.0 은 <b>태그 묶기</b>가 생겼다.</p><p>둘째 문단</p>]]></content:encoded></item>
<item><title>두 번째 글</title><link>not a url</link><description>&lt;p&gt;그냥 &amp;amp; 글&lt;/p&gt;</description></item>
</channel></rss>`;
const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>별빛 아톰</title>
<entry><title>아톰 글</title><link rel="self" href="https://starlight.example.com/self"/><link rel="alternate" href="https://starlight.example.com/a/1"/>
<updated>2026-12-07T10:00:00Z</updated><summary type="html">&lt;p&gt;요약 글&lt;/p&gt;</summary></entry></feed>`;

describe('RSS 읽기', () => {
  it('RSS 2.0: 피드 제목 · 글 제목 · 링크 · 날짜 · 본문(content:encoded 우선, 태그 · 엔티티 풀기), 웹 주소가 아닌 링크는 null', () => {
    const f = parseFeed(RSS, 10, 2000);
    expect(f.title).toBe('별빛 개발 블로그');
    expect(f.items[0]).toEqual({ title: '모아노트 3.0 써 보기', url: 'https://starlight.example.com/p/3', date: '2026-12-08', text: '모아노트 3.0 은 태그 묶기가 생겼다.\n둘째 문단' });
    expect(f.items[1]).toMatchObject({ url: null, date: null, text: '그냥 & 글' });
  });
  it('Atom: rel=alternate 링크 · updated 날짜 · summary', () => {
    expect(parseFeed(ATOM, 10, 2000)).toEqual({ title: '별빛 아톰', items: [{ title: '아톰 글', url: 'https://starlight.example.com/a/1', date: '2026-12-07', text: '요약 글' }] });
  });
  it('글 수 · 글자 수를 자르고, 못 읽는 날짜는 null', () => {
    const f = parseFeed(RSS, 1, 5);
    expect(f.items.length).toBe(1);
    expect(f.items[0]!.text).toBe('모아노트…');
    expect(feedDate('어제')).toBeNull();
  });
});

describe('API', () => {
  const feedFetch = (async (url: string | URL | Request) =>
    String(url).includes('notfeed') ? new Response('<html>안녕</html>', { status: 200 }) : new Response(RSS, { status: 200, headers: { 'content-type': 'application/rss+xml' } })) as typeof fetch;

  it('피드 넣기(받아 보고 제목 저장) → 겹치면 거절 → 새 글 불러오기 → 지우기, 피드가 아닌 주소는 거절', async () => {
    const { db, ai } = setup();
    const app = createApp({ db, ai, feedFetch });
    const req = (method: string, path: string, body?: unknown) => app.request(`/api/sources${path}`, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) });
    const added = (await (await req('POST', '/feeds', { url: 'https://starlight.example.com/feed' })).json()) as { id: number; title: string };
    expect(added.title).toBe('별빛 개발 블로그');
    expect((await req('POST', '/feeds', { url: 'https://starlight.example.com/feed' })).status).toBe(400);
    const notFeed = await req('POST', '/feeds', { url: 'https://starlight.example.com/notfeed' });
    expect(notFeed.status).toBe(400);
    expect(((await notFeed.json()) as { error: string }).error).toContain('RSS');
    const items = (await (await req('POST', '/feeds/items')).json()) as { items: { feedTitle: string; title: string }[]; errors: unknown[] };
    expect(items.items.map((i) => [i.feedTitle, i.title])).toEqual([
      ['별빛 개발 블로그', '모아노트 3.0 써 보기'],
      ['별빛 개발 블로그', '두 번째 글'],
    ]);
    expect(items.errors).toEqual([]);
    await req('DELETE', `/feeds/${added.id}`);
    expect(((await (await req('GET', '/feeds')).json()) as { feeds: unknown[] }).feeds).toEqual([]);
  });

  it('주제 리서치는 작업으로 돌고, 고른 조각을 소재 원문으로 묶는다', async () => {
    const { db, ai } = setup([{ structured: { facts: [fact()] } }]);
    const app = createApp({ db, ai, feedFetch });
    const post = (path: string, body: unknown) => app.request(`/api/sources${path}`, { method: 'POST', headers: H, body: JSON.stringify(body) });
    expect((await post('/research', { topic: 'a' })).status).toBe(400);
    const { jobId } = (await (await post('/research', { topic: '모아노트 2.0' })).json()) as { jobId: string };
    let job: { phase: string; result: { status: string; facts: { text: string; snippet: string; title: string; url: string }[] } } | null = null;
    for (let i = 0; i < 50; i++) {
      job = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as typeof job;
      if (job!.phase !== 'running') break;
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(job!.result.status).toBe('found');
    const f = job!.result.facts[0]!;
    const { text } = (await (await post('/compose', { heading: '주제 리서치 · 모아노트 2.0', pieces: [{ text: f.text, quote: f.snippet, title: f.title, url: f.url }] })).json()) as { text: string };
    expect(text.split('\n')[0]).toBe('[주제 리서치 · 모아노트 2.0]');
    expect(text).toContain('3배');
  });
});
