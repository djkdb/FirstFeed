// 대외활동 API(FR-OP-1·2·4·5 · 결정 2026-11-30). 활동 등록 · 공지 넣기(붙여넣기) · 할 일 뽑기(AI 작업) · 확인 · 고치기 · 완료
import fs from 'node:fs';
import { Hono, type Context } from 'hono';
import { validator } from 'hono/validator';
import { z } from 'zod';
import type { AiService } from '../ai/adapter.ts';
import type { JobStore } from '../ai/jobs.ts';
import { AssetError, assetPath, saveAsset } from '../brand/assets.ts';
import { env, getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { isYmd, localDate } from './dates.ts';
import { readCapture } from './capture.ts';
import { applyMissingMarks, requiredMarks } from './marks.ts';
import { extractTasks } from './extract.ts';
import { fetchAllowed, fillFromText, fillFromUrl, hostOf, searchActivity } from './lookup.ts';
import { activitiesView, upcomingDeadlines } from './service.ts';
import { addNotice, addTask, checkTask, confirmNotice, createActivity, deleteActivity, deleteNotice, deleteTask, getActivity, getNotice, linkTaskSet, setTaskDone, updateActivity, updateTask, type ActivityInput, type TaskInput } from './store.ts';

const BRAND_ID = 1;
const bad = (error: string) => ({ error });

/** 빈 글은 모르는 값(null) — 빈 문자열로 저장하지 않는다(PRD 5장) */
const opt = (max: number) => z.string().max(max).nullable().transform((s) => s?.trim() || null);
const day = z.string().refine(isYmd, '날짜').nullable();
const lines = z.array(z.string().max(200)).max(20).transform((xs) => xs.map((x) => x.trim()).filter(Boolean));

const ActivityBody = z.object({
  name: z.string().trim().min(1).max(80),
  org: opt(80),
  startsOn: day,
  endsOn: day,
  contact: opt(200),
  marks: lines,
  color: z.enum(['primary', 'secondary', 'accent', 'background', 'text']).nullable(),
  sourceUrl: z
    .string()
    .max(500)
    .nullable()
    .optional()
    .transform((s) => (s && hostOf(s) ? s.trim() : null)),
});
const TaskBody = z.object({
  title: z.string().trim().min(1).max(60),
  deadlineOn: day,
  deadlineTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  deliverable: opt(200),
  format: opt(200),
  marks: lines,
  link: opt(500),
});

export function activityRoutes(ai: AiService, jobs: JobStore, dataDir = env.dataDir, opts: { today?: () => string; fetch?: typeof fetch } = {}) {
  const db = ai.db;
  const today = opts.today ?? (() => localDate());
  const view = (c: Context) => c.json(activitiesView(db, BRAND_ID, today()), 200);
  const act = (c: Context, fn: () => unknown) => {
    try {
      fn();
      return view(c);
    } catch (err) {
      if (err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
      throw err;
    }
  };
  const id = (c: Context) => Number(c.req.param('id'));
  const activityBody = validator('json', (v, c) => {
    const b = ActivityBody.safeParse(v);
    return b.success ? (b.data as ActivityInput) : c.json(bad('활동 이름을 넣고, 날짜는 달력에서 골라 주세요. 모르는 칸은 비워 두세요.'), 400);
  });
  const taskBody = validator('json', (v, c) => {
    const b = TaskBody.safeParse(v);
    return b.success ? (b.data as TaskInput) : c.json(bad('할 일 이름을 넣고, 마감 날짜 · 시각은 달력 · 시계에서 골라 주세요. 모르는 칸은 비워 두세요.'), 400);
  });
  const startExtract = (noticeId: number) => jobs.start('task_extract', (job) => extractTasks(ai, BRAND_ID, noticeId, job, today()));
  /** 캡처 파일 지우기 — 이름 검사를 거친 것만(폴더 밖을 가리키는 이름은 무시) */
  const removeFiles = (names: Array<string | null>) => {
    for (const n of names) {
      const p = n ? assetPath(dataDir, n) : null;
      if (p) fs.rmSync(p, { force: true });
    }
  };
  const flow = (c: Context, fn: () => Response | Promise<Response>) => {
    try {
      return fn();
    } catch (err) {
      if (err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
      throw err;
    }
  };

  return (
    new Hono()
      .get('/', (c) => view(c))
      // ---------- 이름으로 공고 찾기 → 공고 글에서 활동 칸 채우기(결정 2026-11-30) ----------
      // 찾기: AI 는 웹 검색 결과만(페이지 열기 도구 끔). 결과는 「확인 안 됨」 후보
      .post(
        '/lookup/search',
        validator('json', (v, c) => {
          const b = z.object({ name: z.string().trim().min(1).max(80), org: opt(80) }).safeParse(v);
          return b.success ? b.data : c.json(bad('찾을 활동 이름을 넣어 주세요.'), 400);
        }),
        (c) => c.json({ jobId: jobs.start('activity_search', (job) => searchActivity(ai, c.req.valid('json'), job)) }),
      )
      // 채우기: 붙여넣은 글(text) 또는 허용 목록 사이트의 주소(앱이 한 번 받아 옴). 결과는 저장하지 않는 초안
      .post(
        '/lookup/fill',
        validator('json', (v, c) => {
          const b = z
            .object({ sourceUrl: z.string().max(500).nullable(), text: z.string().trim().max(getSetting(db, 'activities.noticeMaxChars')).nullable() })
            .safeParse(v);
          return b.success ? b.data : c.json(bad(`공고 글을 붙여넣어 주세요(${getSetting(db, 'activities.noticeMaxChars').toLocaleString()}자까지).`), 400);
        }),
        (c) => {
          const b = c.req.valid('json');
          const url = b.sourceUrl && hostOf(b.sourceUrl) ? b.sourceUrl.trim() : null;
          if (b.text) return c.json({ jobId: jobs.start('activity_fill', (job) => fillFromText(ai, b.text!, url, job, today())) });
          if (url && fetchAllowed(db, url)) return c.json({ jobId: jobs.start('activity_fill', (job) => fillFromUrl(ai, url, job, opts.fetch, today())) });
          return c.json(bad('이 사이트는 앱이 직접 열지 않아요. 「링크 열기」로 공고를 열어 글을 복사해 붙여넣어 주세요.'), 400);
        },
      )
      // 홈 「다가오는 마감」 한 줄 — 지난 마감(완료 안 함) + D-N 안
      .get('/upcoming', (c) => c.json({ today: today(), dueSoonDays: getSetting(db, 'activities.dueSoonDays'), items: upcomingDeadlines(db, BRAND_ID, today()) }))
      // ---------- 활동 ----------
      .post('/', activityBody, (c) => act(c, () => createActivity(db, BRAND_ID, c.req.valid('json'))))
      .put('/:id', activityBody, (c) => act(c, () => updateActivity(db, BRAND_ID, id(c), c.req.valid('json'))))
      .delete('/:id', (c) => act(c, () => removeFiles(deleteActivity(db, BRAND_ID, id(c)))))
      // ---------- 공지(붙여넣기) → 할 일 뽑기 ----------
      .post(
        '/:id/notices',
        validator('json', (v, c) => {
          const b = z.object({ body: z.string().trim().min(1).max(getSetting(db, 'activities.noticeMaxChars')), writtenOn: day }).safeParse(v);
          return b.success ? b.data : c.json(bad(`공지 글을 붙여넣어 주세요(${getSetting(db, 'activities.noticeMaxChars').toLocaleString()}자까지). 작성일을 모르면 비워 두세요 — 그때는 「내일」 같은 마감을 풀지 않고 「마감 확인 필요」로 둡니다.`), 400);
        }),
        (c) => {
          try {
            const b = c.req.valid('json');
            // 붙여넣은 글은 사용자가 직접 넣은 원문이라 넣는 순간 확인됨
            const noticeId = addNotice(db, BRAND_ID, id(c), { body: b.body, writtenOn: b.writtenOn, source: 'paste', imageFile: null, confirmed: true });
            return c.json({ noticeId, jobId: startExtract(noticeId) });
          } catch (err) {
            if (err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
            throw err;
          }
        },
      )
      // 같은 공지에서 다시 뽑기 — 확인 · 고치기 · 완료한 할 일은 남는다
      .post('/notices/:id/extract', (c) => {
        try {
          const n = getNotice(db, BRAND_ID, id(c));
          if (!n.confirmedAt) throw new FlowError('아직 확인하지 않은 캡처 글이에요.', '읽은 글을 보고 고치거나 「맞아요」를 누르세요.');
          return c.json({ noticeId: n.id, jobId: startExtract(n.id) });
        } catch (err) {
          if (err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
          throw err;
        }
      })
      // ---------- 공지(캡처) → AI 가 글 옮기기 → 사용자 확인 → 할 일 뽑기 ----------
      // 본문은 그림 파일 그대로(바이트). 매직 바이트로 PNG · JPG · WEBP 만, 이름은 서버가 정한다(기존 그림 올리기와 같은 길)
      .post('/:id/captures', async (c) => {
        try {
          const activityId = id(c);
          getActivity(db, BRAND_ID, activityId);
          const name = saveAsset(dataDir, new Uint8Array(await c.req.arrayBuffer()), getSetting(db, 'brand.maxUploadBytes'), 'notice');
          return c.json({ image: name, jobId: jobs.start('notice_read', (job) => readCapture(ai, BRAND_ID, activityId, dataDir, name, job)) });
        } catch (err) {
          if (err instanceof AssetError || err instanceof FlowError) return c.json(bad(`${err.message} ${err.hint}`), 400);
          throw err;
        }
      })
      // 읽은 글을 고치거나 그대로 「맞아요」 — 그 글이 원문이 되고 바로 할 일을 뽑는다
      .put(
        '/notices/:id/confirm',
        validator('json', (v, c) => {
          const b = z.object({ body: z.string().trim().min(1).max(getSetting(db, 'activities.noticeMaxChars')), writtenOn: day }).safeParse(v);
          return b.success ? b.data : c.json(bad('공지 글이 비어 있어요. 캡처를 보고 글을 넣어 주세요. 작성일을 모르면 비워 두세요.'), 400);
        }),
        (c) =>
          flow(c, () => {
            const b = c.req.valid('json');
            const n = getNotice(db, BRAND_ID, id(c));
            if (n.confirmedAt) throw new FlowError('이미 확인한 공지예요.', '할 일을 다시 뽑으려면 「다시 뽑기」를 누르세요.');
            confirmNotice(db, BRAND_ID, n.id, b.body, b.writtenOn);
            return c.json({ noticeId: n.id, jobId: startExtract(n.id) });
          }),
      )
      .delete('/notices/:id', (c) => act(c, () => removeFiles([deleteNotice(db, BRAND_ID, id(c))])))
      // ---------- 할 일 ----------
      .post('/:id/tasks', taskBody, (c) => act(c, () => addTask(db, BRAND_ID, id(c), c.req.valid('json'))))
      .put('/tasks/:id', taskBody, (c) => act(c, () => updateTask(db, BRAND_ID, id(c), c.req.valid('json'))))
      .post('/tasks/:id/check', (c) => act(c, () => checkTask(db, BRAND_ID, id(c))))
      .put(
        '/tasks/:id/done',
        validator('json', (v, c) => {
          const b = z.object({ done: z.boolean() }).safeParse(v);
          return b.success ? b.data : c.json(bad('완료 여부를 다시 골라 주세요.'), 400);
        }),
        (c) => act(c, () => setTaskDone(db, BRAND_ID, id(c), c.req.valid('json').done)),
      )
      .delete('/tasks/:id', (c) => act(c, () => deleteTask(db, BRAND_ID, id(c))))
      // ---------- 할 일 → 카드 세트(원고로 바로 FR-OP-6) · 업로드 준비 때 필수 표기 검사(FR-PB-3) ----------
      .put(
        '/tasks/:id/set',
        validator('json', (v, c) => {
          const b = z.object({ setId: z.number().int().nullable() }).safeParse(v);
          return b.success ? b.data : c.json(bad('이을 세트를 다시 골라 주세요.'), 400);
        }),
        (c) => act(c, () => linkTaskSet(db, BRAND_ID, id(c), c.req.valid('json').setId)),
      )
      .get('/sets/:id/marks', (c) => c.json(requiredMarks(db, BRAND_ID, id(c))))
      .post('/sets/:id/marks/apply', (c) =>
        flow(c, () => {
          const r = applyMissingMarks(db, BRAND_ID, id(c));
          return c.json({ ...r, ...requiredMarks(db, BRAND_ID, id(c)) });
        }),
      )
  );
}
