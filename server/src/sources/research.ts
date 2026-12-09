// 카드뉴스 소재 · 주제 리서치(사용자 「만든 글이 아니라 주제 리서치를 붙여」 2026-12-09, PRD FR-DS-2 일부를 앞당김).
// - AI 는 웹 검색 결과만 쓴다(페이지 열기 도구 끔). 앱은 페이지를 열지 않으므로 「그 페이지에 정말 그 말이 있는지」는 코드가 못 본다 → 화면에 「출처 확인」 링크
// - 코드가 보는 것: 사실 문장의 숫자 · 영문 이름이 그 사실의 검색 요약(snippet) · 제목 안에 있는가, 주소가 웹 주소인가, 겹치지 않는가
// - 찾은 사실은 바로 카드가 되지 않는다. 사용자가 고른 것만 소재 원문(「카드로 만들 글」)이 되고, 그 뒤는 지금 카드 흐름의 근거 규칙 그대로
import { z } from 'zod';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { commonEnglishTerms, getSetting } from '../config.ts';
import { hostOf } from '../activities/lookup.ts';
import { localDate } from '../activities/dates.ts';
import { findUngrounded, normalizeForQuote } from '../rules/grounding.ts';
import type { Issue, Rule } from '../rules/types.ts';

export const ResearchSchema = z.object({
  facts: z
    .array(
      z.object({
        text: z.string().min(1).max(300),
        snippet: z.string().min(1).max(600),
        url: z.string().min(1).max(500),
        title: z.string().min(1).max(200),
        date: z.string().max(20).nullable(),
      }),
    )
    .max(15),
});
type ResearchOut = z.infer<typeof ResearchSchema>;

const issue = (where: string, code: string, message: string): Issue => ({ level: 'error', code, where, message, from: 'rule' });

export function researchRules(max: number, common: readonly string[]): Rule<ResearchOut>[] {
  return [
    (d) => (d.facts.length > max ? [issue('facts', 'too_many', `사실은 ${max}개까지만 쓰세요.`)] : []),
    (d) => d.facts.flatMap((f, i) => (hostOf(f.url) ? [] : [issue(`facts.${i}.url`, 'bad_url', `"${f.url}" 은(는) 웹 주소가 아닙니다. 검색 결과의 주소를 그대로 쓰세요.`)])),
    // 사실 문장이 자기 근거(요약 글 · 제목)에 없는 숫자 · 영문 이름을 들고 오면 — 카드 단계의 근거 규칙과 같은 함수
    (d) =>
      d.facts.flatMap((f, i) =>
        findUngrounded(f.text, { source: [f.snippet, f.title] }, common).map((u) =>
          issue(`facts.${i}.text`, 'ungrounded_in_snippet', `사실 문장의 ${u.kind === 'number' ? '숫자' : '영문 이름'} "${u.value}" 이(가) 그 사실의 snippet · title 에 없습니다. 검색 결과에 보인 것만 쓰거나 빼세요.`),
        ),
      ),
    (d) => {
      const seen = new Set<string>();
      return d.facts.flatMap((f, i) => {
        const k = normalizeForQuote(f.text);
        if (seen.has(k)) return [issue(`facts.${i}.text`, 'duplicate', '같은 사실이 두 번 있습니다. 하나만 남기세요.')];
        seen.add(k);
        return [];
      });
    },
  ];
}

export interface Fact {
  text: string;
  snippet: string;
  url: string;
  host: string;
  title: string;
  date: string | null;
}
export type ResearchResult = { status: 'found'; topic: string; facts: Fact[] } | { status: 'failed'; errors: string[] };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function researchTopic(ai: AiService, topic: string, job?: JobContext): Promise<ResearchResult> {
  const db = ai.db;
  const max = getSetting(db, 'sources.researchMax');
  const today = localDate();
  const prompt = loadPrompt(db, 'topic_research', { topic, today, year: today.slice(0, 4), max: String(max) });
  const r = await generateChecked(
    ai,
    { task: 'topic_research', prompt: prompt.text, promptRef: prompt.ref, schema: ResearchSchema, web: 'search', rules: researchRules(max, commonEnglishTerms(db)), selfReview: false, signal: job?.signal },
    job,
  );
  if (!r.ok) return { status: 'failed', errors: r.errors.map((e) => e.message) };
  return {
    status: 'found',
    topic,
    facts: r.data.facts.map((f) => ({
      text: f.text.trim(),
      snippet: f.snippet.trim(),
      url: f.url.trim(),
      host: hostOf(f.url)!,
      title: f.title.trim(),
      // 모르는 날짜는 null(PRD 5장) — 모양이 틀린 날짜도 null
      date: f.date && DATE.test(f.date.trim()) ? f.date.trim() : null,
    })),
  };
}

/** 고른 조각 → 「카드로 만들 글」(소재 원문). 근거 대조가 이 글로 이뤄지므로 사실 문장과 그 근거(요약 · 제목)를 함께 싣는다 */
export interface SourcePiece {
  text: string;
  quote?: string | null;
  title: string;
  url: string;
  date?: string | null;
}
export function piecesToSource(heading: string, pieces: SourcePiece[]): string {
  const lines = [`[${heading}]`, ''];
  pieces.forEach((p, i) => {
    lines.push(`${i + 1}. ${p.text}`);
    if (p.quote && normalizeForQuote(p.quote) !== normalizeForQuote(p.text)) lines.push(`   원문: ${p.quote}`);
    lines.push(`   출처: ${p.title}${p.date ? ` (${p.date})` : ''} — ${p.url}`);
  });
  return lines.join('\n');
}
