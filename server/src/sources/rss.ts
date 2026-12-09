// 카드뉴스 소재 · RSS 피드(사용자 「rss도」 2026-12-09, PRD FR-DS-3 일부를 앞당김).
// - 피드 주소만 저장하고 글은 「새 글 불러오기」 때마다 받아 온다(저장한 사본이 원문 행세를 하지 않게)
// - 피드 글은 사람이 쓴 원문 그대로라 AI 를 거치지 않는다. 고른 글이 그대로 소재 원문이 되고, 카드의 근거 대조는 그 글로 한다
// - 읽기는 직접: RSS 2.0(<item>) · Atom(<entry>)의 제목 · 링크 · 날짜 · 본문만 정규식으로 꺼낸다.
//   새 패키지를 들이지 않는 까닭: 이 레포는 package-lock.json 을 커밋하지 않아 의존성을 늘리면 다른 곳에서 설치가 어긋난다
import type { Db } from '../db/index.ts';
import { getSetting } from '../config.ts';
import { FlowError } from '../identity/flow.ts';
import { hostOf, htmlToText } from '../activities/lookup.ts';

export interface FeedItem {
  feedId: number;
  feedTitle: string;
  title: string;
  url: string | null;
  date: string | null;
  text: string;
}
export interface ParsedFeed {
  title: string | null;
  items: Omit<FeedItem, 'feedId' | 'feedTitle'>[];
}

/** 태그 하나의 안쪽(CDATA 풀기). 이름공간 접두어(content:encoded 등)는 그대로 이름에 쓴다 */
function inner(block: string, tag: string): string | null {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  if (!m) return null;
  return m[1]!.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

/** 글자 · HTML 섞인 값 → 읽을 글(엔티티 풀기 · 태그 빼기) */
function plain(s: string | null): string {
  if (!s) return '';
  // 글자 사이 꾸밈 태그(<b> · <a> …)는 띄어쓰기 없이 지운다 — htmlToText 는 태그를 빈칸으로 바꿔 「묶기 가」처럼 갈라진다
  const read = (x: string) => htmlToText(x.replace(/<\/?(?:b|strong|i|em|a|span|code|u|mark|small|sup|sub)\b[^>]*>/gi, ''));
  let t = read(s);
  // RSS description 은 HTML 을 한 번 더 이스케이프(&lt;p&gt;)해 두는 곳이 많다 — 풀고 나서 태그가 보이면 한 번 더
  if (/<\/?[a-z][^>]*>/i.test(t)) t = read(t);
  return t.replace(/\s*\n\s*/g, '\n').trim();
}

/** 날짜 → YYYY-MM-DD, 못 읽으면 null(모르는 값은 null — PRD 5장) */
export function feedDate(s: string | null): string | null {
  if (!s) return null;
  const t = Date.parse(s.trim());
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseFeed(xml: string, maxItems: number, maxChars: number): ParsedFeed {
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blockTag = isAtom ? 'entry' : 'item';
  const head = xml.split(new RegExp(`<${blockTag}[\\s>]`, 'i'))[0] ?? '';
  const title = plain(inner(head, 'title')) || null;
  const blocks = [...xml.matchAll(new RegExp(`<${blockTag}(?:\\s[^>]*)?>([\\s\\S]*?)</${blockTag}>`, 'gi'))].map((m) => m[1]!);
  const items = blocks.slice(0, maxItems).map((b) => {
    let url: string | null;
    if (isAtom) {
      // Atom 링크는 속성 — rel="alternate"(없으면 첫 link)
      const links = [...b.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]!);
      const alt = links.find((a) => /rel=["']alternate["']/i.test(a)) ?? links.find((a) => !/rel=/i.test(a)) ?? links[0];
      url = alt?.match(/href=["']([^"']+)["']/i)?.[1] ?? null;
    } else {
      url = plain(inner(b, 'link')) || plain(inner(b, 'guid')) || null;
    }
    if (url && !hostOf(url)) url = null;
    const body = isAtom ? (inner(b, 'content') ?? inner(b, 'summary')) : (inner(b, 'content:encoded') ?? inner(b, 'description'));
    const text = plain(body);
    return {
      title: plain(inner(b, 'title')) || '(제목 없음)',
      url,
      date: feedDate(isAtom ? (inner(b, 'published') ?? inner(b, 'updated')) : (inner(b, 'pubDate') ?? inner(b, 'dc:date'))),
      text: text.length > maxChars ? `${text.slice(0, maxChars).trimEnd()}…` : text,
    };
  });
  return { title, items };
}

/** 피드 한 번 받기 — http(s)만 · 크기 · 시간 제한 · 쿠키 없이. 피드는 사용자가 직접 넣은 주소라 옮겨진 주소(리디렉션)는 따라간다 */
export async function fetchFeed(db: Db, url: string, fetchFn: typeof fetch = fetch): Promise<ParsedFeed> {
  if (!hostOf(url)) throw new FlowError('RSS 주소가 웹 주소가 아니에요.', 'https:// 로 시작하는 피드 주소를 넣어 주세요.');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), getSetting(db, 'sources.rssTimeoutMs'));
  try {
    const res = await fetchFn(url.trim(), { redirect: 'follow', signal: ctl.signal, headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } }).catch(() => null);
    if (!res) throw new FlowError('피드를 받지 못했어요.', '인터넷 연결과 주소를 확인해 주세요.');
    if (!res.ok) throw new FlowError(`피드를 받지 못했어요(HTTP ${res.status}).`, '주소가 맞는지 브라우저로 열어 확인해 주세요.');
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length > getSetting(db, 'sources.rssMaxBytes')) throw new FlowError('피드가 너무 커요.', '다른 피드 주소(분류별 피드 등)를 써 보세요.');
    const xml = new TextDecoder('utf-8').decode(buf);
    if (!/<(rss|feed|rdf:RDF)[\s>]/i.test(xml)) throw new FlowError('RSS · Atom 피드가 아니에요.', '블로그 · 뉴스 사이트의 「RSS」 링크 주소를 넣어 주세요(보통 /feed · /rss 로 끝나요).');
    return parseFeed(xml, getSetting(db, 'sources.rssItemsPerFeed'), getSetting(db, 'sources.rssExcerptChars'));
  } finally {
    clearTimeout(timer);
  }
}

// ---------- 저장(주소만) ----------

export interface Feed {
  id: number;
  url: string;
  title: string | null;
}
type Row = { id: number; url: string; title: string | null };

export const listFeeds = (db: Db, brandId: number): Feed[] => db.prepare('SELECT id, url, title FROM rss_feeds WHERE brand_id = ? ORDER BY id').all(brandId) as Row[];

/** 넣기 전에 한 번 받아 본다 — 피드가 아닌 주소가 목록에 쌓이지 않게. 제목은 피드가 밝힌 것 */
export async function addFeed(db: Db, brandId: number, url: string, fetchFn?: typeof fetch): Promise<Feed> {
  const u = url.trim();
  if (listFeeds(db, brandId).length >= getSetting(db, 'sources.rssMaxFeeds')) throw new FlowError('피드를 더 넣을 수 없어요.', '안 쓰는 피드를 지운 뒤 넣어 주세요.');
  if (listFeeds(db, brandId).some((f) => f.url === u)) throw new FlowError('이미 넣은 피드예요.', '목록에서 「새 글 불러오기」를 눌러 주세요.');
  const parsed = await fetchFeed(db, u, fetchFn);
  const r = db.prepare('INSERT INTO rss_feeds (brand_id, url, title) VALUES (?, ?, ?)').run(brandId, u, parsed.title);
  return { id: Number(r.lastInsertRowid), url: u, title: parsed.title };
}

export const removeFeed = (db: Db, brandId: number, id: number) => db.prepare('DELETE FROM rss_feeds WHERE id = ? AND brand_id = ?').run(id, brandId).changes > 0;

/** 넣은 피드를 모두 받아 최근 글을 날짜순으로. 받지 못한 피드는 글 대신 오류 한 줄(다른 피드는 그대로 보인다) */
export async function loadItems(db: Db, brandId: number, fetchFn?: typeof fetch): Promise<{ items: FeedItem[]; errors: { feedId: number; feed: string; message: string }[] }> {
  const feeds = listFeeds(db, brandId);
  const results = await Promise.all(
    feeds.map(async (f) => {
      try {
        const p = await fetchFeed(db, f.url, fetchFn);
        return { items: p.items.map((it) => ({ ...it, feedId: f.id, feedTitle: f.title ?? p.title ?? hostOf(f.url) ?? f.url })), error: null };
      } catch (err) {
        const message = err instanceof FlowError ? `${err.message} ${err.hint}` : '피드를 읽지 못했어요.';
        return { items: [], error: { feedId: f.id, feed: f.title ?? f.url, message } };
      }
    }),
  );
  const items = results.flatMap((r) => r.items).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  return { items, errors: results.flatMap((r) => (r.error ? [r.error] : [])) };
}
