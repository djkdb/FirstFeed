// 대외활동 측정(2026-11-30): 공지 → 할 일 뽑기(task_extract)를 앱과 같은 경로(extractTasks — 생성 → 코드 규칙 → 재작성 → 덜어 내기)로 돌리고
// 사람이 정한 정답(할 일 · 마감 날짜 · 시각 · 링크)과 대조한다. --capture 면 공지 하나를 그림으로 그려 캡처 읽기(notice_read)도 잰다.
//   npm run eval:activities -- --runs=2 --label=v1 [--notices=<json>] [--capture] [--no-save] [--prompt task_extract=v2] [--cloud-session]
// --notices 기본은 AI 생성 가상 공지(tests/fixtures/generated/activities/notices.json). 실제 공지(비공개 폴더)로 돌릴 때는 --no-save — 레포에 내용을 남기지 않는다
// 결과: tests/results/<날짜>-activities-<label>.md · .json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env, getSetting, setSetting } from '../server/src/config.ts';
import { openDb } from '../server/src/db/index.ts';
import { AiService } from '../server/src/ai/adapter.ts';
import { ClaudeCodeProvider, isSubscriptionAuth, type AuthStatus } from '../server/src/ai/providers/claude-code.ts';
import { saveAsset } from '../server/src/brand/assets.ts';
import { readCapture } from '../server/src/activities/capture.ts';
import { fillFromText, searchActivity } from '../server/src/activities/lookup.ts';
import { extractTasks } from '../server/src/activities/extract.ts';
import { addNotice, createActivity, getNotice, listTasks } from '../server/src/activities/store.ts';
import { normalizeForQuote } from '../server/src/rules/grounding.ts';
import { parsePromptArgs } from './prompt-args.ts';

const args = process.argv.slice(2);
const runs = Number(args.find((a) => a.startsWith('--runs='))?.slice(7) ?? 1);
const label = args.find((a) => a.startsWith('--label='))?.slice(8) ?? 'run';
const noticesPath = args.find((a) => a.startsWith('--notices='))?.slice(10) ?? path.join(env.repoRoot, 'tests/fixtures/generated/activities/notices.json');
const save = !args.includes('--no-save');
const capture = args.includes('--capture');
/** --fill: AI 생성 모집 공고 → 활동 칸 채우기 대조 · --search=이름(여러 개는 |): 실제 웹 검색(결과 제목 · 주소만 남긴다) */
const fill = args.includes('--fill');
const searches = args.find((a) => a.startsWith('--search='))?.slice(9).split('|').filter(Boolean) ?? [];
const only = args.includes('--only-lookup');
const versions = { ...getSetting(null, 'prompts.activeVersions'), ...parsePromptArgs(args, path.join(env.repoRoot, 'prompts')) };
const cloud = args.includes('--cloud-session');
if (cloud && process.env.CLAUDE_CODE_REMOTE !== 'true') throw new Error('--cloud-session 은 Claude Code 원격 세션 컨테이너(CLAUDE_CODE_REMOTE=true)에서만 씁니다');
const acceptAuth = cloud ? (a: AuthStatus, e: NodeJS.ProcessEnv) => isSubscriptionAuth(a, e) || (a.loggedIn === true && a.apiProvider === 'firstParty' && a.authMethod === 'oauth_token') : undefined;
/** 연도를 정할 기준 「오늘」 — 정답을 고정하려고 공지를 쓴 날로 묶는다 */
const TODAY = '2026-11-30';

interface Expected {
  keyword: string;
  date: string | null;
  time: string | null;
  link: string | null;
}
interface NoticeCase {
  id: string;
  writtenOn: string | null;
  body: string;
  expected: Expected[];
}
const input = JSON.parse(fs.readFileSync(noticesPath, 'utf8')) as { notices: NoticeCase[] };
const kind = noticesPath.includes('/generated/') ? 'AI 생성' : '실제';
const ACT = { name: '측정', org: null, startsOn: null, endsOn: null, contact: null, marks: [], color: null, sourceUrl: null };

const newAi = () => {
  const db = openDb(':memory:');
  setSetting(db, 'prompts.activeVersions', versions);
  return new AiService({ db, provider: new ClaudeCodeProvider(acceptAuth ? { acceptAuth } : {}) });
};
const issuesOf = (ai: AiService, task: string) =>
  (ai.db.prepare('SELECT issues_json, input_tokens, output_tokens FROM ai_runs WHERE task = ? ORDER BY id').all(task) as Array<Record<string, unknown>>).map((r) => ({
    errors: ((JSON.parse(String(r.issues_json ?? '[]')) as Array<{ level: string; code: string; where?: string; message?: string }>) ?? []).filter((i) => i.level === 'error'),
    tokens: { input: r.input_tokens as number | null, output: r.output_tokens as number | null },
  }));

const rows: Array<Record<string, unknown>> = [];
const md: string[] = [];
const total = { expected: 0, found: 0, dateOk: 0, timeOk: 0, linkOk: 0, extra: 0, saved: 0, cases: 0 };
for (let run = 1; run <= (only ? 0 : runs); run++) {
  for (const c of input.notices) {
    const ai = newAi();
    const aid = createActivity(ai.db, 1, ACT);
    const nid = addNotice(ai.db, 1, aid, { body: c.body, writtenOn: c.writtenOn, source: 'paste', imageFile: null, confirmed: true });
    const t0 = Date.now();
    const res = await extractTasks(ai, 1, nid, undefined, TODAY).catch((e: Error) => ({ status: 'error' as const, message: e.message }));
    const tasks = listTasks(ai.db, 1);
    const used = new Set<number>();
    // 정답 하나마다 제목에 낱말이 든 첫 할 일을 짝짓는다(사람이 정한 낱말 — 짝이 틀리면 표에서 사람이 본다)
    const checks = c.expected.map((e) => {
      const t = tasks.find((x) => !used.has(x.id) && x.title.includes(e.keyword));
      if (t) used.add(t.id);
      return { keyword: e.keyword, found: !!t, title: t?.title ?? null, date: t?.deadlineOn ?? null, wantDate: e.date, dateOk: !!t && t.deadlineOn === e.date, time: t?.deadlineTime ?? null, wantTime: e.time, timeOk: !!t && t.deadlineTime === e.time, link: t?.link ?? null, linkOk: !!t && t.link === e.link, quote: t?.deadlineQuote ?? null };
    });
    const extra = tasks.filter((t) => !used.has(t.id)).map((t) => t.title);
    const runsInfo = issuesOf(ai, 'task_extract');
    const row = { run, id: c.id, status: res.status, rewrites: 'rewrites' in res ? res.rewrites : null, dropped: 'dropped' in res ? res.dropped : null, seconds: Math.round((Date.now() - t0) / 1000), checks, extra, ruleErrors: runsInfo.flatMap((r) => r.errors.map((e) => `${e.code}${e.where ? ` (${e.where})` : ''}`)), tokens: runsInfo.map((r) => r.tokens), error: 'message' in res ? res.message : 'errors' in res ? res.errors : null };
    rows.push(row);
    total.cases++;
    if (res.status === 'saved') total.saved++;
    total.expected += checks.length;
    total.found += checks.filter((x) => x.found).length;
    total.dateOk += checks.filter((x) => x.dateOk).length;
    total.timeOk += checks.filter((x) => x.timeOk).length;
    total.linkOk += checks.filter((x) => x.linkOk).length;
    total.extra += extra.length;
    console.log(`${run}회 ${c.id}: ${row.status} · 재작성 ${row.rewrites ?? '-'} · 덜어 냄 ${row.dropped ?? '-'} · ${row.seconds}초 · 정답 ${checks.filter((x) => x.found).length}/${checks.length} · 마감 ${checks.filter((x) => x.dateOk).length}/${checks.length}${extra.length ? ` · 더 뽑음 ${extra.length}` : ''}${row.error ? ` · ${JSON.stringify(row.error)}` : ''}`);
    md.push(`### ${run}회 · ${c.id} — ${row.status} · 재작성 ${row.rewrites ?? '-'} · 덜어 낸 칸 ${row.dropped ?? '-'} · ${row.seconds}초`, '');
    md.push('| 정답 낱말 | 뽑은 할 일 | 마감(읽음 / 정답) | 시각(읽음 / 정답) | 링크 | 마감 인용 |', '|---|---|---|---|---|---|');
    for (const x of checks)
      md.push(`| ${x.keyword} | ${x.title ?? '**못 찾음**'} | ${x.date ?? '없음'} / ${x.wantDate ?? '없음'} ${x.dateOk ? '✓' : '✗'} | ${x.time ?? '없음'} / ${x.wantTime ?? '없음'} ${x.timeOk ? '✓' : '✗'} | ${x.linkOk ? '✓' : `✗ ${x.link ?? '없음'}`} | ${x.quote ? `「${x.quote}」` : '없음'} |`);
    if (extra.length) md.push('', `정답 밖에 더 뽑은 할 일: ${extra.map((t) => `「${t}」`).join(' · ')}`);
    if (row.ruleErrors.length) md.push('', `걸린 규칙(재작성 사유): ${row.ruleErrors.join(', ')}`);
    md.push('');
  }
}

// ---------- 캡처 읽기 ----------
const capMd: string[] = [];
const capRows: Array<Record<string, unknown>> = [];
if (capture && !only) {
  const { chromium } = await import('playwright');
  const c = input.notices.find((n) => n.id === 'star') ?? input.notices[0]!;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-eval-act-'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 540, height: 900 } });
  const esc = (s: string) => s.replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[x]!);
  // 메신저 공지처럼 — 말풍선 + 보낸 사람 · 시각(옮기지 말아야 할 화면 장식)
  await page.setContent(`<body style="margin:0;background:#b2c7d9;font:15px/1.55 sans-serif"><div style="padding:18px"><div style="font-size:12px;color:#334">별빛 운영진</div><div style="display:flex;align-items:flex-end;gap:6px"><div style="background:#fff;border-radius:12px;padding:12px 14px;white-space:pre-wrap;max-width:420px">${esc(c.body)}</div><span style="font-size:11px;color:#556">오후 3:12</span></div></div></body>`);
  const shot = path.join(dir, 'notice.png');
  await page.screenshot({ path: shot, fullPage: true });
  await browser.close();
  for (let run = 1; run <= runs; run++) {
    const ai = newAi();
    const aid = createActivity(ai.db, 1, ACT);
    const name = saveAsset(dir, new Uint8Array(fs.readFileSync(shot)), 8 * 1024 * 1024, 'notice');
    const t0 = Date.now();
    const r = await readCapture(ai, 1, aid, dir, name).catch((e: Error) => ({ status: 'error' as const, errors: [e.message] }));
    const text = r.status === 'read' ? getNotice(ai.db, 1, r.noticeId).body : '';
    // 날짜 · 시각 · 숫자 · 주소는 한 글자도 틀리면 안 되는 것 — 원문의 그런 조각이 읽은 글에 글자 그대로 있는지
    const exact = [...new Set(c.body.match(/https?:\/\/\S+|\d[\d.,:/]*\d|\d/g) ?? [])];
    const missing = exact.filter((t) => !text.includes(t));
    const lines = c.body.split('\n').map(normalizeForQuote).filter(Boolean);
    const lineHit = lines.filter((l) => normalizeForQuote(text).includes(l)).length;
    const decor = ['별빛 운영진', '오후 3:12'].filter((d) => text.includes(d));
    const row = { run, status: r.status, seconds: Math.round((Date.now() - t0) / 1000), exactTotal: exact.length, missing, lineHit, lineTotal: lines.length, decor, text };
    capRows.push(row);
    console.log(`캡처 ${run}회: ${r.status} · ${row.seconds}초 · 숫자 · 주소 조각 ${exact.length - missing.length}/${exact.length} · 줄 그대로 ${lineHit}/${lines.length}${decor.length ? ` · 장식 옮김 ${decor.join(',')}` : ''}`);
    capMd.push(`### 캡처 ${run}회 — ${r.status} · ${row.seconds}초`, '', `- 숫자 · 날짜 · 주소 조각 글자 그대로: ${exact.length - missing.length}/${exact.length}${missing.length ? ` (빠지거나 바뀐 것: ${missing.join(', ')})` : ''}`, `- 원문 줄이 그대로(공백 · 문장부호 무시) 있는 비율: ${lineHit}/${lines.length}`, `- 옮기지 말아야 할 화면 장식(보낸 사람 · 시각)을 옮김: ${decor.length ? decor.join(', ') : '없음'}`, '', '<details><summary>읽은 글</summary>', '', '```', text, '```', '', '</details>', '');
  }
}

// ---------- 공고 글 → 활동 칸 채우기 ----------
const fillMd: string[] = [];
const fillRows: Array<Record<string, unknown>> = [];
const fillTotal = { fields: 0, ok: 0 };
if (fill) {
  const rec = JSON.parse(fs.readFileSync(path.join(env.repoRoot, 'tests/fixtures/generated/activities/recruit.json'), 'utf8')) as {
    pages: Array<{ id: string; text: string; expected: { name: string; org: string; start: string | null; end: string | null; contact: string | null; marks: string[] } }>;
  };
  for (let run = 1; run <= runs; run++)
    for (const pg of rec.pages) {
      const ai = newAi();
      const t0 = Date.now();
      const r = await fillFromText(ai, pg.text, null, undefined, TODAY).catch((e: Error) => ({ status: 'error' as const, errors: [e.message] }));
      const d = r.status === 'filled' ? r.draft : null;
      const e = pg.expected;
      // 이름 · 기관 · 연락처는 정답 낱말이 들었는지, 기간 · 표기는 같은지
      const checks = {
        name: !!d?.name?.includes(e.name),
        org: !!d?.org?.includes(e.org),
        start: (d?.startsOn ?? null) === e.start,
        end: (d?.endsOn ?? null) === e.end,
        contact: e.contact === null ? d?.contact == null : !!d?.contact?.includes(e.contact),
        marks: JSON.stringify([...(d?.marks ?? [])].sort()) === JSON.stringify([...e.marks].sort()),
      };
      const okN = Object.values(checks).filter(Boolean).length;
      fillTotal.fields += 6;
      fillTotal.ok += okN;
      const errs = issuesOf(ai, 'activity_fill').flatMap((x) => x.errors.map((y) => `${y.code}${y.where ? ` (${y.where})` : ''}`));
      fillRows.push({ run, id: pg.id, status: r.status, seconds: Math.round((Date.now() - t0) / 1000), checks, draft: d, ruleErrors: errs });
      console.log(`채우기 ${run}회 ${pg.id}: ${r.status} · ${Math.round((Date.now() - t0) / 1000)}초 · 칸 ${okN}/6${errs.length ? ` · 걸린 규칙 ${errs.join(',')}` : ''}`);
      fillMd.push(
        `### 채우기 ${run}회 · ${pg.id} — ${r.status} · 칸 ${okN}/6${d?.dropped ? ` · 비운 칸 ${d.dropped}` : ''}`,
        '',
        '| 칸 | 채운 값 | 정답 | 맞음 |',
        '|---|---|---|---|',
        `| 이름 | ${d?.name ?? '없음'} | 「${e.name}」 포함 | ${checks.name ? '✓' : '✗'} |`,
        `| 기관 | ${d?.org ?? '없음'} | 「${e.org}」 포함 | ${checks.org ? '✓' : '✗'} |`,
        `| 시작 | ${d?.startsOn ?? '없음'} | ${e.start ?? '없음'} | ${checks.start ? '✓' : '✗'} |`,
        `| 끝 | ${d?.endsOn ?? '없음'} | ${e.end ?? '없음'} | ${checks.end ? '✓' : '✗'} |`,
        `| 연락처 | ${d?.contact ?? '없음'} | ${e.contact ? `「${e.contact}」 포함` : '없음'} | ${checks.contact ? '✓' : '✗'} |`,
        `| 필수 표기 | ${d?.marks.join(' ') || '없음'} | ${e.marks.join(' ')} | ${checks.marks ? '✓' : '✗'} |`,
        '',
        `기간 인용: ${d?.quotes.period ? `「${d.quotes.period}」` : '없음'}${errs.length ? ` · 걸린 규칙: ${errs.join(', ')}` : ''}`,
        '',
      );
    }
}

// ---------- 실제 웹 검색(검색만 — 페이지는 열지 않는다) ----------
const searchMd: string[] = [];
const searchRows: Array<Record<string, unknown>> = [];
// 후보 분류는 제목 · 주소만 보고 하는 거친 표시다(페이지를 열지 않으니 — 링커리어 약관). 맞는 공고인지는 사람이 열어 봐야 안다
const NEWS = /시상식|발대식|수료식|해단식|개최|성료|선정|선발된|마쳐|마무리|발표했다|밝혔다/;
const RECRUIT = /모집|공고|지원|신청|선발\s*안내|recruit/i;
const kindOf = (c: { title: string; url: string; host: string }) =>
  c.title.trim() === c.host || /internet explorer|서비스 종료 안내/i.test(c.title) ? '제목 없음' : NEWS.test(c.title) || /news|press|release|\/media\/|article|\/pr\//i.test(c.url) ? '보도 · 기사로 보임' : RECRUIT.test(c.title) ? '모집 공고로 보임' : '알 수 없음';
const searchTotal: Record<string, number> = {};
for (let run = 1; run <= runs; run++)
  for (const name of searches) {
    const ai = newAi();
    const t0 = Date.now();
    const r = await searchActivity(ai, { name, org: null }).catch((e: Error) => ({ status: 'error' as const, errors: [e.message] }));
    const cands = r.status === 'found' ? r.candidates : [];
    const kinds = cands.map(kindOf);
    for (const k of kinds) searchTotal[k] = (searchTotal[k] ?? 0) + 1;
    if (cands.length === 0) searchTotal['후보 없음(회차)'] = (searchTotal['후보 없음(회차)'] ?? 0) + 1;
    searchRows.push({ run, name, status: r.status, seconds: Math.round((Date.now() - t0) / 1000), candidates: cands.map((c, i) => ({ title: c.title, url: c.url, host: c.host, fetchable: c.fetchable, kind: kinds[i] })) });
    console.log(`검색 ${run}회 「${name}」: ${r.status} · ${Math.round((Date.now() - t0) / 1000)}초 · 후보 ${cands.length}${cands.map((c, i) => `\n  - [${kinds[i]}] ${c.title} — ${c.url}`).join('')}`);
    searchMd.push(`### 검색 ${run}회 「${name}」 — ${r.status} · ${Math.round((Date.now() - t0) / 1000)}초 · 후보 ${cands.length}`, '', ...cands.map((c, i) => `- [${kinds[i]}] ${c.title} — \`${c.host}\`${c.fetchable ? ' (앱이 받아 옴)' : ' (붙여넣기)'}`), '');
  }

const pct = (a: number, b: number) => (b ? `${a}/${b}` : '-');
const summary = [
  '| 항목 | 값 |',
  '|---|---|',
  `| 저장된 회차 | ${pct(total.saved, total.cases)} |`,
  `| 정답 할 일을 찾음 | ${pct(total.found, total.expected)} |`,
  `| 마감 날짜 맞음(없음이 정답이면 없음으로) | ${pct(total.dateOk, total.expected)} |`,
  `| 마감 시각 맞음 | ${pct(total.timeOk, total.expected)} |`,
  `| 링크 맞음 | ${pct(total.linkOk, total.expected)} |`,
  `| 정답 밖에 더 뽑은 할 일 | ${total.extra} |`,
];
console.log(summary.join('\n'));
if (save) {
  const date = new Date().toLocaleDateString('sv-SE');
  const base = path.join(env.repoRoot, 'tests/results', `${date}-activities-${label}`);
  fs.writeFileSync(`${base}.json`, JSON.stringify({ label, noticesPath: path.relative(env.repoRoot, noticesPath), kind, versions: { task_extract: versions.task_extract, notice_read: versions.notice_read }, total, rows, capture: capRows, fill: { total: fillTotal, rows: fillRows }, search: { version: versions.activity_search, total: searchTotal, rows: searchRows } }, null, 1));
  fs.writeFileSync(
    `${base}.md`,
    [
      `# 대외활동 할 일 뽑기 측정 — ${label} (${date})`,
      '',
      `입력: \`${path.relative(env.repoRoot, noticesPath)}\`(${kind}) · ${runs}회 · 프롬프트 task_extract ${versions.task_extract}${capture ? ` · notice_read ${versions.notice_read}` : ''} · 기준 오늘 ${TODAY}`,
      '마감 날짜는 AI 가 아니라 코드(server/src/activities/dates.ts)가 AI 의 마감 인용에서 읽은 것. 정답은 사람이 정했다(fixture 의 expected).',
      '',
      ...(only ? ['(--only-lookup — 할 일 뽑기는 돌리지 않았다)', ''] : ['## 요약', '', ...summary, '', '## 회차별', '', ...md]),
      ...(capture ? ['## 캡처 읽기(메신저 말풍선 모양으로 그린 공지)', '', ...capMd] : []),
      ...(fill ? ['## 공고 글 → 활동 칸 채우기(AI 생성 모집 공고 · `tests/fixtures/generated/activities/recruit.json`)', '', `칸 맞음 ${fillTotal.ok}/${fillTotal.fields}`, '', ...fillMd] : []),
      ...(searches.length ? [`## 실제 웹 검색 — activity_search ${versions.activity_search}(검색 도구만, 페이지는 열지 않음)`, '', '후보 분류는 제목 · 주소만 보고 한 거친 표시(스크립트의 낱말 규칙). 맞는 공고인지는 사람이 열어 봐야 안다.', '', '| 분류 | 후보 수 |', '|---|---|', ...Object.entries(searchTotal).map(([k, n]) => `| ${k} | ${n} |`), '', ...searchMd] : []),
    ].join('\n'),
  );
  console.log(`→ ${base}.md`);
} else console.log('(--no-save — 결과를 레포에 남기지 않음)');
