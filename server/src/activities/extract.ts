// 공지 → 할 일 뽑기(FR-OP-4 · 결정 2026-11-30). 생성 → 코드 규칙 → (자기 평가 없음) → 재작성.
// 자기 평가를 끈 이유: 기준(인용 · 링크 · 숫자 · 영문 · 개수)이 모두 코드로 잴 수 있고, 남는 오독(엉뚱한 줄을 마감으로 고른 것 등)은
// 저장 뒤 「확인 전」에서 사람이 원문 인용을 보고 확인한다 — opus 자기 평가 한 번보다 그쪽이 확실하다.
// 마감 날짜는 AI 가 주지 않는다. AI 는 마감이 적힌 원문 조각만 옮기고, 날짜는 dates.ts 가 그 조각에서 읽는다
import { z } from 'zod';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { commonEnglishTerms, getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { findUngrounded, quoteInSources } from '../rules/grounding.ts';
import type { Issue, Rule } from '../rules/types.ts';
import { deadlineFrom, localDate } from './dates.ts';
import { getNotice, saveExtractedTasks, type ExtractedTask } from './store.ts';

const Quoted = z.object({ text: z.string().min(1).max(200), quote: z.string().min(1).max(500) });
export const ExtractSchema = z.object({
  tasks: z
    .array(
      z.object({
        title: z.string().min(1).max(60),
        deadline_quote: z.string().max(200).nullable(),
        deliverable: Quoted.nullable(),
        format: Quoted.nullable(),
        marks: z.array(Quoted).max(20),
        link: z.object({ url: z.string().min(1).max(500), quote: z.string().min(1).max(500) }).nullable(),
      }),
    )
    .max(50),
});
export type ExtractOut = z.infer<typeof ExtractSchema>;

const issue = (where: string, code: string, message: string): Issue => ({ level: 'error', code, where, message, from: 'rule' });

export function extractRules(c: { notice: string; max: number; commonTerms: readonly string[] }): Rule<ExtractOut>[] {
  const src = [c.notice];
  const quoted = (where: string, q: string) => (quoteInSources(q, src) ? [] : [issue(where, 'quote_not_in_notice', `인용 "${q}" 이(가) 공지 원문에 없습니다. 원문의 글을 그대로(이어 붙이거나 바꾸지 말고) 옮기세요.`)]);
  const grounded = (where: string, t: string) =>
    findUngrounded(t, { source: src }, c.commonTerms).map((u) =>
      issue(where, u.kind === 'number' ? 'number_not_in_notice' : 'english_not_in_notice', `공지에 없는 ${u.kind === 'number' ? '숫자' : '영문'} "${u.value}" 을(를) 썼습니다. 원문에 있는 것만 쓰세요.`),
    );
  return [
    (d) => (d.tasks.length > c.max ? [issue('tasks', 'too_many_tasks', `할 일은 ${c.max}개까지만 뽑으세요(지금 ${d.tasks.length}개). 사용자가 내야 하는 것만 남기세요.`)] : []),
    (d) =>
      d.tasks.flatMap((t, i) => {
        const w = `tasks.${i}`;
        const out: Issue[] = [...grounded(`${w}.title`, t.title)];
        if (t.deadline_quote !== null) out.push(...quoted(`${w}.deadline_quote`, t.deadline_quote));
        for (const f of ['deliverable', 'format'] as const) {
          const v = t[f];
          if (v) out.push(...quoted(`${w}.${f}`, v.quote), ...grounded(`${w}.${f}`, v.text));
        }
        t.marks.forEach((m, j) => {
          out.push(...quoted(`${w}.marks.${j}`, m.quote));
          // 표기는 그대로 써야 하는 글이라(해시태그 한 글자 차이도 틀림) 원문에 글자로 있어야 한다
          if (!quoteInSources(m.text, src)) out.push(issue(`${w}.marks.${j}`, 'mark_not_in_notice', `표기 "${m.text}" 이(가) 공지 원문에 없습니다. 원문에 적힌 표기를 그대로 쓰세요.`));
        });
        if (t.link) {
          out.push(...quoted(`${w}.link`, t.link.quote));
          // 주소는 정리하지 않고 글자 그대로 비교한다 — 문장부호를 지우는 인용 대조로는 「a.com/x」와 「acom/x」가 같아진다
          if (!c.notice.includes(t.link.url.trim())) out.push(issue(`${w}.link`, 'link_not_in_notice', `주소 "${t.link.url}" 이(가) 공지 원문에 글자 그대로 없습니다. 원문의 주소를 그대로 옮기고, 없으면 null 로 두세요.`));
        }
        return out;
      }),
  ];
}

/**
 * 재작성 뒤에도 걸린 칸만 덜어 낸다 — 걸린 칸은 비우고(마감 인용이면 마감도 비어 「마감 확인 필요」), 이름이 걸린 할 일은 통째로 뺀다.
 * 덜어 낸 결과는 규칙을 다시 돌려 통과할 때만 쓴다(부르는 쪽)
 */
export function salvage(d: ExtractOut, errors: Issue[], max: number): { data: ExtractOut; dropped: number } {
  const hit = new Set(errors.map((e) => e.where ?? ''));
  let dropped = 0;
  const tasks = d.tasks.flatMap((t, i) => {
    const w = `tasks.${i}`;
    if (hit.has(`${w}.title`)) {
      dropped++;
      return [];
    }
    const drop = <T>(key: string, v: T): T | null => (hit.has(`${w}.${key}`) && v !== null ? (dropped++, null) : v);
    const marks = t.marks.filter((_, j) => !hit.has(`${w}.marks.${j}`));
    dropped += t.marks.length - marks.length;
    return [{ title: t.title, deadline_quote: drop('deadline_quote', t.deadline_quote), deliverable: drop('deliverable', t.deliverable), format: drop('format', t.format), marks, link: drop('link', t.link) }];
  });
  if (tasks.length > max) dropped += tasks.length - max;
  return { data: { tasks: tasks.slice(0, max) }, dropped };
}

export type ExtractResult =
  | { status: 'saved'; count: number; dropped: number; calls: number; rewrites: number }
  | { status: 'failed'; errors: string[]; calls: number; rewrites: number };

/** 확인된 공지 하나에서 할 일을 뽑아 「확인 전」으로 저장 */
export async function extractTasks(ai: AiService, brandId: number, noticeId: number, job?: JobContext, today: string = localDate()): Promise<ExtractResult> {
  const db = ai.db;
  const n = getNotice(db, brandId, noticeId);
  if (!n.confirmedAt) throw new FlowError('아직 확인하지 않은 캡처 글이에요.', '캡처 옆에 읽은 글을 보고 고치거나 「맞아요」를 누른 뒤 다시 하세요.');
  const max = getSetting(db, 'activities.maxTasks');
  const prompt = loadPrompt(db, 'task_extract', { notice: n.body, max: String(max) });
  const rules = extractRules({ notice: n.body, max, commonTerms: commonEnglishTerms(db) });
  const r = await generateChecked(ai, { task: 'task_extract', prompt: prompt.text, promptRef: prompt.ref, schema: ExtractSchema, rules, selfReview: false, signal: job?.signal }, job);
  let data: ExtractOut;
  let dropped = 0;
  if (r.ok) data = r.data;
  else {
    const s = salvage(r.rejected, r.errors, max);
    const left = rules.flatMap((rule) => rule(s.data)).filter((i) => i.level === 'error');
    if (left.length > 0) return { status: 'failed', errors: r.errors.map((e) => `${e.where ?? ''} ${e.message}`.trim()), calls: r.calls, rewrites: r.rewrites };
    console.warn(`[대외활동] 공지 ${noticeId}: 재작성 ${r.rewrites}회 뒤에도 걸린 칸 ${s.dropped}개를 빼고 저장합니다`);
    data = s.data;
    dropped = s.dropped;
  }
  const tasks: ExtractedTask[] = data.tasks.map((t) => ({
    title: t.title.trim(),
    deadlineQuote: t.deadline_quote,
    deadline: deadlineFrom(t.deadline_quote, n.writtenOn, today),
    deliverable: t.deliverable,
    format: t.format,
    marks: t.marks,
    link: t.link ? { url: t.link.url.trim(), quote: t.link.quote } : null,
  }));
  saveExtractedTasks(db, n.activityId, n.id, r.jobId, tasks);
  return { status: 'saved', count: tasks.length, dropped, calls: r.calls, rewrites: r.rewrites };
}
