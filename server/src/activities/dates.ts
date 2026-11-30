// 공지 인용에서 마감 날짜 · 시각을 코드로 읽는다(FR-OP-4 · 결정 2026-11-30). AI 가 계산한 날짜는 믿지 않는다 —
// AI 는 마감이 적힌 원문 조각(인용)만 주고, 날짜는 이 함수가 그 인용 안의 글자에서만 만든다. 못 읽으면 null(→ 「마감 확인 필요」)
//
// 읽는 모양(인용 안에 있어야 한다)
// - 숫자 날짜: 2026-12-05 · 2026.12.05 · 2026/12/05 · 2026년 12월 5일 · 12월 5일 · 12/5(금) · 12.5(금) · 12/5까지
//   (「1.2 버전」 같은 소수와 헷갈리지 않게 월.일 · 월/일은 뒤에 요일 괄호나 「까지」가 붙을 때만)
// - 상대 날짜(공지 작성일이 있을 때만): 오늘 · 내일 · 모레 · N일 뒤/후 · 이번 주 / 다음 주 ○요일
// - 시각: 18:00 · 오후 6시 · 6시 30분 · 자정(→ 23:59). 없으면 null(그날 안)
// 연도가 없으면 기준일(작성일, 없으면 오늘)의 연도 — 그 날짜가 기준일보다 31일 넘게 앞이면 다음 해(12월 공지의 「1월 10일」)

export interface Deadline {
  /** YYYY-MM-DD (그 지역 달력 날짜) */
  date: string;
  /** HH:MM — 인용에 시각이 없으면 null */
  time: string | null;
  how: 'absolute' | 'relative';
}

const DAY = 86_400_000;
const WEEKDAYS = '일월화수목금토';

const half = (s: string) => s.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0));
const pad = (n: number) => String(n).padStart(2, '0');
/** 달력 날짜를 UTC 자정으로 — 시간대에 따라 하루가 밀리지 않게 계산은 늘 UTC 로 */
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
const ymd = (t: number) => {
  const x = new Date(t);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
};
function valid(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const x = new Date(utc(y, m, d));
  return x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
}
function parseYmd(s: string | null): number | null {
  const m = s ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  return m && valid(+m[1]!, +m[2]!, +m[3]!) ? utc(+m[1]!, +m[2]!, +m[3]!) : null;
}

function absoluteDate(q: string, ref: number): string | null {
  let m = /(\d{4})\s*(?:[.\-/]|년)\s*(\d{1,2})\s*(?:[.\-/]|월)\s*(\d{1,2})/.exec(q);
  if (m && valid(+m[1]!, +m[2]!, +m[3]!)) return ymd(utc(+m[1]!, +m[2]!, +m[3]!));
  m = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(q) ?? /(?<![\d.])(\d{1,2})\s*[./]\s*(\d{1,2})(?=\s*(?:\(\s*[월화수목금토일]\s*\)|[월화수목금토일]요일|까지))/.exec(q);
  if (!m) return null;
  const mo = +m[1]!, d = +m[2]!;
  let y = new Date(ref).getUTCFullYear();
  if (!valid(y, mo, d)) return null;
  if (utc(y, mo, d) < ref - 31 * DAY) y += 1;
  return valid(y, mo, d) ? ymd(utc(y, mo, d)) : null;
}

function relativeDate(q: string, written: number): string | null {
  if (/모레/.test(q)) return ymd(written + 2 * DAY);
  if (/내일/.test(q)) return ymd(written + DAY);
  let m = /(\d{1,3})\s*일\s*(?:뒤|후)/.exec(q);
  if (m) return ymd(written + +m[1]! * DAY);
  m = /(이번|다음)\s*주\s*([월화수목금토일])요일/.exec(q);
  if (m) {
    // 주는 월요일부터(한국 달력) — 이번 주 월요일 + 요일, 다음 주는 7일 더
    const dow = new Date(written).getUTCDay();
    const monday = written - ((dow + 6) % 7) * DAY;
    const target = (WEEKDAYS.indexOf(m[2]!) + 6) % 7;
    return ymd(monday + target * DAY + (m[1] === '다음' ? 7 * DAY : 0));
  }
  if (/오늘/.test(q)) return ymd(written);
  return null;
}

function timeOf(q: string): string | null {
  if (/자정/.test(q)) return '23:59';
  let m = /(?<!\d)([01]?\d|2[0-4])\s*:\s*([0-5]\d)(?!\d)/.exec(q);
  if (m) return +m[1]! === 24 ? '23:59' : `${pad(+m[1]!)}:${m[2]}`;
  m = /(오전|오후|저녁|밤|낮)?\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분|\s*(반))?/.exec(q);
  if (!m) return null;
  let h = +m[2]!;
  const min = m[3] ? +m[3] : m[4] ? 30 : 0;
  if ((m[1] === '오후' || m[1] === '저녁' || m[1] === '밤') && h < 12) h += 12;
  if (h === 24) return '23:59';
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

/**
 * 마감 인용 → 날짜. writtenOn = 공지 작성일(YYYY-MM-DD, 모르면 null — 그러면 상대 날짜는 풀지 않는다). today 는 연도를 정할 때만
 */
export function deadlineFrom(quote: string | null, writtenOn: string | null, today: string): Deadline | null {
  if (!quote) return null;
  const q = half(quote);
  const written = parseYmd(writtenOn);
  const ref = written ?? parseYmd(today);
  if (ref === null) return null;
  const abs = absoluteDate(q, ref);
  if (abs) return { date: abs, time: timeOf(q), how: 'absolute' };
  if (written === null) return null;
  const rel = relativeDate(q, written);
  return rel ? { date: rel, time: timeOf(q), how: 'relative' } : null;
}

/** 이 컴퓨터 달력의 오늘(YYYY-MM-DD) — 앱은 사용자 컴퓨터에서 돌아서 그 지역 날짜가 사용자의 「오늘」이다 */
export function localDate(now: number = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 두 달력 날짜 사이 날 수(b − a) */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseYmd(b)! - parseYmd(a)!) / DAY);
}

/** 그 날짜가 든 주의 월요일 */
export function mondayOf(date: string): string {
  const t = parseYmd(date)!;
  return ymd(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY);
}

export const isYmd = (s: string) => parseYmd(s) !== null;

/**
 * 인용에 적힌 요일과 읽은 날짜의 요일이 다르면 둘 다 돌려준다 — 공지가 틀렸거나(요일 · 날짜 중 하나) 해를 잘못 잡은 것.
 * 코드는 어느 쪽이 맞는지 모르니 날짜를 바꾸지 않고 사람에게 알린다. 숫자 날짜(absolute)만 본다 — 「다음 주 수요일」은 요일이 곧 날짜라 늘 맞다
 */
export function weekdayMismatch(quote: string | null, date: string | null): { written: string; actual: string } | null {
  if (!quote || !date) return null;
  const m = /\(\s*([월화수목금토일])\s*\)|([월화수목금토일])요일/.exec(quote);
  const t = parseYmd(date);
  if (!m || t === null) return null;
  const written = (m[1] ?? m[2])!;
  const actual = WEEKDAYS[new Date(t).getUTCDay()]!;
  return written === actual ? null : { written, actual };
}

/**
 * 활동 기간 인용 → 시작 · 끝 날짜(공고의 「2026.12.01 ~ 2027.02.28」). 인용 안의 숫자 날짜만 읽고(상대 날짜는 보지 않는다),
 * 처음 것이 시작 · 마지막 것이 끝. 하나뿐이면 시작만. 연도 없는 끝이 시작보다 앞이면 다음 해(「12월 1일 ~ 2월 28일」)
 */
export function periodFrom(quote: string | null, today: string): { start: string; end: string | null } | null {
  if (!quote) return null;
  const ref = parseYmd(today);
  if (ref === null) return null;
  const q = half(quote);
  const found: Array<{ at: number; y: number | null; m: number; d: number }> = [];
  const taken: Array<[number, number]> = [];
  const free = (a: number, b: number) => taken.every(([x, y]) => b <= x || a >= y);
  for (const m of q.matchAll(/(\d{4})\s*(?:[.\-/]|년)\s*(\d{1,2})\s*(?:[.\-/]|월)\s*(\d{1,2})/g)) {
    found.push({ at: m.index, y: +m[1]!, m: +m[2]!, d: +m[3]! });
    taken.push([m.index, m.index + m[0].length]);
  }
  for (const m of q.matchAll(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/g))
    if (free(m.index, m.index + m[0].length)) {
      found.push({ at: m.index, y: null, m: +m[1]!, d: +m[2]! });
      taken.push([m.index, m.index + m[0].length]);
    }
  // 월.일 은 요일 · 「까지」 · 범위 물결(~)이 붙을 때만 — 「1.5 버전」 같은 소수와 헷갈리지 않게
  for (const m of q.matchAll(/(?<![\d.])(\d{1,2})\s*[./]\s*(\d{1,2})(?![\d])(?=\s*(?:\(\s*[월화수목금토일]\s*\)|[월화수목금토일]요일|까지|~))|(?<=~\s*)(\d{1,2})\s*[./]\s*(\d{1,2})(?![\d.])/g)) {
    const mo = +(m[1] ?? m[3])!, d = +(m[2] ?? m[4])!;
    if (free(m.index, m.index + m[0].length)) found.push({ at: m.index, y: null, m: mo, d });
  }
  found.sort((a, b) => a.at - b.at);
  const days: number[] = [];
  for (const f of found) {
    let y = f.y ?? (days.length ? new Date(days[days.length - 1]!).getUTCFullYear() : new Date(ref).getUTCFullYear());
    if (!valid(y, f.m, f.d)) continue;
    if (f.y === null && days.length && utc(y, f.m, f.d) < days[days.length - 1]!) y += 1;
    if (!valid(y, f.m, f.d)) continue;
    days.push(utc(y, f.m, f.d));
  }
  if (days.length === 0) return null;
  return { start: ymd(days[0]!), end: days.length > 1 ? ymd(days[days.length - 1]!) : null };
}
