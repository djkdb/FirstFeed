// 원고로 바로(할 일 → 세트) · 업로드 준비 때 필수 표기 검사(FR-OP-6 · FR-PB-3, 2026-11-30)
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import { AiService } from '../ai/adapter.ts';
import { FakeProvider } from '../ai/testing/fake-provider.ts';
import { env } from '../config.ts';
import { openDb } from '../db/index.ts';
import { text } from '../identity/model.ts';
import { createSession, saveProfileVersion } from '../identity/store.ts';
import { getCaption, saveCaption } from '../publish/store.ts';
import { fixTemplate } from '../templates/store.ts';
import { applyMissingMarks, requiredMarks } from './marks.ts';
import { addTask, createActivity, linkTaskSet, listTasks } from './store.ts';

const H = { 'content-type': 'application/json', host: '127.0.0.1:4317' };

function setup() {
  const db = openDb(':memory:');
  const pid = saveProfileVersion(
    db,
    1,
    { accountLine: '계정', accountLineOrigin: 'interview', audience: '누구', audienceOrigin: 'interview', pillars: [], dropped: [], voiceRules: [text('쉽게', 'interview')], avoid: [], unknown: [], presence: null },
    { reason: 'interview', sessionId: createSession(db, 1, {}), basedOn: null, jobId: null, activate: true },
  );
  const look = JSON.parse(fs.readFileSync(path.join(env.repoRoot, 'tests/fixtures/real/brands/me.json'), 'utf8')).look;
  const tv = fixTemplate(db, 1, 'A', look, {}, 'test', null);
  const src = Number(db.prepare("INSERT INTO sources (brand_id, body) VALUES (1, '원문')").run().lastInsertRowid);
  const setId = Number(db.prepare('INSERT INTO card_sets (brand_id, source_id, profile_id, template_version_id, pillar_id, body_count) VALUES (1, ?, ?, ?, NULL, 1)').run(src, pid, tv).lastInsertRowid);
  // AI 생성 가상 활동
  const aid = createActivity(db, 1, { name: '달빛 청년 기자단', org: null, startsOn: null, endsOn: null, contact: null, marks: ['#달빛청년기자단', '「달빛구청 지원」'], color: null, sourceUrl: null }); // 공지에 「」째 적힌 표기
  const tid = addTask(db, 1, aid, { title: '12월 정책 기사', deadlineOn: null, deadlineTime: null, deliverable: null, format: null, marks: ['#달빛구청', '#달빛청년기자단', '달빛구청 지원'], link: null }); // 따옴표 없는 같은 표기 — 하나로 센다
  return { db, setId, tid };
}

describe('필수 표기 검사', () => {
  it('세트에 이은 할 일 · 활동의 표기를 모아(겹치면 하나로) 캡션에 있는지 본다 — 공백 · 대소문자 무시', () => {
    const { db, setId, tid } = setup();
    expect(requiredMarks(db, 1, setId)).toEqual({ marks: [], hasCaption: false }); // 이은 할 일이 없으면 검사할 것도 없다
    linkTaskSet(db, 1, tid, setId);
    saveCaption(db, { setId, hook: '첫 줄', lines: ['달빛구청 지원'], hashtags: ['#달빛청년기자단'], glosses: [], edited: false }, null);
    expect(requiredMarks(db, 1, setId).marks.map((m) => [m.text, m.present])).toEqual([
      ['#달빛청년기자단', true],
      ['달빛구청 지원', true],
      ['#달빛구청', false],
    ]);
  });
  it('빠진 것 넣기: 해시태그는 목록 앞에(상한으로 잘려도 필수가 남게), 문구는 첫 줄 아래에', () => {
    const { db, setId, tid } = setup();
    linkTaskSet(db, 1, tid, setId);
    saveCaption(db, { setId, hook: '첫 줄', lines: ['핵심', '질문이에요?'], hashtags: ['#a', '#b', '#c', '#d', '#e'], glosses: [], edited: false }, null);
    const r = applyMissingMarks(db, 1, setId);
    expect(r.added).toEqual(['#달빛청년기자단', '달빛구청 지원', '#달빛구청']);
    const cap = getCaption(db, setId)!;
    expect(cap.lines).toEqual(['달빛구청 지원', '핵심', '질문이에요?']);
    expect(cap.hashtags.slice(0, 2)).toEqual(['#달빛청년기자단', '#달빛구청']);
    expect(r.cut).toEqual(['#d', '#e']); // 상한 5 — 넣은 필수 2개 때문에 뒤의 일반 태그 2개가 빠졌다
    expect(requiredMarks(db, 1, setId).marks.every((m) => m.present)).toBe(true);
    expect(applyMissingMarks(db, 1, setId)).toEqual({ added: [], cut: [] });
  });
  it('API: 할 일에 세트 잇기 · 검사 · 넣기, 없는 세트는 거절', async () => {
    const { db, setId, tid } = setup();
    const app = createApp({ db, ai: new AiService({ db, provider: new FakeProvider([]) }) });
    expect((await app.request(`/api/activities/tasks/${tid}/set`, { method: 'PUT', headers: H, body: JSON.stringify({ setId: 999 }) })).status).toBe(400);
    await app.request(`/api/activities/tasks/${tid}/set`, { method: 'PUT', headers: H, body: JSON.stringify({ setId }) });
    expect(listTasks(db, 1)[0]!.setId).toBe(setId);
    expect((await app.request(`/api/activities/sets/${setId}/marks/apply`, { method: 'POST', headers: H })).status).toBe(400); // 캡션 없음
    saveCaption(db, { setId, hook: '첫 줄', lines: ['핵심'], hashtags: [], glosses: [], edited: false }, null);
    const r = (await (await app.request(`/api/activities/sets/${setId}/marks/apply`, { method: 'POST', headers: H })).json()) as { added: string[]; marks: Array<{ present: boolean }> };
    expect(r.added).toHaveLength(3);
    expect(r.marks.every((m) => m.present)).toBe(true);
  });
});
