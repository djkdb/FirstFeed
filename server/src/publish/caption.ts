// 중간 발표용 최소 캡션 (FR-PB-1 · 결정 2026-10-18): 첫 줄 + 핵심 몇 줄 + 해시태그. AI 1번 + 자기 평가.
// 근거 규칙(findUngrounded + 영문 약어 허용 목록)·풀이 표시 규칙은 카드와 똑같이. 해시태그 개수는 코드가 자른다(재작성 사유 아님).
// 제대로 된 캡션·고정 댓글·DM 은 FR-MK-7(F)
import { z } from 'zod';
import { env, getSetting } from '../config.ts';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { cardContext, profileBlock } from '../cards/context.ts';
import { ctaCaptionLine } from '../cards/cta.ts';
import { getSet, type GlossMark } from '../cards/store.ts';
import { findUngrounded, normalizeForQuote, numbersIn } from '../rules/grounding.ts';
import { datedNumberIssues, datedNumbers } from '../rules/dated.ts';
import type { Issue, Rule } from '../rules/types.ts';
import { getCaption, saveCaption, updateCaptionGlosses } from './store.ts';

const Gloss = z.object({ sentence: z.string().min(1).max(200), term: z.string().min(1).max(40) });
export const CaptionSchema = z.object({
  hook: z.string().min(1).max(80),
  lines: z.array(z.string().min(1).max(160)).min(1).max(5),
  hashtags: z.array(z.string().min(2).max(40)).max(30),
  glosses: z.array(Gloss).max(5),
});
export type CaptionOutput = z.infer<typeof CaptionSchema>;

const issue = (where: string, code: string, message: string): Issue => ({ level: 'error', code, where, message, from: 'rule' });

/** 해시태그 정리: 모양이 맞는 것만, 같은 것은 하나로, 상한까지만 (코드가 자른다) */
export function trimHashtags(tags: string[], max: number): { kept: string[]; cut: string[] } {
  const seen = new Set<string>();
  const ok = tags.map((t) => t.trim()).filter((t) => /^#[^\s#]+$/.test(t) && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
  return { kept: ok.slice(0, max), cut: ok.slice(max) };
}

/**
 * 근거: 소재·프로필·메모 + **이미 검증된 카드 글**(표지의 「5가지」 같은 개수가 여기 있다). 구조 숫자(카드 수)는 따로 허용하지 않는다 —
 * 카드 수를 허용했더니 지어낸 「3배」가 본문 카드 3장과 같아 통과했다(테스트로 발견, 카드 본문 때와 같은 함정)
 */
/** 댓글 유도 줄의 「하지 않은 약속」 — 자료 · DM 을 보내 준다는 미끼(계정 주인이 약속한 적 없다) */
const COMMENT_BAIT = /보내\s*드|드릴게|드려요|공유해\s*드|\bDM\b|디엠|댓글\s*(?:을\s*)?(?:남기|달|주시)면/i;

/**
 * 댓글 유도(FR-MK-7 · caption_min v2): 마지막 줄이 물음표로 끝나는 질문 한 개 · 하지 않은 약속 없음.
 * 「질문 한 개」는 물음표 수로만 센다 — 「뭐예요? 저는요?」 같은 두 질문을 막으려고(한 문장 안의 물음표 두 개도 같이 막힌다)
 */
export function commentPromptIssues(lines: string[]): Issue[] {
  const i = lines.length - 1;
  const last = (lines[i] ?? '').trim();
  const out: Issue[] = [];
  if (!/[?？]$/.test(last)) out.push(issue(`lines.${i}`, 'comment_question_missing', '마지막 줄을 보는 사람이 한 줄로 답할 수 있는 질문 한 문장으로 쓰고 물음표로 끝내세요.'));
  else if ((last.match(/[?？]/g) ?? []).length > 1) out.push(issue(`lines.${i}`, 'comment_question_many', '마지막 줄의 질문은 하나만 쓰세요.'));
  if (COMMENT_BAIT.test(last)) out.push(issue(`lines.${i}`, 'comment_bait', '「댓글 남기면 보내 드려요」처럼 계정 주인이 하지 않은 약속을 쓰지 마세요. 경험 · 생각을 묻는 질문만 쓰세요.'));
  return out;
}

/**
 * 댓글 키워드 마무리를 켠 세트(결정 2026-12-10): 마지막 줄(약속)은 코드가 붙이므로 AI 글에는 질문 규칙을 걸지 않고,
 * 대신 어느 줄에도 약속을 쓰지 않게 한다 — 약속은 사용자가 적은 한 줄뿐
 */
export function noBaitIssues(lines: string[]): Issue[] {
  return lines.flatMap((l, i) => (COMMENT_BAIT.test(l) ? [issue(`lines.${i}`, 'comment_bait', '보내 준다는 약속은 쓰지 마세요 — 마지막 줄은 앱이 사용자가 적은 키워드로 붙입니다.')] : []));
}

export function captionRules(c: ReturnType<typeof cardContext>, cardTexts: string[], bodyTexts: string[] = [], opts: { commentPrompt?: boolean; cta?: boolean } = {}): Rule<CaptionOutput>[] {
  return [
    (d) => (opts.cta ? noBaitIssues(d.lines) : opts.commentPrompt ? commentPromptIssues(d.lines) : []),
    (d) => {
      const out: Issue[] = [];
      const ground = (where: string, text: string) => {
        for (const u of findUngrounded(text, { ...c.grounding, source: [...c.grounding.source, ...cardTexts], structural: [] }, c.commonTerms))
          out.push(issue(where, u.kind === 'number' ? 'number_not_in_source' : 'english_not_in_source', `소재·카드·프로필·메모에 없는 ${u.kind === 'number' ? '숫자' : '영문 이름'} "${u.value}" 을(를) 썼습니다.`));
      };
      ground('hook', d.hook);
      d.lines.forEach((l, i) => ground(`lines.${i}`, l));
      // 영문 해시태그도 지어낸 이름이 될 수 있어 같은 대조를 건다 (#claudecode 처럼 원문에 있으면 통과)
      ground('hashtags', d.hashtags.map((t) => t.replace(/^#/, '')).join(' '));
      d.hashtags.forEach((t, i) => {
        if (!/^#[^\s#]+$/.test(t.trim())) out.push(issue(`hashtags.${i}`, 'hashtag_format', `해시태그 "${t}" 는 '#' 으로 시작하고 띄어쓰기 없이 쓰세요.`));
      });
      // 풀이 표시: 카드와 같은 규칙 — 표시한 문장이 캡션에 있는가, 풀이하는 용어가 소재 원문에 있는가
      const text = normalizeForQuote([d.hook, ...d.lines].join('\n'));
      const src = c.grounding.source.map(normalizeForQuote);
      d.glosses.forEach((g, j) => {
        if (!text.includes(normalizeForQuote(g.sentence))) out.push(issue(`glosses.${j}`, 'gloss_not_in_card', `표시한 풀이 문장이 캡션에 없습니다: "${g.sentence.slice(0, 40)}".`));
        if (!src.some((x) => x.includes(normalizeForQuote(g.term)))) out.push(issue(`glosses.${j}`, 'gloss_term_not_in_source', `풀이한 용어 "${g.term}" 이 소재 원문에 없습니다. 소재에 나온 용어만 풀이하세요.`));
      });
      // 기준일 숫자(결정 2026-10-18 · B): 캡션에만 나온 것은 캡션이 지킨다 — 본문 카드에 나온 숫자는 본문 규칙이 이미 지켰다
      // 본문 카드만 — 표지는 기준일 예외라, 표지에만 나온 숫자를 「본문이 지켰다」고 보면 아무 곳에도 기준일이 없을 수 있다
      const inCards = new Set(bodyTexts.flatMap((t) => numbersIn(t)));
      for (const p of datedNumberIssues([{ where: 'caption', text: [d.hook, ...d.lines].join('\n') }], datedNumbers(c.source.body), inCards))
        out.push(issue(p.where, 'dated_number_without_date', `"${p.number}" 은 소재에서 「${p.date.text} 기준」 숫자입니다. 캡션에 기준일(${p.date.text})을 같이 쓰세요.`));
      return out;
    },
  ];
}

export type CaptionResult = { status: 'saved'; calls: number; rewrites: number; cutHashtags: string[] } | { status: 'failed'; errors: string[]; calls: number; rewrites: number };

export async function generateCaption(ai: AiService, brandId: number, setId: number, job?: JobContext, dataDir = env.dataDir): Promise<CaptionResult> {
  const set = getSet(ai.db, setId);
  if (!set) return { status: 'failed', errors: ['카드 세트를 찾지 못했습니다.'], calls: 0, rewrites: 0 };
  const c = cardContext(ai.db, brandId, set.sourceId, dataDir);
  const max = getSetting(ai.db, 'publish.maxHashtags');
  const cards = set.cards
    .map((x) => `${x.idx + 1}. [${x.kind}] ${Object.entries(x.content).filter(([k, v]) => typeof v === 'string' && k !== 'kind').map(([, v]) => String(v).replace(/\n/g, ' / ')).join(' | ')}`)
    .join('\n');
  const prompt = loadPrompt(ai.db, 'caption_min', { max_hashtags: String(max), cards, profile: profileBlock(c), memo: c.source.memo ?? '(없음)', source: c.source.body });
  const cardTexts = set.cards.map((x) => Object.values(x.content).filter((v): v is string => typeof v === 'string').join('\n'));
  const bodyTexts = set.cards.filter((x) => x.kind === 'body').map((x) => Object.values(x.content).filter((v): v is string => typeof v === 'string').join('\n'));
  const r = await generateChecked(
    ai,
    { task: 'caption_min', prompt: prompt.text, promptRef: prompt.ref, schema: CaptionSchema, rules: captionRules(c, cardTexts, bodyTexts, { commentPrompt: getSetting(ai.db, 'publish.captionCommentPrompt'), cta: set.cta !== null }), reviewCriteria: loadPrompt(ai.db, 'caption_min_review', {}).text, signal: job?.signal },
    job,
  );
  if (!r.ok) return { status: 'failed', errors: r.errors.map((e) => `[${e.code}] ${e.where ?? ''} ${e.message}`), calls: r.calls, rewrites: r.rewrites };
  const { kept, cut } = trimHashtags(r.data.hashtags, max);
  // 댓글 키워드 마무리: 약속 줄은 AI 가 아니라 코드가 사용자 값으로 붙인다
  const lines = set.cta ? [...r.data.lines, ctaCaptionLine(set.cta)] : r.data.lines;
  saveCaption(ai.db, { setId, hook: r.data.hook, lines, hashtags: kept, glosses: r.data.glosses, edited: false }, job?.jobId ?? null);
  return { status: 'saved', calls: r.calls, rewrites: r.rewrites, cutHashtags: cut };
}

/**
 * 캡션을 사용자가 직접 고친다 — 사용자 글(허용 출처 4번)이라 근거 규칙은 걸지 않고, 해시태그 정리(모양·개수)만.
 * 고친 글 전체가 사용자 글이 되므로 풀이 표시는 남기지 않는다
 */
export function editCaption(db: Parameters<typeof saveCaption>[0], setId: number, input: { hook: string; lines: string[]; hashtags: string[] }): { cut: string[] } {
  const { kept, cut } = trimHashtags(input.hashtags, getSetting(db, 'publish.maxHashtags'));
  saveCaption(db, { setId, hook: input.hook.trim(), lines: input.lines.map((l) => l.trim()).filter(Boolean), hashtags: kept, glosses: [], edited: true }, null);
  return { cut };
}

export function checkCaptionGloss(db: Parameters<typeof saveCaption>[0], setId: number, sentence: string, checked: boolean): GlossMark[] | null {
  const cap = getCaption(db, setId);
  if (!cap || !cap.glosses.some((g) => g.sentence === sentence)) return null;
  const next = cap.glosses.map((g) => (g.sentence === sentence ? { ...g, checkedAt: checked ? new Date().toISOString() : null } : g));
  updateCaptionGlosses(db, setId, next);
  return next;
}
