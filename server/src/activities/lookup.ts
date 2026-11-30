// 활동 이름 → 공고 찾기 → 공고 글에서 활동 칸 채우기(사용자 제안 · 결정 2026-11-30).
// - 찾기: AI 는 웹 검색 결과(제목 · 주소)만 쓴다(페이지 열기 도구 끔). 결과는 코드가 대조할 수 없어 「확인 안 됨」 후보로만 보인다
// - 채우기: 사용자가 붙여넣은 공고 글, 또는 사람이 약관을 확인해 허용 목록에 넣은 사이트만 앱이 받아 온 글에서.
//   칸마다 원문 조각을 코드가 대조하고, 날짜는 코드가 조각에서 읽는다. 걸린 칸은 비운다. 결과는 저장하지 않고 폼 초안으로만 돌려준다(사람이 확인해 저장)
// 링커리어는 이용약관이 「자동화 프로그램 … 기계적 수단을 이용하여 서비스에 접근」을 금지해서 허용 목록에 넣지 않는다
import { z } from 'zod';
import type { AiService, JobContext } from '../ai/adapter.ts';
import { generateChecked } from '../ai/loop.ts';
import { loadPrompt } from '../ai/prompts.ts';
import { commonEnglishTerms, getSetting } from '../config.ts';
import type { Db } from '../db/index.ts';
import { FlowError } from '../identity/flow.ts';
import { findUngrounded, quoteInSources } from '../rules/grounding.ts';
import type { Issue, Rule } from '../rules/types.ts';
import { localDate, periodFrom } from './dates.ts';

// ---------- 찾기 ----------

export const SearchSchema = z.object({
  candidates: z
    .array(z.object({ title: z.string().min(1).max(200), url: z.string().min(1).max(500), org: z.string().max(100).nullable(), why: z.string().max(200) }))
    .max(10),
});
type SearchOut = z.infer<typeof SearchSchema>;

const issue = (where: string, code: string, message: string): Issue => ({ level: 'error', code, where, message, from: 'rule' });

/** http(s) 주소의 호스트(소문자) — 아니면 null */
export function hostOf(url: string): string | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** 허용 목록의 호스트와 글자 그대로 같을 때만(하위 도메인도 따로 넣어야 한다 — 약관은 사이트마다 다르니) */
export const fetchAllowed = (db: Db, url: string) => {
  const h = hostOf(url);
  return h !== null && url.trim().startsWith('https://') && getSetting(db, 'activities.fetchAllowedHosts').map((x) => x.toLowerCase()).includes(h);
};

export function searchRules(max: number): Rule<SearchOut>[] {
  return [
    (d) => (d.candidates.length > max ? [issue('candidates', 'too_many', `후보는 ${max}개까지만 쓰세요.`)] : []),
    (d) => d.candidates.flatMap((c, i) => (hostOf(c.url) ? [] : [issue(`candidates.${i}.url`, 'bad_url', `"${c.url}" 은(는) 웹 주소가 아닙니다. 검색 결과의 주소를 그대로 쓰세요.`)])),
  ];
}

export interface Candidate {
  title: string;
  url: string;
  host: string;
  org: string | null;
  why: string;
  /** 앱이 받아 와도 되는 사이트(허용 목록) — 아니면 사용자가 링크를 열어 글을 붙여넣는다 */
  fetchable: boolean;
}
export type SearchResult = { status: 'found'; candidates: Candidate[] } | { status: 'failed'; errors: string[] };

export async function searchActivity(ai: AiService, q: { name: string; org: string | null }, job?: JobContext): Promise<SearchResult> {
  const db = ai.db;
  const max = getSetting(db, 'activities.searchMax');
  const today = localDate();
  // today · year 는 v2 부터 쓴다(v1 에는 없어도 되게 — 전/후 비교용)
  const prompt = loadPrompt(db, 'activity_search', { name: q.name, org_line: q.org ? `(주최: ${q.org})` : '', max: String(max), today, year: today.slice(0, 4) }, undefined, ['today', 'year']);
  const r = await generateChecked(ai, { task: 'activity_search', prompt: prompt.text, promptRef: prompt.ref, schema: SearchSchema, web: 'search', rules: searchRules(max), selfReview: false, signal: job?.signal }, job);
  if (!r.ok) return { status: 'failed', errors: r.errors.map((e) => e.message) };
  const seen = new Set<string>();
  const candidates = r.data.candidates
    .map((c) => ({ title: c.title.trim(), url: c.url.trim(), host: hostOf(c.url)!, org: c.org?.trim() || null, why: c.why.trim(), fetchable: fetchAllowed(db, c.url) }))
    .filter((c) => !seen.has(c.url) && seen.add(c.url));
  return { status: 'found', candidates };
}

// ---------- 공고 페이지 받기(허용 목록만) ----------

/** HTML → 읽을 글. 스크립트 · 스타일은 빼고 줄 나눔은 블록 태그에서 */
export function htmlToText(html: string): string {
  const ent: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
  return html
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+\d*);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ent[e.toLowerCase()] ?? m)))
    .replace(/[ \t\f\r]+/g, ' ')
    .replace(/ *\n[\s]*/g, '\n')
    .trim();
}

/**
 * 허용 목록 사이트의 공고 페이지 한 번 받기. https 만 · 다른 주소로 옮기면(리디렉션) 따라가지 않는다 · 크기 · 시간 제한.
 * 로그인 · 쿠키 없이 사람이 브라우저로 여는 것과 같은 한 번의 요청만 보낸다
 */
export async function fetchPageText(db: Db, url: string, fetchFn: typeof fetch = fetch): Promise<string> {
  if (!fetchAllowed(db, url)) throw new FlowError('이 사이트는 앱이 직접 열지 않아요.', '「링크 열기」로 공고를 열어 글을 복사해 붙여넣어 주세요.');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), getSetting(db, 'activities.fetchTimeoutMs'));
  try {
    const res = await fetchFn(url.trim(), { redirect: 'manual', signal: ctl.signal, headers: { accept: 'text/html' } }).catch(() => null);
    if (!res) throw new FlowError('공고 페이지를 받지 못했어요.', '인터넷 연결을 확인하거나, 링크를 열어 글을 붙여넣어 주세요.');
    if (res.status >= 300 && res.status < 400) throw new FlowError('공고 페이지가 다른 주소로 옮겨졌어요.', '링크를 열어 글을 복사해 붙여넣어 주세요.');
    if (!res.ok) throw new FlowError(`공고 페이지를 받지 못했어요(HTTP ${res.status}).`, '링크를 열어 글을 복사해 붙여넣어 주세요.');
    const type = res.headers.get('content-type') ?? '';
    if (!/text\/html|text\/plain/i.test(type)) throw new FlowError('공고가 웹 페이지가 아니에요(그림 · PDF 등).', '공고를 열어 글을 복사해 붙여넣거나, 캡처로 공지 넣기를 쓰세요.');
    const max = getSetting(db, 'activities.fetchMaxBytes');
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length > max) throw new FlowError('공고 페이지가 너무 커요.', '링크를 열어 공고 부분만 복사해 붙여넣어 주세요.');
    const raw = new TextDecoder('utf-8').decode(buf);
    return /text\/html/i.test(type) ? htmlToText(raw) : raw;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- 채우기 ----------

const Quoted = z.object({ text: z.string().min(1).max(200), quote: z.string().min(1).max(500) });
export const FillSchema = z.object({
  name: Quoted.nullable(),
  org: Quoted.nullable(),
  period_quote: z.string().max(300).nullable(),
  contact: Quoted.nullable(),
  marks: z.array(Quoted).max(20),
});
export type FillOut = z.infer<typeof FillSchema>;

export function fillRules(text: string, commonTerms: readonly string[]): Rule<FillOut>[] {
  const src = [text];
  const quoted = (where: string, q: string) => (quoteInSources(q, src) ? [] : [issue(where, 'quote_not_in_source', `인용 "${q}" 이(가) 공고 원문에 없습니다. 원문의 글을 그대로 옮기세요.`)]);
  // 이름 · 기관 · 연락처 · 표기는 원문에 글자로 있어야 한다(요약 · 바꿔 쓰기 금지 — 한 글자 다른 연락처는 쓸모가 없다)
  const literal = (where: string, t: string) => (quoteInSources(t, src) ? [] : [issue(where, 'text_not_in_source', `"${t}" 이(가) 공고 원문에 없습니다. 원문에 적힌 그대로 쓰세요.`)]);
  const grounded = (where: string, t: string) =>
    findUngrounded(t, { source: src }, commonTerms).map((u) => issue(where, u.kind === 'number' ? 'number_not_in_source' : 'english_not_in_source', `공고에 없는 ${u.kind === 'number' ? '숫자' : '영문'} "${u.value}" 을(를) 썼습니다.`));
  return [
    (d) => {
      const out: Issue[] = [];
      for (const f of ['name', 'org', 'contact'] as const) {
        const v = d[f];
        if (v) out.push(...quoted(f, v.quote), ...literal(f, v.text), ...grounded(f, v.text));
      }
      if (d.period_quote !== null) out.push(...quoted('period_quote', d.period_quote));
      d.marks.forEach((m, j) => out.push(...quoted(`marks.${j}`, m.quote), ...literal(`marks.${j}`, m.text)));
      return out;
    },
  ];
}

/** 재작성 뒤에도 걸린 칸만 비운다 */
export function salvageFill(d: FillOut, errors: Issue[]): { data: FillOut; dropped: number } {
  const hit = new Set(errors.map((e) => e.where ?? ''));
  let dropped = 0;
  const drop = <T>(key: string, v: T): T | null => (hit.has(key) && v !== null ? (dropped++, null) : v);
  const marks = d.marks.filter((_, j) => !hit.has(`marks.${j}`));
  dropped += d.marks.length - marks.length;
  return { data: { name: drop('name', d.name), org: drop('org', d.org), period_quote: drop('period_quote', d.period_quote), contact: drop('contact', d.contact), marks }, dropped };
}

/** 폼에 넣을 초안 — 칸마다 원문 조각을 같이(화면이 「원문 …」으로 보인다). 저장하지 않는다 */
export interface ActivityDraft {
  name: string | null;
  org: string | null;
  startsOn: string | null;
  endsOn: string | null;
  contact: string | null;
  marks: string[];
  sourceUrl: string | null;
  quotes: { name: string | null; org: string | null; period: string | null; contact: string | null; marks: string[] };
  /** 원문에서 찾지 못해 비운 칸 수 */
  dropped: number;
}
export type FillResult = { status: 'filled'; draft: ActivityDraft } | { status: 'failed'; errors: string[] };

export async function fillFromText(ai: AiService, text: string, sourceUrl: string | null, job?: JobContext, today: string = localDate()): Promise<FillResult> {
  const db = ai.db;
  const prompt = loadPrompt(db, 'activity_fill', { text });
  const rules = fillRules(text, commonEnglishTerms(db));
  const r = await generateChecked(ai, { task: 'activity_fill', prompt: prompt.text, promptRef: prompt.ref, schema: FillSchema, rules, selfReview: false, signal: job?.signal }, job);
  let data: FillOut;
  let dropped = 0;
  if (r.ok) data = r.data;
  else {
    const s = salvageFill(r.rejected, r.errors);
    if (rules.flatMap((rule) => rule(s.data)).some((i) => i.level === 'error')) return { status: 'failed', errors: r.errors.map((e) => e.message) };
    data = s.data;
    dropped = s.dropped;
  }
  const period = periodFrom(data.period_quote, today);
  return {
    status: 'filled',
    draft: {
      name: data.name?.text.trim() ?? null,
      org: data.org?.text.trim() ?? null,
      startsOn: period?.start ?? null,
      endsOn: period?.end ?? null,
      contact: data.contact?.text.trim() ?? null,
      marks: data.marks.map((m) => m.text.trim()),
      sourceUrl,
      quotes: { name: data.name?.quote ?? null, org: data.org?.quote ?? null, period: data.period_quote, contact: data.contact?.quote ?? null, marks: data.marks.map((m) => m.quote) },
      dropped,
    },
  };
}

/** 허용 목록 사이트면 앱이 받아서, 아니면 막는다(부르는 쪽이 붙여넣은 글로 fillFromText) */
export async function fillFromUrl(ai: AiService, url: string, job?: JobContext, fetchFn?: typeof fetch, today?: string): Promise<FillResult> {
  const text = await fetchPageText(ai.db, url, fetchFn);
  if (text.trim().length === 0) throw new FlowError('공고 페이지에서 글을 찾지 못했어요.', '링크를 열어 글을 복사해 붙여넣어 주세요.');
  return fillFromText(ai, text.slice(0, getSetting(ai.db, 'activities.noticeMaxChars')), url.trim(), job, today);
}
