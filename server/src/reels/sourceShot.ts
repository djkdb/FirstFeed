// 출처 화면 찍기(2026-12-11, 자동 릴스) — 조사한 사실의 원문 페이지를 폰 크기로 열어, 근거가 된 문장을 형광펜으로 칠하고 그 자리를 찍는다.
// 「근거를 보여 주는」 장면이라 **문장을 페이지에서 찾았을 때만** 쓴다 — 못 찾으면 엉뚱한 화면이 되니 버린다(반쯤 맞는 결과는 남기지 않는다).
// 로그인 · 쿠키 동의 창은 건드리지 않는다(누르지 않음). 공개 페이지를 한 번 여는 것뿐이고, 사용자가 자동 릴스에서 켜고 끌 수 있다(사용자 결정 2026-12-11).
import { getBrowser } from '../render/browser.ts';
import type { Db } from '../db/index.ts';
import { getSetting } from '../config.ts';

export interface ShotResult {
  ok: true;
  png: Buffer;
  /** 형광펜을 칠한 글(찾은 조각) */
  matched: string;
}
export type ShotOutcome = ShotResult | { ok: false; why: string };

/**
 * 찾을 조각 — 검색 요약(snippet)을 「…」 · 문장 끝에서 잘라 긴 것부터. 사실 문장(한국어 번역)은 원문 페이지에 그대로 있을 리 없어 쓰지 않는다
 * (영어 페이지면 요약도 영어 — 그대로 찾는다). 너무 짧은 조각(12자 미만)은 엉뚱한 곳에 걸려 뺀다
 */
export function shotNeedles(snippet: string): string[] {
  const parts = snippet
    .split(/\s*(?:\.\.\.|…|·{2,}|\s[-–—]\s|(?<=[.!?。])\s+)\s*/)
    .map((x) => x.trim())
    .filter((x) => [...x.replace(/\s/g, '')].length >= 12);
  return [...new Set(parts)].sort((a, b) => b.length - a.length).slice(0, 6);
}

// 낱말 비교에서 뺄 흔한 영어 낱말 — 이것만 겹쳐도 「찾았다」가 되면 엉뚱한 문단을 칠한다
const STOP = new Set('the and for with from that this which into your you are was were has have had its their they them then than also more most added adds new week can will via over each all any per'.split(' '));

/**
 * 낱말 조각(2026-12-11) — 검색 요약은 원문을 **풀어 쓴 문장**이 많아(code.claude.com 의 「Week 24 added fallbackModel, which …」 ↔
 * 페이지 「fallbackModel configures up to three …」) 통째 비교로는 못 찾는다. 그래서 요약의 낱말(숫자 · 3자 이상 영어 · 명령 · 2자 이상 한글)을 뽑아
 * 한 문단에 얼마나 함께 있는지로 찾는다. 한글은 끝 조사 한 글자를 떼고 비교한다
 */
export function shotTokens(snippet: string): string[] {
  const out = new Set<string>();
  for (const m of snippet.toLowerCase().matchAll(/\/?[a-z][a-z0-9_.-]*[a-z0-9]|\d[\d,.]*/g)) {
    const w = m[0].replace(/,/g, '');
    if (/^\d/.test(w) || (w.length >= 3 && !STOP.has(w))) out.add(w);
  }
  for (const m of snippet.matchAll(/[가-힣]{2,}/g)) {
    const w = m[0].length >= 3 && /[은는이가을를의에도와과로]$/.test(m[0]) ? m[0].slice(0, -1) : m[0];
    out.add(w);
  }
  return [...out];
}

/** 브라우저 안에서 도는 함수 — 공백을 지운 글자로 비교해 조각을 품은 가장 작은 요소를 찾아 칠하고 화면 가운데로 */
function markInPage(arg: { needles: string[]; tokens: string[]; ratio: number }): string | null {
  const { needles, tokens, ratio } = arg;
  const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
  const all = Array.from(document.body.querySelectorAll('p, li, h1, h2, h3, h4, td, blockquote, figcaption, span, div')) as HTMLElement[];
  const paint = (el: HTMLElement) => {
    el.style.setProperty('background', 'rgba(255, 226, 64, .72)', 'important');
    el.style.setProperty('box-shadow', '0 0 0 6px rgba(255, 226, 64, .72)', 'important');
    el.style.setProperty('border-radius', '4px', 'important');
    el.style.setProperty('color', '#111', 'important');
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
  };
  for (const raw of needles) {
    // 앞 40자만 — 페이지 쪽 문장이 요약과 끝이 조금 달라도 걸리게
    const n = norm(raw).slice(0, 40);
    let best: HTMLElement | null = null;
    for (const el of all) {
      if (!el.offsetParent && el.tagName !== 'BODY') continue;
      const t = norm(el.innerText || '');
      if (!t.includes(n)) continue;
      if (!best || t.length < norm(best.innerText).length) best = el;
    }
    if (best && norm(best.innerText).length < 1200) {
      paint(best);
      return raw;
    }
  }
  // 통째로 못 찾으면 낱말로 — 요약 낱말의 ratio 이상(적어도 3개)이 함께 든 짧은 문단(600자 미만) 중 가장 짧은 것(주 단위 묶음 전체가 아니라 그 문장 문단을 칠하려고).
  // 긴 낱말은 끝 두 글자를 떼고도 본다(authenticates ↔ authenticate)
  const need = Math.max(3, Math.ceil(tokens.length * ratio));
  let pick: { el: HTMLElement; score: number; len: number } | null = null;
  for (const el of all) {
    if (!el.offsetParent) continue;
    const t = (el.innerText || '').toLowerCase().replace(/,/g, '');
    if (t.length > 600 || t.length < 20) continue;
    const score = tokens.filter((w) => t.includes(w) || (w.length >= 6 && t.includes(w.slice(0, -2)))).length;
    if (score < need) continue;
    if (!pick || t.length < pick.len || (t.length === pick.len && score > pick.score)) pick = { el, score, len: t.length };
  }
  if (!pick) return null;
  paint(pick.el);
  return pick.el.innerText.trim().slice(0, 160);
}

export async function captureSourceShot(db: Db, url: string, snippet: string, signal?: AbortSignal): Promise<ShotOutcome> {
  const cfg = getSetting(db, 'reels.auto');
  const needles = shotNeedles(snippet);
  const tokens = shotTokens(snippet);
  if (!needles.length && tokens.length < 3) return { ok: false, why: '찾을 문장이 너무 짧아요' };
  if (!/^https:\/\//.test(url)) return { ok: false, why: 'https 주소가 아니에요' };
  const { browser } = await getBrowser(db);
  const ctx = await browser.newContext({ viewport: { width: cfg.shotViewport.w, height: cfg.shotViewport.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const abort = () => void ctx.close().catch(() => {});
  signal?.addEventListener('abort', abort, { once: true });
  try {
    const page = await ctx.newPage();
    // tsx(esbuild keepNames)로 돌면 넘긴 함수 안에 __name(...) 도우미가 끼어 브라우저에서 ReferenceError — 카드 렌더링과 같은 처방(render.ts)
    await page.addInitScript('globalThis.__name = globalThis.__name || ((f) => f);');
    // 그림 · 글꼴은 받되, 영상 · 소리는 막아 빨리 연다
    await page.route('**/*', (r) => (['media'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
    const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: cfg.shotTimeoutMs });
    if (!res || !res.ok()) return { ok: false, why: `페이지가 열리지 않았어요(${res?.status() ?? '응답 없음'})` };
    await page.waitForLoadState('load', { timeout: Math.min(6000, cfg.shotTimeoutMs) }).catch(() => {});
    const matched = await page.evaluate(markInPage, { needles, tokens, ratio: cfg.shotTokenRatio });
    if (!matched) return { ok: false, why: '근거 문장을 페이지에서 찾지 못했어요' };
    await page.waitForTimeout(400);
    const png = await page.screenshot({ type: 'png' });
    return { ok: true, png, matched };
  } catch (err) {
    if (signal?.aborted) return { ok: false, why: '멈췄어요' };
    return { ok: false, why: `페이지를 찍지 못했어요(${(err as Error).message.split('\n')[0]!.slice(0, 80)})` };
  } finally {
    signal?.removeEventListener('abort', abort);
    await ctx.close().catch(() => {});
  }
}
