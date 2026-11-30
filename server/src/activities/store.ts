// 대외활동 읽기/쓰기(FR-OP-1·2·4·5 · 결정 2026-11-30). SQL 은 이 파일에만.
// 모르는 칸은 NULL 로 넣고 NULL 로 읽는다(PRD 5장). 날짜는 YYYY-MM-DD 달력 날짜 글 그대로
import type { Db } from '../db/index.ts';
import { FlowError } from '../identity/flow.ts';
import type { PaletteRole } from '../reels/model.ts';
import type { Deadline } from './dates.ts';

type Row = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined ? null : String(v));

export interface ActivityInput {
  name: string;
  org: string | null;
  startsOn: string | null;
  endsOn: string | null;
  contact: string | null;
  marks: string[];
  color: PaletteRole | null;
  /** 칸을 채운 공고 주소(공고 찾아 채우기) — 직접 쓴 활동은 null */
  sourceUrl: string | null;
}
export interface Activity extends ActivityInput {
  id: number;
  createdAt: string;
}

export interface Notice {
  id: number;
  activityId: number;
  body: string;
  writtenOn: string | null;
  source: 'paste' | 'capture';
  imageFile: string | null;
  confirmedAt: string | null;
  createdAt: string;
}

export interface Mark {
  text: string;
  /** 공지 원문 조각 — 사용자가 직접 넣은 표기는 null */
  quote: string | null;
}
export interface Task {
  id: number;
  activityId: number;
  noticeId: number | null;
  title: string;
  deadlineOn: string | null;
  deadlineTime: string | null;
  deadlineQuote: string | null;
  /** absolute · relative = 코드가 인용에서 읽음, user = 사용자가 넣음 */
  deadlineHow: 'absolute' | 'relative' | 'user' | null;
  deliverable: string | null;
  deliverableQuote: string | null;
  format: string | null;
  formatQuote: string | null;
  marks: Mark[];
  link: string | null;
  linkQuote: string | null;
  checkedAt: string | null;
  edited: boolean;
  doneAt: string | null;
  /** 이 할 일로 만든 카드 세트(원고로 바로) — 없으면 null */
  setId: number | null;
  createdAt: string;
}

/** AI 가 뽑아 코드 규칙을 통과한 할 일 하나(저장 직전 모양) */
export interface ExtractedTask {
  title: string;
  deadline: Deadline | null;
  deadlineQuote: string | null;
  deliverable: { text: string; quote: string } | null;
  format: { text: string; quote: string } | null;
  marks: Array<{ text: string; quote: string }>;
  link: { url: string; quote: string } | null;
}

/** 사용자가 직접 넣거나 고친 할 일 — 인용은 그대로 두고(고친 칸만 바뀐다) 날짜는 사용자 값 */
export interface TaskInput {
  title: string;
  deadlineOn: string | null;
  deadlineTime: string | null;
  deliverable: string | null;
  format: string | null;
  marks: string[];
  link: string | null;
}

const toActivity = (r: Row): Activity => ({
  id: Number(r.id),
  name: String(r.name),
  org: str(r.org),
  startsOn: str(r.starts_on),
  endsOn: str(r.ends_on),
  contact: str(r.contact),
  marks: JSON.parse(String(r.marks_json)) as string[],
  color: str(r.color) as PaletteRole | null,
  sourceUrl: str(r.source_url),
  createdAt: String(r.created_at),
});

const toNotice = (r: Row): Notice => ({
  id: Number(r.id),
  activityId: Number(r.activity_id),
  body: String(r.body),
  writtenOn: str(r.written_on),
  source: r.source as Notice['source'],
  imageFile: str(r.image_file),
  confirmedAt: str(r.confirmed_at),
  createdAt: String(r.created_at),
});

const toTask = (r: Row): Task => ({
  id: Number(r.id),
  activityId: Number(r.activity_id),
  noticeId: r.notice_id === null ? null : Number(r.notice_id),
  title: String(r.title),
  deadlineOn: str(r.deadline_on),
  deadlineTime: str(r.deadline_time),
  deadlineQuote: str(r.deadline_quote),
  deadlineHow: str(r.deadline_how) as Task['deadlineHow'],
  deliverable: str(r.deliverable),
  deliverableQuote: str(r.deliverable_quote),
  format: str(r.format),
  formatQuote: str(r.format_quote),
  marks: JSON.parse(String(r.marks_json)) as Mark[],
  link: str(r.link),
  linkQuote: str(r.link_quote),
  checkedAt: str(r.checked_at),
  edited: Number(r.edited) === 1,
  doneAt: str(r.done_at),
  setId: r.set_id === null || r.set_id === undefined ? null : Number(r.set_id),
  createdAt: String(r.created_at),
});

// ---------- 활동 ----------

export function listActivities(db: Db, brandId: number): Activity[] {
  return (db.prepare('SELECT * FROM activities WHERE brand_id = ? ORDER BY id').all(brandId) as Row[]).map(toActivity);
}

export function getActivity(db: Db, brandId: number, id: number): Activity {
  const r = db.prepare('SELECT * FROM activities WHERE id = ? AND brand_id = ?').get(id, brandId) as Row | undefined;
  if (!r) throw new FlowError('활동을 찾지 못했어요.', '화면을 새로고침한 뒤 다시 시도하세요.');
  return toActivity(r);
}

export function createActivity(db: Db, brandId: number, a: ActivityInput): number {
  return Number(
    db
      .prepare('INSERT INTO activities (brand_id, name, org, starts_on, ends_on, contact, marks_json, color, source_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(brandId, a.name, a.org, a.startsOn, a.endsOn, a.contact, JSON.stringify(a.marks), a.color, a.sourceUrl).lastInsertRowid,
  );
}

export function updateActivity(db: Db, brandId: number, id: number, a: ActivityInput): void {
  getActivity(db, brandId, id);
  db.prepare('UPDATE activities SET name = ?, org = ?, starts_on = ?, ends_on = ?, contact = ?, marks_json = ?, color = ?, source_url = ? WHERE id = ?').run(
    a.name,
    a.org,
    a.startsOn,
    a.endsOn,
    a.contact,
    JSON.stringify(a.marks),
    a.color,
    a.sourceUrl,
    id,
  );
}

/** 활동을 지우면 그 공지 · 할 일도 같이(ON DELETE CASCADE) — 캡처 파일은 부르는 쪽이 지운다 */
export function deleteActivity(db: Db, brandId: number, id: number): string[] {
  getActivity(db, brandId, id);
  const files = (db.prepare('SELECT image_file FROM activity_notices WHERE activity_id = ? AND image_file IS NOT NULL').all(id) as Row[]).map((r) => String(r.image_file));
  db.prepare('DELETE FROM activities WHERE id = ?').run(id);
  return files;
}

// ---------- 공지 ----------

export function addNotice(
  db: Db,
  brandId: number,
  activityId: number,
  n: { body: string; writtenOn: string | null; source: Notice['source']; imageFile: string | null; confirmed: boolean },
): number {
  getActivity(db, brandId, activityId);
  return Number(
    db
      .prepare(`INSERT INTO activity_notices (activity_id, body, written_on, source, image_file, confirmed_at) VALUES (?, ?, ?, ?, ?, ${n.confirmed ? "datetime('now')" : 'NULL'})`)
      .run(activityId, n.body, n.writtenOn, n.source, n.imageFile).lastInsertRowid,
  );
}

export function getNotice(db: Db, brandId: number, id: number): Notice {
  const r = db.prepare('SELECT n.* FROM activity_notices n JOIN activities a ON a.id = n.activity_id WHERE n.id = ? AND a.brand_id = ?').get(id, brandId) as Row | undefined;
  if (!r) throw new FlowError('공지를 찾지 못했어요.', '화면을 새로고침한 뒤 다시 시도하세요.');
  return toNotice(r);
}

export function listNotices(db: Db, brandId: number): Notice[] {
  return (db.prepare('SELECT n.* FROM activity_notices n JOIN activities a ON a.id = n.activity_id WHERE a.brand_id = ? ORDER BY n.id').all(brandId) as Row[]).map(toNotice);
}

/** 캡처를 AI 가 읽은 글을 사용자가 확인(고쳤으면 고친 글) — 이 글이 할 일을 뽑는 원문이 된다 */
export function confirmNotice(db: Db, brandId: number, id: number, body: string, writtenOn: string | null): void {
  getNotice(db, brandId, id);
  db.prepare("UPDATE activity_notices SET body = ?, written_on = ?, confirmed_at = datetime('now') WHERE id = ?").run(body, writtenOn, id);
}

// ---------- 할 일 ----------

export function listTasks(db: Db, brandId: number): Task[] {
  return (db.prepare('SELECT t.* FROM activity_tasks t JOIN activities a ON a.id = t.activity_id WHERE a.brand_id = ? ORDER BY t.id').all(brandId) as Row[]).map(toTask);
}

export function getTask(db: Db, brandId: number, id: number): Task {
  const r = db.prepare('SELECT t.* FROM activity_tasks t JOIN activities a ON a.id = t.activity_id WHERE t.id = ? AND a.brand_id = ?').get(id, brandId) as Row | undefined;
  if (!r) throw new FlowError('할 일을 찾지 못했어요.', '화면을 새로고침한 뒤 다시 시도하세요.');
  return toTask(r);
}

/**
 * 뽑은 할 일 저장 — 모두 「확인 전」(checked_at NULL). 같은 공지에서 다시 뽑으면 그 공지의 할 일 중
 * 아직 확인도 · 고치기도 · 완료도 안 한 것만 바꾼다(사람이 손댄 것은 남긴다). 한 번에(반쯤 저장하지 않게)
 */
export function saveExtractedTasks(db: Db, activityId: number, noticeId: number, jobId: string | null, tasks: ExtractedTask[]): void {
  const ins = db.prepare(
    `INSERT INTO activity_tasks (activity_id, notice_id, title, deadline_on, deadline_time, deadline_quote, deadline_how,
       deliverable, deliverable_quote, format, format_quote, marks_json, link, link_quote, job_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM activity_tasks WHERE notice_id = ? AND checked_at IS NULL AND edited = 0 AND done_at IS NULL').run(noticeId);
    for (const t of tasks)
      ins.run(
        activityId,
        noticeId,
        t.title,
        t.deadline?.date ?? null,
        t.deadline?.time ?? null,
        t.deadlineQuote,
        t.deadline?.how ?? null,
        t.deliverable?.text ?? null,
        t.deliverable?.quote ?? null,
        t.format?.text ?? null,
        t.format?.quote ?? null,
        JSON.stringify(t.marks),
        t.link?.url ?? null,
        t.link?.quote ?? null,
        jobId,
      );
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** 직접 넣은 할 일 — 사람이 쓴 것이라 바로 확인됨 */
export function addTask(db: Db, brandId: number, activityId: number, t: TaskInput): number {
  getActivity(db, brandId, activityId);
  return Number(
    db
      .prepare(
        `INSERT INTO activity_tasks (activity_id, title, deadline_on, deadline_time, deadline_how, deliverable, format, marks_json, link, checked_at, edited)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), 1)`,
      )
      .run(activityId, t.title, t.deadlineOn, t.deadlineTime, t.deadlineOn ? 'user' : null, t.deliverable, t.format, JSON.stringify(t.marks.map((text) => ({ text, quote: null }))), t.link)
      .lastInsertRowid,
  );
}

/**
 * 직접 고치기 = 확인(결정 2026-11-30). 바뀐 칸만 인용을 지운다 — 사람이 바꾼 글에 원문 인용이 붙어 있으면 근거처럼 보여서.
 * 표기는 글이 같은 것만 인용을 남긴다
 */
export function updateTask(db: Db, brandId: number, id: number, t: TaskInput): void {
  const old = getTask(db, brandId, id);
  const dateChanged = old.deadlineOn !== t.deadlineOn || old.deadlineTime !== t.deadlineTime;
  const marks: Mark[] = t.marks.map((text) => ({ text, quote: old.marks.find((m) => m.text === text)?.quote ?? null }));
  db.prepare(
    `UPDATE activity_tasks SET title = ?, deadline_on = ?, deadline_time = ?, deadline_how = ?, deadline_quote = ?,
       deliverable = ?, deliverable_quote = ?, format = ?, format_quote = ?, marks_json = ?, link = ?, link_quote = ?,
       edited = 1, checked_at = COALESCE(checked_at, datetime('now')) WHERE id = ?`,
  ).run(
    t.title,
    t.deadlineOn,
    t.deadlineTime,
    dateChanged ? (t.deadlineOn ? 'user' : null) : old.deadlineHow,
    dateChanged ? null : old.deadlineQuote,
    t.deliverable,
    t.deliverable === old.deliverable ? old.deliverableQuote : null,
    t.format,
    t.format === old.format ? old.formatQuote : null,
    JSON.stringify(marks),
    t.link,
    t.link === old.link ? old.linkQuote : null,
    id,
  );
}

/** 「확인했어요」 — 원문 인용을 보고 그대로 맞다고 확인 */
export function checkTask(db: Db, brandId: number, id: number): void {
  const t = getTask(db, brandId, id);
  if (t.checkedAt) return;
  db.prepare("UPDATE activity_tasks SET checked_at = datetime('now') WHERE id = ?").run(id);
}

/** 완료 · 되돌리기. 확인 전 할 일은 완료로 바꾸지 않는다 — 원문을 안 보고 「다 했다」로 넘기면 틀린 마감 · 표기를 놓친다 */
export function setTaskDone(db: Db, brandId: number, id: number, done: boolean): void {
  const t = getTask(db, brandId, id);
  if (done && !t.checkedAt) throw new FlowError('확인 전인 할 일이에요.', '원문 인용을 보고 「확인했어요」를 누른 뒤 완료로 바꾸세요.');
  db.prepare(`UPDATE activity_tasks SET done_at = ${done ? "datetime('now')" : 'NULL'} WHERE id = ?`).run(id);
}

export function deleteTask(db: Db, brandId: number, id: number): void {
  getTask(db, brandId, id);
  db.prepare('DELETE FROM activity_tasks WHERE id = ?').run(id);
}

/** 공지 지우기 — 그 공지에서 뽑은 할 일은 남는다(notice_id 만 비워짐, ON DELETE SET NULL). 캡처 파일 이름을 돌려준다(부르는 쪽이 지움) */
export function deleteNotice(db: Db, brandId: number, id: number): string | null {
  const n = getNotice(db, brandId, id);
  db.prepare('DELETE FROM activity_notices WHERE id = ?').run(id);
  return n.imageFile;
}

/** 할 일로 만든 세트 잇기 · 끊기(null) — 세트가 이 브랜드의 것인지 확인한다 */
export function linkTaskSet(db: Db, brandId: number, taskId: number, setId: number | null): void {
  getTask(db, brandId, taskId);
  if (setId !== null && !db.prepare('SELECT 1 FROM card_sets WHERE id = ? AND brand_id = ?').get(setId, brandId))
    throw new FlowError('카드 세트를 찾지 못했어요.', '「만들기」에서 세트를 만든 뒤 다시 이으세요.');
  db.prepare('UPDATE activity_tasks SET set_id = ? WHERE id = ?').run(setId, taskId);
}

/** 그 세트에 이은 할 일들 */
export function tasksForSet(db: Db, brandId: number, setId: number): Task[] {
  return (db.prepare('SELECT t.* FROM activity_tasks t JOIN activities a ON a.id = t.activity_id WHERE a.brand_id = ? AND t.set_id = ? ORDER BY t.id').all(brandId, setId) as Row[]).map(toTask);
}
