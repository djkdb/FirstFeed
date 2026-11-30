// 대외활동(FR-OP-1·2·4·5 · 결정 2026-11-30) — 할 일 뽑기 규칙 · 덜어 내기 · 마감은 코드가 · 확인 전 · 대시보드 묶음 · API
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider, type FakeStep } from '../ai/testing/fake-provider.ts';
import { openDb } from '../db/index.ts';
import { extractRules, extractTasks, salvage, type ExtractOut } from './extract.ts';
import { activitiesView, upcomingDeadlines, type ActivitiesView } from './service.ts';
import { addNotice, addTask, checkTask, createActivity, listTasks, setTaskDone, updateTask } from './store.ts';

const TODAY = '2026-11-30'; // 월요일
const H = { 'content-type': 'application/json', host: '127.0.0.1:4317' };

// AI 생성 공지(가상 활동) — 실제 공지가 아니다
const NOTICE = `[모아 서포터즈 3기] 1차 미션 안내
안녕하세요, 모아 서포터즈 여러분!
1차 미션: 모아 앱 사용 후기 피드 1개 (사진 5장 이상)
마감: 12월 5일(금) 23:59까지
필수 해시태그: #모아서포터즈 #광고
제출: https://forms.example.com/moa-1 에 게시물 주소를 남겨 주세요.
2차 미션은 오리엔테이션 영상 시청 확인으로, 내일 오후 6시까지 단톡방에 인증해 주세요.
활동비는 매달 10일에 들어갑니다.`;

const ACT = { name: '모아 서포터즈 3기', org: '모아', startsOn: '2026-11-20', endsOn: '2027-01-31', contact: null, marks: ['#모아서포터즈'], color: 'primary' as const, sourceUrl: null };

const good = (): ExtractOut => ({
  tasks: [
    {
      title: '1차 미션 사용 후기 피드',
      deadline_quote: '12월 5일(금) 23:59까지',
      deliverable: { text: '모아 앱 사용 후기 피드 1개', quote: '모아 앱 사용 후기 피드 1개' },
      format: { text: '사진 5장 이상', quote: '사진 5장 이상' },
      marks: [
        { text: '#모아서포터즈', quote: '필수 해시태그: #모아서포터즈 #광고' },
        { text: '#광고', quote: '필수 해시태그: #모아서포터즈 #광고' },
      ],
      link: { url: 'https://forms.example.com/moa-1', quote: '제출: https://forms.example.com/moa-1 에 게시물 주소를 남겨 주세요.' },
    },
    { title: '2차 미션 영상 시청 인증', deadline_quote: '내일 오후 6시까지', deliverable: null, format: null, marks: [], link: null },
  ],
});

function setup(steps: FakeStep[] = []) {
  const db = openDb(':memory:');
  const provider = new FakeProvider(steps);
  const ai = new AiService({ db, provider });
  const aid = createActivity(db, 1, ACT);
  return { db, ai, provider, aid };
}

const rulesFor = () => extractRules({ notice: NOTICE, max: 20, commonTerms: [] });
const errorsOf = (d: ExtractOut) => rulesFor().flatMap((r) => r(d));

describe('할 일 뽑기 규칙', () => {
  it('원문에 있는 인용 · 표기 · 주소는 통과', () => {
    expect(errorsOf(good())).toEqual([]);
  });
  it('지어낸 인용 · 표기 · 주소 · 숫자는 걸린다', () => {
    const d = good();
    d.tasks[0]!.deadline_quote = '12월 6일까지';
    // 원문 「#모아서포터즈」의 앞부분이라 통과한다 — 인용 대조는 부분 문자열이라 짧은 조각을 못 막는다(알려진 한계, 사람 확인이 맡는다)
    d.tasks[0]!.marks.push({ text: '#모아', quote: '#모아' });
    d.tasks[0]!.link = { url: 'https://forms.example.com/moa-2', quote: 'https://forms.example.com/moa-1' };
    d.tasks[1]!.title = '2차 미션 7일 안에 인증'; // 7 은 원문에 없다(「3일」은 원문 「3기」의 3 때문에 통과 — 알려진 한계)
    const codes = errorsOf(d).map((i) => `${i.where}:${i.code}`);
    expect(codes).toContain('tasks.0.deadline_quote:quote_not_in_notice');
    expect(codes).toContain('tasks.0.link:link_not_in_notice');
    expect(codes).toContain('tasks.1.title:number_not_in_notice');
    expect(codes.some((c) => c.startsWith('tasks.0.marks.2'))).toBe(false);
  });
  it('표기는 원문에 글자로 있어야 — 한 글자 다른 해시태그는 막는다', () => {
    const d = good();
    d.tasks[0]!.marks[0]!.text = '#모아서포터스';
    expect(errorsOf(d).map((i) => i.code)).toEqual(['mark_not_in_notice']);
  });
  it('주소는 문장부호를 지우지 않고 글자 그대로 비교한다', () => {
    const d = good();
    d.tasks[0]!.link!.url = 'https://formsexample.com/moa-1';
    expect(errorsOf(d).map((i) => i.code)).toEqual(['link_not_in_notice']);
  });
  it('개수 한도', () => {
    const d = good();
    expect(extractRules({ notice: NOTICE, max: 1, commonTerms: [] }).flatMap((r) => r(d)).map((i) => i.code)).toEqual(['too_many_tasks']);
  });
  it('덜어 내기: 걸린 칸만 비우고, 이름이 걸린 할 일은 뺀다', () => {
    const d = good();
    d.tasks[0]!.deadline_quote = '12월 6일까지';
    d.tasks[0]!.marks[1]!.text = '#광고아님';
    d.tasks[1]!.title = '2차 미션 7일 안에';
    const s = salvage(d, errorsOf(d), 20);
    expect(s.dropped).toBe(3);
    expect(s.data.tasks).toHaveLength(1);
    expect(s.data.tasks[0]).toMatchObject({ deadline_quote: null, marks: [{ text: '#모아서포터즈' }], link: { url: 'https://forms.example.com/moa-1' } });
    expect(errorsOf(s.data)).toEqual([]);
  });
});

describe('뽑기 → 저장', () => {
  it('마감은 코드가 인용에서 읽고(상대 날짜는 작성일 기준), 모두 「확인 전」으로 저장 · 자기 평가는 부르지 않는다', async () => {
    const { db, ai, provider, aid } = setup([{ structured: good() }]);
    const nid = addNotice(db, 1, aid, { body: NOTICE, writtenOn: '2026-11-30', source: 'paste', imageFile: null, confirmed: true });
    const r = await extractTasks(ai, 1, nid, undefined, TODAY);
    expect(r).toMatchObject({ status: 'saved', count: 2, dropped: 0, calls: 1 });
    expect(provider.calls).toHaveLength(1);
    expect(provider.calls[0]!.prompt).toContain('12월 5일(금) 23:59까지');
    const ts = listTasks(db, 1);
    expect(ts.map((t) => [t.deadlineOn, t.deadlineTime, t.deadlineHow, t.checkedAt])).toEqual([
      ['2026-12-05', '23:59', 'absolute', null],
      ['2026-12-01', '18:00', 'relative', null],
    ]);
    expect(ts[0]!.marks.map((m) => m.text)).toEqual(['#모아서포터즈', '#광고']);
    // 시험 공지의 「12월 5일(금)」 — 2026-12-05 는 토요일이라 요일이 다르다고 알린다(날짜는 바꾸지 않는다)
    expect(activitiesView(db, 1, TODAY).tasks.map((t) => [t.title, t.weekdayMismatch])).toEqual([
      ['2차 미션 영상 시청 인증', null],
      ['1차 미션 사용 후기 피드', { written: '금', actual: '토' }],
    ]);
  });
  it('작성일을 모르면 「내일」은 풀지 않는다 — 마감 확인 필요', async () => {
    const { db, ai, aid } = setup([{ structured: good() }]);
    const nid = addNotice(db, 1, aid, { body: NOTICE, writtenOn: null, source: 'paste', imageFile: null, confirmed: true });
    await extractTasks(ai, 1, nid, undefined, TODAY);
    const t = listTasks(db, 1)[1]!;
    expect([t.deadlineOn, t.deadlineQuote]).toEqual([null, '내일 오후 6시까지']);
    expect(activitiesView(db, 1, TODAY).tasks.find((x) => x.id === t.id)!.bucket).toBe('unknown');
  });
  it('재작성 2회 뒤에도 걸리면 걸린 칸만 빼고 저장, 이름까지 다 걸리면 저장하지 않는다', async () => {
    const bad = good();
    bad.tasks[0]!.link = { url: 'https://example.com/x', quote: '제출:' };
    const s1 = setup([{ structured: bad }, { structured: bad }, { structured: bad }]);
    const n1 = addNotice(s1.db, 1, s1.aid, { body: NOTICE, writtenOn: '2026-11-30', source: 'paste', imageFile: null, confirmed: true });
    expect(await extractTasks(s1.ai, 1, n1, undefined, TODAY)).toMatchObject({ status: 'saved', count: 2, dropped: 1, rewrites: 2 });
    expect(listTasks(s1.db, 1)[0]!.link).toBeNull();

    const worse: ExtractOut = { tasks: [{ title: 'ABC 미션', deadline_quote: null, deliverable: null, format: null, marks: [], link: null }] };
    const s2 = setup([{ structured: worse }, { structured: worse }, { structured: worse }]);
    const n2 = addNotice(s2.db, 1, s2.aid, { body: NOTICE, writtenOn: null, source: 'paste', imageFile: null, confirmed: true });
    // 덜어 내면 할 일 0개 — 규칙은 통과라 「0개 저장」(지어낸 할 일은 남지 않는다)
    expect(await extractTasks(s2.ai, 1, n2, undefined, TODAY)).toMatchObject({ status: 'saved', count: 0, dropped: 1 });
    expect(listTasks(s2.db, 1)).toEqual([]);
  });
  it('다시 뽑으면 손대지 않은 할 일만 바뀐다', async () => {
    const { db, ai, aid } = setup([{ structured: good() }, { structured: { tasks: [good().tasks[0]!] } }]);
    const nid = addNotice(db, 1, aid, { body: NOTICE, writtenOn: '2026-11-30', source: 'paste', imageFile: null, confirmed: true });
    await extractTasks(ai, 1, nid, undefined, TODAY);
    const [first] = listTasks(db, 1);
    checkTask(db, 1, first!.id);
    await extractTasks(ai, 1, nid, undefined, TODAY);
    // 확인한 1차는 남고, 손대지 않은 2차는 지워지고, 새로 뽑은 1차가 「확인 전」으로 하나 더
    expect(listTasks(db, 1).map((t) => [t.title, t.checkedAt !== null])).toEqual([
      ['1차 미션 사용 후기 피드', true],
      ['1차 미션 사용 후기 피드', false],
    ]);
  });
  it('확인 안 한 캡처 글에서는 뽑지 않는다', async () => {
    const { db, ai, provider, aid } = setup();
    const nid = addNotice(db, 1, aid, { body: NOTICE, writtenOn: null, source: 'capture', imageFile: 'x.png', confirmed: false });
    await expect(extractTasks(ai, 1, nid, undefined, TODAY)).rejects.toThrow('확인하지 않은');
    expect(provider.calls).toHaveLength(0);
  });
});

describe('확인 · 고치기 · 완료', () => {
  it('확인 전은 완료로 못 바꾼다 · 고치면 확인되고 바뀐 칸의 인용은 지운다', async () => {
    const { db, ai, aid } = setup([{ structured: good() }]);
    const nid = addNotice(db, 1, aid, { body: NOTICE, writtenOn: '2026-11-30', source: 'paste', imageFile: null, confirmed: true });
    await extractTasks(ai, 1, nid, undefined, TODAY);
    const t = listTasks(db, 1)[0]!;
    expect(() => setTaskDone(db, 1, t.id, true)).toThrow('확인 전');
    updateTask(db, 1, t.id, { title: t.title, deadlineOn: '2026-12-06', deadlineTime: null, deliverable: t.deliverable, format: '사진 6장', marks: ['#모아서포터즈'], link: t.link });
    const u = listTasks(db, 1)[0]!;
    expect(u).toMatchObject({ edited: true, deadlineOn: '2026-12-06', deadlineHow: 'user', deadlineQuote: null, deliverableQuote: '모아 앱 사용 후기 피드 1개', formatQuote: null, linkQuote: t.linkQuote });
    expect(u.checkedAt).not.toBeNull();
    expect(u.marks).toEqual([{ text: '#모아서포터즈', quote: '필수 해시태그: #모아서포터즈 #광고' }]);
    setTaskDone(db, 1, t.id, true);
    expect(activitiesView(db, 1, TODAY).tasks.find((x) => x.id === t.id)!.bucket).toBe('done');
  });
});

describe('대시보드 묶음', () => {
  it('지난 마감 · 오늘 · 이번 주 · 다음 주 · 나중 · 확인 필요 · D-3 · 몰린 주', () => {
    const { db, aid } = setup();
    const add = (title: string, deadlineOn: string | null) => addTask(db, 1, aid, { title, deadlineOn, deadlineTime: null, deliverable: null, format: null, marks: [], link: null });
    add('지난', '2026-11-28');
    add('오늘', '2026-11-30');
    add('이번 주', '2026-12-03');
    add('이번 주 일요일', '2026-12-06');
    add('다음 주', '2026-12-07');
    add('나중', '2026-12-20');
    add('모름', null);
    const v = activitiesView(db, 1, TODAY);
    expect(v.tasks.map((t) => [t.title, t.bucket, t.dueSoon])).toEqual([
      ['지난', 'overdue', false],
      ['오늘', 'today', true],
      ['이번 주', 'thisWeek', true],
      ['이번 주 일요일', 'thisWeek', false],
      ['다음 주', 'nextWeek', false],
      ['나중', 'later', false],
      ['모름', 'unknown', false],
    ]);
    // 이번 주(11-30 주)에 오늘 · 이번 주 · 일요일 3개 — 설정값 3 이상이면 몰린 주(지난 마감은 세지 않는다)
    expect(v.crowdedWeeks).toEqual([{ weekStart: '2026-11-30', count: 3 }]);
    expect(upcomingDeadlines(db, 1, TODAY).map((u) => [u.title, u.daysLeft])).toEqual([
      ['지난', -2],
      ['오늘', 0],
      ['이번 주', 3],
    ]);
  });
});

describe('API', () => {
  it('활동 등록 → 공지 붙여넣기 → 뽑기 작업 → 확인 → 완료', async () => {
    const db = openDb(':memory:');
    const ai = new AiService({ db, provider: new FakeProvider([{ structured: good() }]) });
    const app = createApp({ db, ai, today: () => TODAY });
    const req = async (path: string, method = 'GET', body?: unknown) => {
      const r = await app.request(`/api/activities${path === '/' ? '' : path}`, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: r.status, json: (await r.json()) as ActivitiesView & { error?: string; jobId?: string } };
    };
    expect((await req('/', 'POST', { ...ACT, name: ' ' })).status).toBe(400);
    expect((await req('/', 'POST', { ...ACT, org: '', contact: '  ' })).json.activities[0]).toMatchObject({ name: ACT.name, org: null, contact: null, color: 'primary' });
    const aid = (await req('/')).json.activities[0]!.id;
    const { jobId } = (await req(`/${aid}/notices`, 'POST', { body: NOTICE, writtenOn: '2026-11-30' })).json;
    for (let i = 0; i < 50; i++) {
      const s = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as { phase: string };
      if (s.phase !== 'running') break;
      await new Promise((r) => setTimeout(r, 20));
    }
    const v = (await req('/')).json;
    expect(v.notices).toHaveLength(1);
    expect(v.notices[0]!.confirmedAt).not.toBeNull();
    expect(v.tasks.map((t) => [t.bucket, t.checkedAt])).toEqual([
      ['thisWeek', null],
      ['thisWeek', null],
    ]);
    const tid = v.tasks[0]!.id;
    expect((await req(`/tasks/${tid}/done`, 'PUT', { done: true })).json.error).toContain('확인 전');
    await req(`/tasks/${tid}/check`, 'POST');
    expect((await req(`/tasks/${tid}/done`, 'PUT', { done: true })).json.tasks.find((t) => t.id === tid)!.bucket).toBe('done');
    // 활동을 지우면 공지 · 할 일도 같이
    expect((await req(`/${aid}`, 'DELETE')).json).toMatchObject({ activities: [], notices: [], tasks: [] });
  });
});

describe('캡처 → 읽은 글 확인 → 뽑기', () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const poll = async (app: ReturnType<typeof createApp>, jobId: string) => {
    for (let i = 0; i < 50; i++) {
      const s = (await (await app.request(`/api/ai/jobs/${jobId}`, { headers: H })).json()) as { phase: string; result: unknown };
      if (s.phase !== 'running') return s;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error('작업이 끝나지 않음');
  };

  it('그림만 읽기 도구로 넘기고, 읽은 글은 「확인 전」 — 확인해야(고친 글로) 뽑는다 · 지우면 그림도 지운다', async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-act-'));
    const db = openDb(':memory:');
    const provider = new FakeProvider([{ structured: { text: NOTICE.replace('12월 5일(금)', '12월 4일(금)') } }, { structured: good() }]);
    const ai = new AiService({ db, provider });
    const app = createApp({ db, ai, dataDir, today: () => TODAY });
    const aid = createActivity(db, 1, ACT);
    // 그림이 아니면 받지 않는다
    expect((await app.request(`/api/activities/${aid}/captures`, { method: 'POST', headers: { host: H.host }, body: new TextEncoder().encode('not an image') })).status).toBe(400);
    const up = (await (await app.request(`/api/activities/${aid}/captures`, { method: 'POST', headers: { host: H.host }, body: PNG })).json()) as { image: string; jobId: string };
    expect(up.image).toMatch(/^notice-[a-z0-9-]+\.png$/);
    const read = await poll(app, up.jobId);
    expect(read.result).toMatchObject({ status: 'read', empty: false });
    expect(provider.calls[0]!.images).toHaveLength(1);
    const n = activitiesView(db, 1, TODAY).notices[0]!;
    expect(n).toMatchObject({ source: 'capture', imageFile: up.image, confirmedAt: null, writtenOn: null });
    // 확인 전에는 뽑기 거절
    expect((await app.request(`/api/activities/notices/${n.id}/extract`, { method: 'POST', headers: H })).status).toBe(400);
    // 사용자가 고친 글(요일을 공지대로 금 → 날짜를 12월 5일로 되돌림)을 원문으로 확인 → 뽑기
    const conf = (await (await app.request(`/api/activities/notices/${n.id}/confirm`, { method: 'PUT', headers: H, body: JSON.stringify({ body: NOTICE, writtenOn: '2026-11-30' }) })).json()) as { jobId: string };
    await poll(app, conf.jobId);
    expect(provider.calls[1]!.prompt).toContain('12월 5일(금) 23:59까지'); // 확인한(고친) 글로 뽑았다
    expect(provider.calls[1]!.images).toEqual([]);
    expect(listTasks(db, 1)).toHaveLength(2);
    // 공지를 지우면 캡처 파일도 지우고, 뽑은 할 일은 남는다
    const file = path.join(dataDir, 'brand-assets', up.image);
    expect(fs.existsSync(file)).toBe(true);
    await app.request(`/api/activities/notices/${n.id}`, { method: 'DELETE', headers: H });
    expect(fs.existsSync(file)).toBe(false);
    expect(listTasks(db, 1).map((t) => t.noticeId)).toEqual([null, null]);
  });

  it('읽기가 끝까지 실패하면 공지를 만들지 않고 그림도 지운다', async () => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-act-'));
    const db = openDb(':memory:');
    const long = 'ㄱ'.repeat(20_001);
    const ai = new AiService({ db, provider: new FakeProvider([{ structured: { text: long } }, { structured: { text: long } }, { structured: { text: long } }]) });
    const app = createApp({ db, ai, dataDir, today: () => TODAY });
    const aid = createActivity(db, 1, ACT);
    const up = (await (await app.request(`/api/activities/${aid}/captures`, { method: 'POST', headers: { host: H.host }, body: PNG })).json()) as { image: string; jobId: string };
    expect((await poll(app, up.jobId)).result).toMatchObject({ status: 'failed' });
    expect(activitiesView(db, 1, TODAY).notices).toEqual([]);
    expect(fs.existsSync(path.join(dataDir, 'brand-assets', up.image))).toBe(false);
  });
});
