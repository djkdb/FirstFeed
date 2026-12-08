// 릴스 대본(FR-MK-4 · 2026-11-30, 계획 docs/service/릴스-계획.md 4장 · 10장 · 11장 1~3단계): 소재 → 훅 후보(원형 4) → 고른 훅으로 대본 → 편집 화면에 자막으로.
// 훅: sonnet 1번 + 코드 규칙(자기 평가 없음 — 사람이 고른다). 대본: opus + 코드 규칙 + 자기 평가(사실 · 깨짐만 재작성).
// 결과는 저장하지 않고 돌려준다 — 사용자가 「편집 화면에 넣기」를 누르면 릴스 문서(자막)에 들어가 그때 저장된다(반쯤 만든 결과를 남기지 않게)
import { z } from 'zod';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { getSet } from '../cards/store.ts';
import { commonEnglishTerms, getSetting } from '../config.ts';
import type { Db } from '../db/index.ts';
import { formatProfileForPrompt, profileForGeneration, profileGroundingTexts } from '../identity/for-generation.ts';
import { FlowError } from '../identity/flow.ts';
import { findUngrounded, normalizeForQuote, numbersIn, type GroundingSources } from '../rules/grounding.ts';
import type { Issue, Rule } from '../rules/types.ts';

// 앞의 넷이 v1 원형, 뒤 다섯은 2026-12-09 고도화로 더한 것(근거 · 고른 이유는 릴스-계획.md 14장)
export const HOOK_TYPES = ['question', 'twist', 'result_first', 'number', 'list_promise', 'mistake', 'compare', 'audience', 'story'] as const;
/** 대본 비트 — 이 순서로만 흐른다(같은 비트는 이어져도 된다). hook 은 첫 문장 하나, action 은 마지막 */
export const BEATS = ['hook', 'tension', 'point', 'payoff', 'action'] as const;
export type Beat = (typeof BEATS)[number];
export const HookSchema = z.object({
  hooks: z
    .array(z.object({ type: z.enum(HOOK_TYPES), say: z.string().min(1).max(80), on_screen: z.string().min(1).max(40), first_scene: z.string().min(1).max(120) }))
    .min(1)
    .max(6),
});
export type HookOut = z.infer<typeof HookSchema>;
export type Hook = HookOut['hooks'][number];

const Gloss = z.object({ sentence: z.string().min(1).max(200), term: z.string().min(1).max(40) });
const Sentence = z.object({ say: z.string().min(1).max(120), on_screen: z.string().max(40).nullable() });
/**
 * 대본 v2 부터는 문장마다 beat · shot 이 **필수**인 스키마를 따로 넘긴다. 한 스키마에 선택 칸으로 두었더니 v1 프롬프트에도
 * 모델이 칸을 반쯤 채워 뼈대 규칙에 걸리고 저장이 줄었다(2026-12-09 측정: AI 생성 대본 저장 1/4) — 판에 맞는 스키마만 보인다
 */
export const ScriptSchemaV1 = z.object({ sentences: z.array(Sentence).min(1).max(20), cover: z.string().min(1).max(60), glosses: z.array(Gloss).max(5) });
export const ScriptSchemaV2 = ScriptSchemaV1.extend({ sentences: z.array(Sentence.extend({ beat: z.enum(BEATS), shot: z.string().max(120) })).min(1).max(20) });
export const ScriptSchema = ScriptSchemaV1;
/** 규칙 · 화면이 다루는 모양 — v1 결과엔 beat · shot 이 없다 */
export type ScriptOut = { sentences: Array<z.infer<typeof Sentence> & { beat?: Beat; shot?: string | null }>; cover: string; glosses: Array<z.infer<typeof Gloss>> };
/** 프롬프트 판이 비트 · 장면을 내는가 — v1 만 아니다(새 판은 v2 의 모양을 잇는다) */
const structuredVersion = (version: string) => version !== 'v1';

const issue = (where: string, code: string, message: string): Issue => ({ level: 'error', code, where, message, from: 'rule' });
const chars = (s: string) => [...s].length;
/** 소리 내 읽는 글자 수 — 공백 · 문장부호 · 기호(이모지 포함)는 세지 않는다 */
export const spokenChars = (s: string) => [...normalizeForQuote(s)].length;

export interface ScriptContext {
  source: string;
  grounding: GroundingSources;
  commonTerms: string[];
  profileText: string;
}

/** 소재: 붙여 넣은 글, 또는 만든 카드 세트의 소재 원문(+ 메모) */
export function scriptContext(db: Db, brandId: number, input: { source: string | null; setId: number | null }): ScriptContext {
  let source = input.source?.trim() ?? '';
  let memo: string | null = null;
  if (!source && input.setId !== null) {
    const set = getSet(db, input.setId);
    if (!set || set.brandId !== brandId) throw new FlowError('카드 세트를 찾지 못했어요.', '「만들기」에서 세트를 고른 뒤 다시 하세요.');
    const row = db.prepare('SELECT body, memo FROM sources WHERE id = ?').get(set.sourceId) as { body: string; memo: string | null } | undefined;
    source = row?.body ?? '';
    memo = row?.memo ?? null;
  }
  if (source.length < 20) throw new FlowError('소재가 너무 짧아요.', '릴스로 말할 내용(메모 · 정리한 글)을 20자 이상 붙여 넣거나 만든 카드 세트를 고르세요.');
  const profile = profileForGeneration(db, brandId);
  return {
    source: memo ? `${source}\n\n[메모] ${memo}` : source,
    grounding: { source: [source], brand: profileGroundingTexts(profile), userInput: memo ? [memo] : [] },
    commonTerms: commonEnglishTerms(db),
    profileText: formatProfileForPrompt(profile),
  };
}

const groundIssues = (c: ScriptContext, where: string, text: string): Issue[] =>
  findUngrounded(text, c.grounding, c.commonTerms).map((u) => issue(where, u.kind === 'number' ? 'number_not_in_source' : 'english_not_in_source', `소재 · 프로필에 없는 ${u.kind === 'number' ? '숫자' : '영문 이름'} "${u.value}" 을(를) 썼습니다.`));

export function hookRules(c: ScriptContext, s: Settings): Rule<HookOut>[] {
  const hasNumber = numbersIn(c.source).length > 0;
  return [
    (d) =>
      d.hooks.flatMap((h, i) => {
        const w = `hooks.${i}`;
        const out: Issue[] = [...groundIssues(c, `${w}.say`, h.say), ...groundIssues(c, `${w}.on_screen`, h.on_screen), ...groundIssues(c, `${w}.first_scene`, h.first_scene)];
        if (h.type === 'number' && !hasNumber) out.push(issue(`${w}.type`, 'number_hook_without_number', '소재에 숫자가 없어 숫자 원형은 쓸 수 없습니다. 이 후보를 빼세요.'));
        if (chars(h.say) > s.hookSayMax) out.push(issue(`${w}.say`, 'hook_too_long', `훅 말은 ${s.hookSayMax}자 안쪽으로(지금 ${chars(h.say)}자).`));
        if (chars(h.on_screen) > s.screenMax) out.push(issue(`${w}.on_screen`, 'screen_too_long', `화면 글자는 ${s.screenMax}자 안쪽으로(지금 ${chars(h.on_screen)}자).`));
        if (h.on_screen.includes('\n')) out.push(issue(`${w}.on_screen`, 'screen_multiline', '훅 화면 글자는 한 줄로 쓰세요.'));
        return out;
      }),
    // 원형을 섞는다(교훈 2) — 같은 원형 둘은 하나를 빼게 한다
    (d) => d.hooks.flatMap((h, i) => (d.hooks.findIndex((x) => x.type === h.type) < i ? [issue(`hooks.${i}.type`, 'hook_type_repeated', `원형 「${h.type}」 후보가 이미 있습니다. 다른 원형으로 쓰거나 빼세요.`)] : [])),
  ];
}

/**
 * 「1시 40분」처럼 시각 · 걸린 시간 두 숫자를 붙여 쓰면 시각(1:40)으로 읽힌다 — 숫자 하나하나는 소재에 있어 근거 규칙은 통과한다.
 * 계기(2026-12-01 자기 평가 v4 측정): 「주말 1시 40분 / 갈 만할까?」 표지가 저장됐다(소재: 주말 오후 1시에 40분을 기다렸다).
 * 소재에 같은 「N시 M분」이 있으면(진짜 시각) 통과
 */
const CLOCK = /(\d{1,2})\s*시\s*(\d{1,2})\s*분/g;
export function clockLikeIssues(c: ScriptContext, where: string, text: string): Issue[] {
  const src = [...c.grounding.source, ...(c.grounding.userInput ?? [])].map(normalizeForQuote).join('\n');
  return [...text.matchAll(CLOCK)]
    .filter((m) => !src.includes(`${m[1]}시${m[2]}분`))
    .map((m) => issue(where, 'reads_as_clock', `「${m[0]}」은 시각(${m[1]}:${m[2]!.padStart(2, '0')})으로 읽혀요 — 소재에 없는 시각이에요. 시각과 걸린 시간이면 「${m[1]}시 · ${m[2]}분 대기」처럼 나눠 쓰세요.`));
}

export function scriptRules(c: ScriptContext, s: Settings, hook: Hook): Rule<ScriptOut>[] {
  return [
    // 붙여 쓴 시각처럼 읽히는 숫자 — 말 · 화면 글자 · 표지 모두
    (d) => [
      ...d.sentences.flatMap((x, i) => [...clockLikeIssues(c, `sentences.${i}.say`, x.say), ...(x.on_screen ? clockLikeIssues(c, `sentences.${i}.on_screen`, x.on_screen) : [])]),
      ...clockLikeIssues(c, 'cover', d.cover),
    ],
    (d) => structureIssues(d, s),
    (d) => {
      const out: Issue[] = [];
      d.sentences.forEach((x, i) => {
        out.push(...groundIssues(c, `sentences.${i}.say`, x.say));
        if (x.shot) out.push(...groundIssues(c, `sentences.${i}.shot`, x.shot));
        if (x.on_screen) out.push(...groundIssues(c, `sentences.${i}.on_screen`, x.on_screen));
        if (chars(x.say) > s.sayMax) out.push(issue(`sentences.${i}.say`, 'sentence_too_long', `한 문장은 ${s.sayMax}자 안쪽으로 — 길면 두 장면으로 나누세요(지금 ${chars(x.say)}자).`));
        if (x.on_screen && chars(x.on_screen) > s.screenMax) out.push(issue(`sentences.${i}.on_screen`, 'screen_too_long', `화면 글자는 ${s.screenMax}자 안쪽으로(지금 ${chars(x.on_screen)}자).`));
      });
      out.push(...groundIssues(c, 'cover', d.cover));
      if (chars(d.cover.replace(/\n/g, '')) > s.coverMax || d.cover.split('\n').length > 3) out.push(issue('cover', 'cover_too_long', `표지 문구는 세 줄 · ${s.coverMax}자 안쪽으로.`));
      // 고른 훅을 그대로 첫 문장으로(사용자가 고른 것) — 공백 · 문장부호 차이는 같은 것으로
      if (normalizeForQuote(d.sentences[0]?.say ?? '') !== normalizeForQuote(hook.say)) out.push(issue('sentences.0.say', 'hook_changed', `첫 문장은 고른 훅 「${hook.say}」를 글자 그대로 쓰세요.`));
      if (d.sentences.length < s.minSentences || d.sentences.length > s.maxSentences) out.push(issue('sentences', 'sentence_count', `문장은 ${s.minSentences}~${s.maxSentences}개로(지금 ${d.sentences.length}개).`));
      const sec = estimateSeconds(d.sentences.map((x) => x.say), s.charsPerSec);
      if (sec < s.minSeconds || sec > s.maxSeconds) out.push(issue('sentences', 'duration_out_of_range', `읽는 길이가 약 ${sec.toFixed(1)}초예요 — ${s.minSeconds}~${s.maxSeconds}초가 되게 ${sec < s.minSeconds ? '내용을 더하세요(소재에 있는 것만)' : '문장을 줄이세요'}.`));
      const text = normalizeForQuote(d.sentences.map((x) => x.say).join('\n'));
      const src = c.grounding.source.map(normalizeForQuote);
      d.glosses.forEach((g, j) => {
        if (!text.includes(normalizeForQuote(g.sentence))) out.push(issue(`glosses.${j}`, 'gloss_not_in_script', `표시한 풀이 문장이 대본에 없습니다: "${g.sentence.slice(0, 40)}".`));
        if (!src.some((x) => x.includes(normalizeForQuote(g.term)))) out.push(issue(`glosses.${j}`, 'gloss_term_not_in_source', `풀이한 용어 "${g.term}" 이 소재 원문에 없습니다.`));
      });
      return out;
    },
  ];
}

/**
 * 뼈대 규칙(대본 v2) — 비트가 하나라도 있으면 모든 문장에 있어야 하고, 훅 → 긴장 → 핵심 → 결과 → 행동 순서로만 흐른다.
 * 첫 핵심까지 읽는 시간 · 핵심 개수 · 긴장 길이 · 장면 지시(문장마다, 바로 앞과 같은 장면 금지)를 본다
 */
export function structureIssues(d: ScriptOut, s: Settings): Issue[] {
  const xs = d.sentences;
  if (!xs.some((x) => x.beat !== undefined || x.shot !== undefined)) return [];
  const out: Issue[] = [];
  const order = (b: Beat) => BEATS.indexOf(b);
  xs.forEach((x, i) => {
    const w = `sentences.${i}`;
    if (!x.beat) return void out.push(issue(`${w}.beat`, 'beat_missing', '문장마다 비트(hook · tension · point · payoff · action)를 붙이세요.'));
    if (i === 0 && x.beat !== 'hook') out.push(issue(`${w}.beat`, 'beat_first_not_hook', '첫 문장의 비트는 hook 이어야 해요.'));
    if (i > 0 && x.beat === 'hook') out.push(issue(`${w}.beat`, 'beat_hook_repeated', 'hook 은 첫 문장 하나뿐이에요 — 이 문장은 tension 이나 point 로.'));
    const prev = xs[i - 1]?.beat;
    if (prev && order(x.beat) < order(prev)) out.push(issue(`${w}.beat`, 'beat_order', `비트는 hook → tension → point → payoff → action 순서로만 가요(앞 문장 ${prev} 뒤에 ${x.beat}).`));
    const shot = x.shot?.trim() ?? '';
    if (!shot) out.push(issue(`${w}.shot`, 'shot_missing', '문장마다 그때 화면에 보일 것(shot)을 한 줄로 쓰세요.'));
    else {
      if (chars(shot) > s.shotMax) out.push(issue(`${w}.shot`, 'shot_too_long', `장면 지시는 ${s.shotMax}자 안쪽 한 줄로(지금 ${chars(shot)}자).`));
      const before = xs[i - 1]?.shot?.trim();
      if (before && normalizeForQuote(before) === normalizeForQuote(shot)) out.push(issue(`${w}.shot`, 'shot_repeated', '바로 앞 문장과 같은 장면이에요 — 문장마다 보이는 것을 바꾸세요(구도 · 대상 · 화면 글자 중 하나라도).'));
    }
  });
  if (xs.length && xs[xs.length - 1]!.beat && xs[xs.length - 1]!.beat !== 'action') out.push(issue(`sentences.${xs.length - 1}.beat`, 'beat_last_not_action', '마지막 문장의 비트는 action(지금 할 일 한 줄 또는 질문)이어야 해요.'));
  const points = xs.filter((x) => x.beat === 'point').length;
  if (points < s.minPoints) out.push(issue('sentences', 'beat_too_few_points', `핵심(point) 문장이 ${s.minPoints}개는 있어야 해요(지금 ${points}개).`));
  const tension = xs.filter((x) => x.beat === 'tension').length;
  if (tension > s.maxTension) out.push(issue('sentences', 'beat_tension_too_long', `문제 · 긴장(tension) 문장은 ${s.maxTension}개까지 — 본론이 늦어져요(지금 ${tension}개).`));
  const firstPoint = xs.findIndex((x) => x.beat === 'point');
  if (firstPoint > 0) {
    const sec = estimateSeconds(xs.slice(0, firstPoint).map((x) => x.say), s.charsPerSec);
    if (sec > s.maxSecondsToPoint) out.push(issue(`sentences.${firstPoint}`, 'point_too_late', `첫 핵심까지 약 ${sec.toFixed(1)}초 — ${s.maxSecondsToPoint}초 안에 첫 핵심이 나오게 앞을 줄이세요.`));
  }
  return out;
}

/** 글자로 쓴 「\n」(역슬래시 + n) — 표지는 줄바꿈으로, 한 줄짜리 칸은 빈칸으로. 뜻은 그대로 두고 모양만 */
const LITERAL_NL = /\\n/g;
export function normalizeScript(d: ScriptOut): ScriptOut {
  return {
    ...d,
    cover: d.cover.replace(LITERAL_NL, '\n'),
    sentences: d.sentences.map((x) => ({ ...x, say: x.say.replace(LITERAL_NL, ' ').trim(), on_screen: x.on_screen === null ? null : x.on_screen.replace(LITERAL_NL, ' ').trim(), ...(x.shot ? { shot: x.shot.replace(LITERAL_NL, ' ').trim() } : {}) })),
    glosses: d.glosses.map((g) => ({ ...g, sentence: g.sentence.replace(LITERAL_NL, ' ').trim() })),
  };
}

export const estimateSeconds = (says: string[], charsPerSec: number) => says.reduce((n, x) => n + spokenChars(x), 0) / charsPerSec;

type Settings = ReturnType<typeof scriptSettings>;
export const scriptSettings = (db: Db) => getSetting(db, 'reels.script');

export type HooksResult = { status: 'done'; hooks: Hook[]; calls: number; rewrites: number } | { status: 'failed'; errors: string[]; calls: number; rewrites: number };

export async function generateHooks(ai: AiService, brandId: number, input: { source: string | null; setId: number | null }, job?: JobContext): Promise<HooksResult> {
  const c = scriptContext(ai.db, brandId, input);
  const s = scriptSettings(ai.db);
  // hook_say_max 는 v2 부터 — v1 에는 없는 변수라 optional
  const prompt = loadPrompt(ai.db, 'reel_hooks', { source: c.source, profile: c.profileText, screen_max: String(s.screenMax), hook_say_max: String(s.hookSayMax) }, undefined, ['hook_say_max']);
  const r = await generateChecked(
    ai,
    {
      task: 'reel_hooks',
      prompt: prompt.text,
      promptRef: prompt.ref,
      schema: HookSchema,
      rules: hookRules(c, s),
      selfReview: false,
      // 걸린 후보만 빼면 되면 다시 쓰지 않는다 — 남는 후보가 둘 이상일 때
      acceptByDropping: (errors, d) => d.hooks.length - new Set(errors.map((e) => e.where?.split('.')[1])).size >= 2,
      signal: job?.signal,
    },
    job,
  );
  if (!r.ok) return { status: 'failed', errors: r.errors.map((e) => e.message), calls: r.calls, rewrites: r.rewrites };
  const bad = new Set(r.dropped.map((e) => e.where?.split('.')[1]));
  return { status: 'done', hooks: r.data.hooks.filter((_, i) => !bad.has(String(i))), calls: r.calls, rewrites: r.rewrites };
}

export type ScriptResult =
  | { status: 'done'; script: ScriptOut; seconds: number; calls: number; rewrites: number; warnings: string[] }
  | { status: 'failed'; errors: string[]; calls: number; rewrites: number };

export async function generateScript(ai: AiService, brandId: number, input: { source: string | null; setId: number | null; hook: Hook }, job?: JobContext): Promise<ScriptResult> {
  const c = scriptContext(ai.db, brandId, input);
  const s = scriptSettings(ai.db);
  // 고른 훅도 근거 규칙을 다시 건다 — 화면에서 고친 훅이 들어올 수 있어서(사용자 글이면 허용 출처 4번)
  const prompt = loadPrompt(ai.db, 'reel_script', {
    hook_say: input.hook.say,
    hook_screen: input.hook.on_screen,
    min_sentences: String(s.minSentences),
    max_sentences: String(s.maxSentences),
    min_seconds: String(s.minSeconds),
    max_seconds: String(s.maxSeconds),
    chars_per_sec: String(s.charsPerSec),
    say_max: String(s.sayMax),
    screen_max: String(s.screenMax),
    cover_max: String(s.coverMax),
    source: c.source,
    profile: c.profileText,
    // 아래는 v2(비트 · 장면)부터 — v1 에는 없어서 optional
    hook_scene: input.hook.first_scene,
    min_points: String(s.minPoints),
    max_tension: String(s.maxTension),
    max_seconds_to_point: String(s.maxSecondsToPoint),
    shot_max: String(s.shotMax),
  }, undefined, ['hook_scene', 'min_points', 'max_tension', 'max_seconds_to_point', 'shot_max']);
  const ctx = { ...c, grounding: { ...c.grounding, userInput: [...(c.grounding.userInput ?? []), input.hook.say, input.hook.on_screen, input.hook.first_scene] } };
  const r = await generateChecked(
    ai,
    { task: 'reel_script', prompt: prompt.text, promptRef: prompt.ref, schema: (structuredVersion(prompt.ref.version) ? ScriptSchemaV2 : ScriptSchemaV1) as z.ZodType<ScriptOut>, normalize: normalizeScript, rules: scriptRules(ctx, s, input.hook), reviewCriteria: loadPrompt(ai.db, 'reel_script_review', {}).text, signal: job?.signal },
    job,
  );
  if (!r.ok) return { status: 'failed', errors: r.errors.map((e) => e.message), calls: r.calls, rewrites: r.rewrites };
  return { status: 'done', script: r.data, seconds: Math.round(estimateSeconds(r.data.sentences.map((x) => x.say), s.charsPerSec) * 10) / 10, calls: r.calls, rewrites: r.rewrites, warnings: r.warnings.map((w) => w.message) };
}
