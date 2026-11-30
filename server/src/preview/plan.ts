// 30일 뒤 내 계정 미리보기의 시리즈 계획 (FR-BR-6 · 결정 2026-10-21).
// 확정 프로필의 축을 돌아가며 첫 9개 게시물 제목을 AI 1회로 받는다. 자기 평가는 하지 않는다 — 게시 전 계획이고
// 수용 기준(개수 · 축 · 길이 · 근거)을 코드가 잰다(브랜딩 시각과 같은 이유, 결정 2026-10-14). 제목 속 숫자·영문은 근거 대조,
// 이미 만든 카드 표지나 다른 계획 제목과 거의 같은 제목도 재작성(결정 2026-10-24).
// 칸마다 사용자가 고치거나 고정할 수 있고, 다시 만들면 고정한 칸은 그대로 둔다. SQL 은 이 파일에만.
import { z } from 'zod';
import type { DatabaseSync } from 'node:sqlite';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { currentSelection } from '../brand/store.ts';
import { listSets } from '../cards/store.ts';
import { commonEnglishTerms, getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { formatProfileForPrompt, profileForGeneration, profileGroundingTexts, type ProfileInput } from '../identity/for-generation.ts';
import { activeProfile, listTurns } from '../identity/store.ts';
import { findUngrounded } from '../rules/grounding.ts';
import { similarity } from '../rules/similarity.ts';
import type { Issue, Rule } from '../rules/types.ts';
import { fixedTemplate } from '../templates/store.ts';
import { keptSlots } from '../home/marks.ts';
import { arrangeOrder } from './arrange.ts';

type Db = DatabaseSync;

export interface PlanSlot {
  title: string;
  pillarId: string;
  locked: boolean;
  /** ai = AI 가 쓴 제목, edit = 사용자가 고친 제목(허용 출처 4번) */
  origin: 'ai' | 'edit';
  /**
   * 사용자가 이 칸에 올린 그림(data 폴더의 자산 이름, 2026-11-04). 시안 F(그림 바탕 표지)를 고정했을 때 계획 칸 표지 바탕으로 깐다 —
   * 실제 게시물처럼 보이게. AI 가 그림을 만들지는 않는다(비목표). 없던 칸은 undefined
   */
  image?: string | null;
}
export interface SavedPlan {
  id: number;
  profileId: number;
  slots: PlanSlot[];
  createdAt: string;
}

export const PlanSchema = z.object({
  titles: z.array(z.object({ title: z.string().min(1).max(80), pillar_id: z.string() })).min(1).max(20),
});
type PlanOut = z.infer<typeof PlanSchema>;

/** 제목 길이 상한 — 고정한 템플릿 표지 제목 칸(한 줄 글자 수 × 줄 수). 숫자를 따로 정하지 않고 템플릿에서 잰 값을 쓴다 */
export function titleMax(db: Db, brandId: number): number {
  const head = fixedTemplate(db, brandId)?.budget.cover?.headline;
  if (!head) throw new FlowError('고정한 템플릿이 없습니다.', '「템플릿」에서 시안 하나를 고정한 뒤 다시 시도하세요 — 계획 칸을 그 틀의 색과 글자 수로 그립니다.');
  // 줄 수 제한이 없는 칸은 표지 제목 생성과 같은 기본 2줄로 본다(cards/covers.ts 의 max_lines)
  return head.charsPerLine * (head.maxLines ?? 2);
}

export interface PlanContext {
  count: number;
  maxChars: number;
  pillarIds: string[];
  grounding: { source: string[]; brand: string[]; userInput: string[] };
  commonTerms: string[];
  /** 이미 만든 카드 세트의 표지 제목(최신순, 강조 표시 · 줄바꿈 뺀 글) — 같은 소재를 계획으로 또 내지 않게 */
  madeTitles: string[];
  /** 거의 같은 제목 기준(설정 preview.titleOverlapThreshold) */
  overlapThreshold: number;
  /** 사용자가 고정한 칸 번호 — 사용자 글이라 겹침 규칙은 그 칸을 고치라고 하지 않는다 */
  lockedIdx: number[];
}

const issue = (i: number, code: string, message: string): Issue => ({ level: 'error', code, message, where: `titles.${i}.title`, from: 'rule' });

export function planRules(c: PlanContext): Rule<PlanOut>[] {
  return [
    (d) => (d.titles.length === c.count ? [] : [{ level: 'error', code: 'plan_count', message: `제목이 ${d.titles.length}개입니다 — 정확히 ${c.count}개`, where: 'titles', from: 'rule' }]),
    (d) =>
      d.titles.flatMap((t, i) => {
        // 고정 · 이은 · 올린 칸은 앞 판에서 온 것이라 다시 재지 않는다 — 프로필이 바뀌었으면 옛 축 ID 일 수 있다(결정 2026-10-25)
        if (c.lockedIdx.includes(i)) return [];
        const out: Issue[] = [];
        if (!c.pillarIds.includes(t.pillar_id)) out.push(issue(i, 'unknown_pillar', `축 ID "${t.pillar_id}" 가 프로필에 없습니다`));
        const n = [...t.title].length;
        if (n > c.maxChars) out.push(issue(i, 'title_too_long', `${n}자 — ${c.maxChars}자 이내로`));
        if (t.title.includes('\n')) out.push(issue(i, 'title_newline', '한 줄로 씁니다'));
        for (const u of findUngrounded(t.title, c.grounding, c.commonTerms))
          out.push(issue(i, u.kind === 'number' ? 'number_not_in_source' : 'english_not_in_source', `프로필·브랜딩·사용자 답에 없는 ${u.kind === 'number' ? '숫자' : '영문 이름'} "${u.value}"`));
        return out;
      }),
    // 거의 같은 제목: 이미 만든 카드 표지와, 그리고 계획 제목끼리(뒤 칸을 고치게). 고정한 칸은 사용자 것이라 건드리지 않는다
    (d) =>
      d.titles.flatMap((t, i) => {
        if (c.lockedIdx.includes(i)) return [];
        const out: Issue[] = [];
        const made = c.madeTitles.map((m) => ({ m, s: similarity(t.title, m) })).find((x) => x.s >= c.overlapThreshold);
        if (made) out.push(issue(i, 'title_like_made', `이미 만든 게시물 「${made.m}」와 거의 같습니다(겹침 ${made.s.toFixed(2)}) — 다른 소재·표현으로`));
        const j = d.titles.findIndex((u, k) => k !== i && (k < i || c.lockedIdx.includes(k)) && similarity(t.title, u.title) >= c.overlapThreshold);
        if (j >= 0) out.push(issue(i, 'title_like_other', `${j + 1}번 「${d.titles[j]!.title}」와 거의 같습니다(겹침 ${similarity(t.title, d.titles[j]!.title).toFixed(2)}) — 다른 소재·표현으로`));
        return out;
      }),
    (d) => {
      const missing = c.pillarIds.filter((id) => !d.titles.some((t) => t.pillar_id === id));
      return missing.length && d.titles.length >= c.pillarIds.length
        ? [{ level: 'error', code: 'pillar_missing', message: `빠진 축: ${missing.join(', ')} — 모든 축을 한 번 이상`, where: 'titles', from: 'rule' }]
        : [];
    },
  ];
}

/** 허용 출처 2번(프로필 · 브랜딩 키트)과 4번(사용자가 직접 쓴 인터뷰 답 — 예시를 그대로 보낸 답은 빼고) */
function groundingFor(db: Db, brandId: number, p: ProfileInput): PlanContext['grounding'] {
  const sel = currentSelection(db, brandId);
  const sessionId = activeProfile(db, brandId)?.sessionId ?? null;
  const answers = sessionId ? listTurns(db, sessionId).filter((t) => t.answer && t.answerKind === 'text').map((t) => t.answer!) : [];
  return { source: [], brand: [...profileGroundingTexts(p), ...[sel.handle, sel.displayName, sel.bio].filter((x): x is string => !!x)], userInput: answers };
}

/** 표지 제목의 강조 표시(**)와 줄바꿈을 뺀 글 — 프롬프트에 보이고 겹침을 잴 때 쓴다 */
const plainTitle = (t: string) => t.replace(/\*\*/g, '').replace(/\s*\n\s*/g, ' ').trim();

export function planContext(db: Db, brandId: number, p: ProfileInput, lockedIdx: number[] = []): PlanContext {
  return {
    count: getSetting(db, 'preview.gridCells'),
    maxChars: titleMax(db, brandId),
    pillarIds: p.pillars.map((x) => x.id),
    grounding: groundingFor(db, brandId, p),
    commonTerms: commonEnglishTerms(db),
    madeTitles: listSets(db, brandId).map((s) => plainTitle(s.cover)).filter((t) => t.length > 0),
    overlapThreshold: getSetting(db, 'preview.titleOverlapThreshold'),
    lockedIdx,
  };
}

export interface PlanResult {
  plan: SavedPlan;
  calls: number;
  rewrites: number;
}

/** 계획을 만든다(또는 다시 만든다). 고정한 칸은 제목·축을 그대로 두고, 나머지만 AI 결과로 채운다 */
export async function generatePlan(ai: AiService, brandId: number, job?: JobContext): Promise<PlanResult> {
  const db = ai.db;
  const profile = profileForGeneration(db, brandId);
  const prev = latestPlan(db, brandId);
  // 남길 칸: 홈에서 세트를 잇거나 「올렸어요」를 한 칸은 프로필 판이 바뀌어도(결정 2026-10-25), 사용자가 「고정」만 한 칸은 같은 프로필 판일 때만
  const kept = keptSlots(db, brandId);
  const locked = prev ? prev.slots.map((s, i) => ({ s, i })).filter((x) => kept.has(x.i) || (x.s.locked && prev.profileId === profile.profileId)) : [];
  const c = planContext(db, brandId, profile, locked.map((x) => x.i));
  const sel = currentSelection(db, brandId);
  const prompt = loadPrompt(db, 'series_plan', {
    count: String(c.count),
    max_chars: String(c.maxChars),
    keep: locked.length
      ? `- 아래 칸은 사용자가 고정했다. 같은 자리에 같은 제목·축 그대로 두고 나머지 칸만 새로 쓴다:\n${locked.map((x) => `  - ${x.i + 1}번: [${x.s.pillarId}] ${x.s.title}`).join('\n')}`
      : '',
    profile: formatProfileForPrompt(profile),
    kit: [`아이디: ${sel.handle ?? '(정하지 않음)'}`, `이름: ${sel.displayName ?? '(정하지 않음)'}`, `바이오: ${sel.bio ?? '(정하지 않음)'}`].join('\n'),
    answers: c.grounding.userInput.length ? c.grounding.userInput.map((a) => `- ${a}`).join('\n') : '(없음)',
    made: c.madeTitles.length ? c.madeTitles.map((t) => `- ${t}`).join('\n') : '(없음)',
  }, undefined, ['made']); // made 는 v4 부터 — 그 전 판으로 비교 측정할 때도 같은 코드로 돌게
  const r = await generateChecked(ai, { task: 'series_plan', prompt: prompt.text, promptRef: prompt.ref, schema: PlanSchema, rules: planRules(c), selfReview: false, signal: job?.signal }, job);
  if (!r.ok) {
    throw new FlowError(
      `계획을 만들지 못했어요(재작성 ${r.rewrites}번 뒤에도 규칙 위반: ${r.errors[0]?.message ?? '알 수 없음'}).`,
      '다시 시도하거나, 칸마다 제목을 직접 써 넣으세요.',
    );
  }
  const slots: PlanSlot[] = r.data.titles.map((t) => ({ title: t.title, pillarId: t.pillar_id, locked: false, origin: 'ai' }));
  // 고정한 칸은 AI 가 다르게 써도 사용자의 것을 지킨다
  for (const { s, i } of locked) if (i < slots.length) slots[i] = s;
  // 같은 축이 같은 열에 이어지지 않게(결정 2026-10-25 · 줄무늬) — 남길 칸은 그 자리, 나머지만. 표지 색이 위치 바둑판이 된 뒤로는
  // 색과 상관없어 설정(preview.arrangeByPillar, 기본 끔)일 때만(2026-11-04)
  const order = getSetting(db, 'preview.arrangeByPillar') ? arrangeOrder(slots.map((s) => s.pillarId), new Set(locked.map((x) => x.i))) : slots.map((_, i) => i);
  return { plan: savePlan(db, brandId, profile.profileId, order.map((i) => slots[i]!), r.jobId), calls: r.calls, rewrites: r.rewrites };
}

/**
 * 칸 하나 고치기·고정하기. 사용자가 고친 제목은 허용 출처 4번(사용자 글)이라 근거 규칙은 걸지 않고,
 * 고정 규칙(길이 · 한 줄 · 축)만 다시 건다(바이오 · 카드와 같은 원칙). 고치면 새 판(이력)
 */
export function editSlot(db: Db, brandId: number, idx: number, patch: { title?: string; pillarId?: string; locked?: boolean }): SavedPlan {
  const plan = latestPlan(db, brandId);
  if (!plan) throw new FlowError('아직 계획이 없습니다.', '「계획 만들기」를 먼저 누르세요.');
  const slot = plan.slots[idx];
  if (!slot) throw new FlowError(`${idx + 1}번 칸이 없습니다.`, '화면을 새로고침한 뒤 다시 시도하세요.');
  const next: PlanSlot = { ...slot };
  if (patch.title !== undefined) {
    const t = patch.title.trim();
    const max = titleMax(db, brandId);
    if (!t) throw new FlowError('제목이 비었습니다.', '제목을 쓴 뒤 저장하세요.');
    if (t.includes('\n')) throw new FlowError('제목은 한 줄로 씁니다.', '줄바꿈을 지운 뒤 저장하세요.');
    if ([...t].length > max) throw new FlowError(`제목이 ${[...t].length}자입니다.`, `고정한 템플릿 표지에 들어가게 ${max}자 이내로 줄이세요.`);
    if (t !== slot.title) Object.assign(next, { title: t, origin: 'edit' });
  }
  if (patch.pillarId !== undefined) {
    const ids = activeProfile(db, brandId)?.pillars.map((p) => p.id) ?? [];
    if (!ids.includes(patch.pillarId)) throw new FlowError('프로필에 없는 축입니다.', '목록에 있는 축을 고르세요.');
    next.pillarId = patch.pillarId;
  }
  if (patch.locked !== undefined) next.locked = patch.locked;
  const slots = plan.slots.map((s, i) => (i === idx ? next : s));
  return savePlan(db, brandId, plan.profileId, slots, null);
}

/**
 * 칸에 그림 올리기 · 빼기(2026-11-04). 그림을 올린 칸은 고정한다 — 다시 만들 때 사용자가 고른 그림이 다른 제목에 붙거나 사라지지 않게.
 * 뺄 때는 고정을 그대로 둔다(사용자가 직접 풀 수 있다). 새 판(이력)
 */
export function setSlotImage(db: Db, brandId: number, idx: number, image: string | null): SavedPlan {
  const plan = latestPlan(db, brandId);
  if (!plan) throw new FlowError('아직 계획이 없습니다.', '「계획 만들기」를 먼저 누르세요.');
  const slot = plan.slots[idx];
  if (!slot) throw new FlowError(`${idx + 1}번 칸이 없습니다.`, '화면을 새로고침한 뒤 다시 시도하세요.');
  const next: PlanSlot = image ? { ...slot, image, locked: true } : { ...slot, image: null };
  return savePlan(db, brandId, plan.profileId, plan.slots.map((s, i) => (i === idx ? next : s)), null);
}

/**
 * 이미 있는 계획의 칸 순서만 맞춘다(AI 없음, 결정 2026-10-25 · 줄무늬). 고정 · 이은 · 올린 칸은 그 자리 — 홈 표시가 칸 번호로 이어져 있어서.
 * 바뀐 게 없으면 새 판을 만들지 않는다
 */
export function arrangePlan(db: Db, brandId: number): { plan: SavedPlan | null; changed: boolean } {
  const plan = latestPlan(db, brandId);
  if (!plan) return { plan: null, changed: false };
  const kept = keptSlots(db, brandId);
  const fixed = new Set(plan.slots.map((s, i) => (s.locked || kept.has(i) ? i : -1)).filter((i) => i >= 0));
  const order = arrangeOrder(plan.slots.map((s) => s.pillarId), fixed);
  if (order.every((v, i) => v === i)) return { plan, changed: false };
  return { plan: savePlan(db, brandId, plan.profileId, order.map((i) => plan.slots[i]!), null), changed: true };
}

export function savePlan(db: Db, brandId: number, profileId: number, slots: PlanSlot[], jobId: string | null): SavedPlan {
  const id = Number(db.prepare('INSERT INTO series_plans (brand_id, profile_id, slots_json, job_id) VALUES (?, ?, ?, ?)').run(brandId, profileId, JSON.stringify(slots), jobId).lastInsertRowid);
  return latestPlan(db, brandId) ?? { id, profileId, slots, createdAt: '' };
}

export function latestPlan(db: Db, brandId: number): SavedPlan | null {
  const r = db.prepare('SELECT id, profile_id, slots_json, created_at FROM series_plans WHERE brand_id = ? ORDER BY id DESC LIMIT 1').get(brandId) as
    | { id: number; profile_id: number; slots_json: string; created_at: string }
    | undefined;
  return r ? { id: Number(r.id), profileId: Number(r.profile_id), slots: JSON.parse(r.slots_json) as PlanSlot[], createdAt: String(r.created_at) } : null;
}
