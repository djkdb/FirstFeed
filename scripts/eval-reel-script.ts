// 릴스 대본 측정(2026-11-30 · FR-MK-4): 앱과 같은 경로(generateHooks → generateScript — 코드 규칙 · 자기 평가 · 재작성)를 소재 × 짝 프로필로 돌린다.
// 훅은 정해진 순서(결과 먼저 → 숫자 → 반전 → 질문)로 하나를 골라 대본까지. 대본 글은 결과 파일에 그대로 — 사실 · 흐름은 사람이 읽고 판정한다.
//   npm run eval:reel-script -- --runs=2 --label=v1 [--only=소재] [--prompt reel_script=v2] [--cloud-session]
// 소재: tests/fixtures/real/sources(실제 · 공개) · tests/fixtures/generated/sources(AI 생성) 중 아래 PAIRS. 비공개 소재는 쓰지 않는다
// 결과: tests/results/<날짜>-reel-script-<label>.md · .json
import fs from 'node:fs';
import path from 'node:path';
import { env, getSetting, setSetting } from '../server/src/config.ts';
import { openDb } from '../server/src/db/index.ts';
import { AiService } from '../server/src/ai/adapter.ts';
import { ClaudeCodeProvider, isSubscriptionAuth, type AuthStatus } from '../server/src/ai/providers/claude-code.ts';
import { saveProfileVersion } from '../server/src/identity/store.ts';
import type { ProfileContent } from '../server/src/identity/model.ts';
import { estimateSeconds, generateHooks, generateScript, structureIssues, type Hook } from '../server/src/reels/script.ts';
import { normalizeForQuote, numbersIn } from '../server/src/rules/grounding.ts';
import { parsePromptArgs } from './prompt-args.ts';

const args = process.argv.slice(2);
const arg = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const runs = Number(arg('runs') ?? 1);
const label = arg('label') ?? 'run';
const only = arg('only');
const versions = { ...getSetting(null, 'prompts.activeVersions'), ...parsePromptArgs(args, path.join(env.repoRoot, 'prompts')) };
const cloud = args.includes('--cloud-session');
if (cloud && process.env.CLAUDE_CODE_REMOTE !== 'true') throw new Error('--cloud-session 은 Claude Code 원격 세션 컨테이너에서만 씁니다');
const acceptAuth = cloud ? (a: AuthStatus, e: NodeJS.ProcessEnv) => isSubscriptionAuth(a, e) || (a.loggedIn === true && a.apiProvider === 'firstParty' && a.authMethod === 'oauth_token') : undefined;

const PAIRS: Array<{ source: string; set: 'real' | 'generated'; person: string }> = [
  { source: 'ig-claude-code-skills', set: 'real', person: 'me' },
  { source: 'ig-sk-aigen', set: 'real', person: 'me' },
  { source: 'budget-devlog', set: 'generated', person: 'doyun' },
  { source: 'dessert-visit', set: 'generated', person: 'seoyeon' },
];
const KIND = { real: '실제 · 공개', generated: 'AI 생성' } as const;
/** 훅 고르는 순서 — 사람마다 다를 테니 측정에서는 고정해 회차끼리 비교한다. v1 원형 넷이 먼저(v1 · v2 비교용), 뒤는 v2 원형 */
const PICK: Hook['type'][] = ['result_first', 'number', 'twist', 'question', 'list_promise', 'mistake', 'compare', 'audience', 'story'];

const readSource = (set: string, name: string) => fs.readFileSync(path.join(env.repoRoot, 'tests/fixtures', set, 'sources', `${name}.md`), 'utf8').replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim();
const readProfile = (set: string, person: string) => {
  const p = path.join(env.repoRoot, 'tests/fixtures', set, 'profiles', `${person}.json`);
  const alt = path.join(env.repoRoot, 'tests/fixtures', set === 'real' ? 'generated' : 'real', 'profiles', `${person}.json`);
  return (JSON.parse(fs.readFileSync(fs.existsSync(p) ? p : alt, 'utf8')) as { profile: ProfileContent }).profile;
};
const runIssues = (db: ReturnType<typeof openDb>, task: string, from: 'rule' | 'review') =>
  (db.prepare("SELECT issues_json FROM ai_runs WHERE task = ? AND kind IN ('generate', 'rewrite') ORDER BY id").all(task) as Array<{ issues_json: string | null }>).flatMap((r) =>
    ((JSON.parse(r.issues_json ?? '[]') as Array<{ level: string; code: string; where?: string; message: string; from?: string }>) ?? []).filter((x) => x.from === from).map((x) => `${x.level === 'error' ? '' : '(경고) '}${x.code}${x.where ? ` ${x.where}` : ''}: ${x.message}`),
  );

const rows: Array<Record<string, unknown>> = [];
const md: string[] = [];
const total: Record<string, { n: number; hooksOk: number; hookRewrites: number; scriptOk: number; scriptRewrites: number; inRange: number; endsAction: number; ungrounded: number; hookTypes: number; structured: number; shots: number; sentences: number; toPoint: number[] }> = {};
for (let run = 1; run <= runs; run++)
  for (const pr of PAIRS.filter((x) => !only || x.source === only)) {
    const db = openDb(':memory:');
    setSetting(db, 'prompts.activeVersions', versions);
    saveProfileVersion(db, 1, readProfile(pr.set, pr.person), { reason: 'interview', sessionId: null, basedOn: null, jobId: null, activate: true });
    const ai = new AiService({ db, provider: new ClaudeCodeProvider(acceptAuth ? { acceptAuth } : {}) });
    const source = readSource(pr.set, pr.source);
    const s = getSetting(db, 'reels.script');
    const t = (total[pr.set] ??= { n: 0, hooksOk: 0, hookRewrites: 0, scriptOk: 0, scriptRewrites: 0, inRange: 0, endsAction: 0, ungrounded: 0, hookTypes: 0, structured: 0, shots: 0, sentences: 0, toPoint: [] });
    t.n++;
    const t0 = Date.now();
    const h = await generateHooks(ai, 1, { source, setId: null }).catch((e: Error) => ({ status: 'error' as const, errors: [e.message], calls: 0, rewrites: 0 }));
    const hookSec = Math.round((Date.now() - t0) / 1000);
    // 구독 사용량 한도에 걸리면 뒤의 회차도 1초 만에 모두 실패한다(2026-11-30 review-v4 2회차) — 반쪽 결과를 쓰지 않고 멈춘다
    const limitHit = (errs: string[] | null | undefined) => (errs ?? []).find((m) => /hit your .*limit|usage limit|사용량 한도/i.test(m));
    if (h.status !== 'done' && 'errors' in h && limitHit(h.errors)) throw new Error(`구독 사용량 한도로 멈춥니다(결과 파일을 쓰지 않음): ${limitHit(h.errors)}`);
    const hooks = h.status === 'done' ? h.hooks : [];
    if (h.status === 'done') t.hooksOk++;
    t.hookRewrites += h.rewrites;
    const pick = PICK.map((k) => hooks.find((x) => x.type === k)).find(Boolean) ?? null;
    let script: Awaited<ReturnType<typeof generateScript>> | { status: 'error'; errors: string[]; calls: number; rewrites: number } | null = null;
    const t1 = Date.now();
    if (pick) script = await generateScript(ai, 1, { source, setId: null, hook: pick }).catch((e: Error) => ({ status: 'error' as const, errors: [e.message], calls: 0, rewrites: 0 }));
    const scriptSec = Math.round((Date.now() - t1) / 1000);
    if (script && 'errors' in script && limitHit(script.errors)) throw new Error(`구독 사용량 한도로 멈춥니다(결과 파일을 쓰지 않음): ${limitHit(script.errors)}`);
    const sc = script && script.status === 'done' ? script.script : null;
    if (sc) t.scriptOk++;
    t.scriptRewrites += script?.rewrites ?? 0;
    const sec = sc ? estimateSeconds(sc.sentences.map((x) => x.say), s.charsPerSec) : null;
    if (sec !== null && sec >= s.minSeconds && sec <= s.maxSeconds) t.inRange++;
    const last = sc?.sentences[sc.sentences.length - 1]?.say ?? '';
    // 마지막 문장이 「할 일 한 줄 또는 질문」인가 — 낱말로 거칠게(사람이 결과를 읽고 다시 본다)
    // 처음엔 낱말 목록으로 셌다가 「가세요」 · 「두세요」를 놓쳤다(첫 측정) — 끝맺음(~세요 · ~요? · 물음표)으로 본다
    const endsAction = !!sc && /([?？]|세요[.!]?|해요[?？]|봐요[.!]?)\s*$/.test(last.replace(/[\p{Emoji_Presentation}\s]+$/u, ''));
    if (endsAction) t.endsAction++;
    // 대본 속 숫자가 소재 · 프로필 어디에도 없으면(코드 규칙이 막았어야 한다 — 이중 확인)
    const allowed = new Set([...numbersIn(source), ...numbersIn(JSON.stringify(readProfile(pr.set, pr.person)))]);
    const stray = sc ? [...new Set(sc.sentences.flatMap((x) => numbersIn(`${x.say} ${x.on_screen ?? ''}`)).filter((n) => !allowed.has(n)))] : [];
    t.ungrounded += stray.length;
    t.hookTypes += new Set(hooks.map((x) => x.type)).size;
    // 뼈대(v2): 비트가 있고 뼈대 규칙을 통과했나 · 장면 지시가 붙은 문장 · 첫 핵심까지 읽는 시간(추정)
    const structured = !!sc && sc.sentences.every((x) => x.beat) && structureIssues(sc, s).length === 0;
    if (structured) t.structured++;
    t.shots += sc ? sc.sentences.filter((x) => x.shot?.trim()).length : 0;
    t.sentences += sc?.sentences.length ?? 0;
    const fp = sc ? sc.sentences.findIndex((x) => x.beat === 'point') : -1;
    const toPoint = sc && fp > 0 ? Math.round(estimateSeconds(sc.sentences.slice(0, fp).map((x) => x.say), s.charsPerSec) * 10) / 10 : null;
    if (toPoint !== null) t.toPoint.push(toPoint);
    const row = {
      run, source: pr.source, kind: KIND[pr.set], person: pr.person,
      hooks: { status: h.status, rewrites: h.rewrites, seconds: hookSec, types: hooks.map((x) => x.type), list: hooks, ruleErrors: runIssues(db, 'reel_hooks', 'rule') },
      picked: pick,
      script: script ? { status: script.status, rewrites: script.rewrites, calls: script.calls, seconds: scriptSec, estSeconds: sec, sentences: sc?.sentences.length ?? null, firstIsHook: sc ? normalizeForQuote(sc.sentences[0]?.say ?? '') === normalizeForQuote(pick!.say) : null, endsAction, stray, text: sc, ruleErrors: runIssues(db, 'reel_script', 'rule'), reviews: runIssues(db, 'reel_script', 'review'), error: 'errors' in script ? script.errors : null } : null,
    };
    rows.push(row);
    console.log(`${run}회 ${pr.source}(${KIND[pr.set]}): 훅 ${h.status} ${hooks.map((x) => x.type).join(',')} · 재작성 ${h.rewrites} · ${hookSec}초 → 대본 ${script?.status ?? '-'} · 재작성 ${script?.rewrites ?? '-'} · ${scriptSec}초 · 문장 ${sc?.sentences.length ?? '-'} · 약 ${sec?.toFixed(1) ?? '-'}초${stray.length ? ` · 근거 없는 숫자 ${stray.join(',')}` : ''}`);
    md.push(`### ${run}회 · ${pr.source} (${KIND[pr.set]} · 프로필 ${pr.person})`, '');
    md.push(`- 훅: ${h.status} · 재작성 ${h.rewrites} · ${hookSec}초 · 원형 ${hooks.map((x) => x.type).join(', ') || '없음'}${row.hooks.ruleErrors.length ? ` · 걸린 규칙 ${row.hooks.ruleErrors.length}개` : ''}`);
    for (const x of hooks) md.push(`  - [${x.type}] ${x.say} / 화면 「${x.on_screen}」 / 첫 화면: ${x.first_scene}`);
    md.push(`- 고른 훅: ${pick ? `[${pick.type}] ${pick.say}` : '없음'}`);
    if (script) {
      md.push(`- 대본: ${script.status} · 재작성 ${script.rewrites} · AI ${script.calls}번 · ${scriptSec}초 · 문장 ${sc?.sentences.length ?? '-'} · 읽는 길이 약 ${sec?.toFixed(1) ?? '-'}초 · 첫 문장 = 훅 ${row.script!.firstIsHook ? '예' : '아니오'} · 마지막이 할 일/질문 ${endsAction ? '예' : '아니오'}${stray.length ? ` · **근거 없는 숫자 ${stray.join(', ')}**` : ''}`, '');
      if (sc) md.push(...sc.sentences.map((x, i) => `${i + 1}. ${x.beat ? `[${x.beat}] ` : ''}${x.say}${x.on_screen ? ` 〔화면: ${x.on_screen}〕` : ''}${x.shot ? ` 〈장면: ${x.shot}〉` : ''}`), '', `뼈대 규칙 ${structured ? '통과' : sc.sentences.some((x) => x.beat) ? '걸림' : '해당 없음(비트 없음)'} · 첫 핵심까지 ${toPoint ?? '-'}초`, '', `표지: ${sc.cover.replace(/\n/g, ' / ')}${sc.glosses.length ? ` · 풀이 표시 ${sc.glosses.length}개` : ''}`, '');
      if (row.script!.ruleErrors.length) md.push('재작성을 부른 규칙:', ...row.script!.ruleErrors.map((x) => `- ${x}`), '');
      if (row.script!.reviews.length) md.push('자기 평가 지적:', ...row.script!.reviews.map((x) => `- ${x}`), '');
      if (row.script!.error) md.push(`실패: ${JSON.stringify(row.script!.error).slice(0, 400)}`, '');
    }
  }

const summary = [
  '| 갈래 | 회차 | 훅 성공 | 훅 원형 평균 | 훅 재작성 합 | 대본 저장 | 대본 재작성 합 | 15~30초 안 | 마지막 할 일/질문 | 근거 없는 숫자 | 뼈대 통과 | 장면 지시 붙은 문장 | 첫 핵심까지(초, 평균) |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ...Object.entries(total).map(([k, t]) => `| ${KIND[k as 'real' | 'generated']} | ${t.n} | ${t.hooksOk}/${t.n} | ${(t.hookTypes / t.n).toFixed(1)} | ${t.hookRewrites} | ${t.scriptOk}/${t.n} | ${t.scriptRewrites} | ${t.inRange}/${t.n} | ${t.endsAction}/${t.n} | ${t.ungrounded} | ${t.structured}/${t.n} | ${t.shots}/${t.sentences} | ${t.toPoint.length ? (t.toPoint.reduce((a, b) => a + b, 0) / t.toPoint.length).toFixed(1) : '—'} |`),
  '| 실제 · 비공개 | 0 | — | — | — | — | — | — | — | — | — | — | — |',
];
// 재작성 사유(대본) — 규칙 코드와 자기 평가 판정(fact · broken)을 모아 센다. 경고(style)는 재작성 사유가 아니라 뺀다
const reasonCount: Record<string, number> = {};
for (const r of rows as Array<{ script: { ruleErrors: string[]; reviews: string[] } | null }>)
  for (const x of [...(r.script?.ruleErrors ?? []), ...(r.script?.reviews ?? [])]) if (!x.startsWith('(경고)')) { const k = x.split(/[ :]/)[0]!; reasonCount[k] = (reasonCount[k] ?? 0) + 1; }
summary.push('', `대본 재작성을 부른 지적(회차 합): ${Object.entries(reasonCount).map(([k, n]) => `${k} ${n}`).join(' · ') || '없음'}`);
console.log(summary.join('\n'));
const date = new Date().toLocaleDateString('sv-SE');
const base = path.join(env.repoRoot, 'tests/results', `${date}-reel-script-${label}`);
fs.writeFileSync(`${base}.json`, JSON.stringify({ label, versions: { reel_hooks: versions.reel_hooks, reel_script: versions.reel_script, reel_script_review: versions.reel_script_review }, settings: getSetting(null, 'reels.script'), total, rows }, null, 1));
fs.writeFileSync(
  `${base}.md`,
  [
    `# 릴스 대본 측정 — ${label} (${date})`,
    '',
    `프롬프트 reel_hooks ${versions.reel_hooks} · reel_script ${versions.reel_script} · reel_script_review ${versions.reel_script_review} · ${runs}회 · 훅은 결과 먼저 → 숫자 → 반전 → 질문 순서로 하나를 골라 대본까지`,
    `읽는 길이는 공백 · 문장부호 · 기호를 뺀 글자 ÷ 초당 ${getSetting(null, 'reels.script').charsPerSec}(감 — 실제 음성 길이로 재지 않았다). 「마지막 할 일/질문」은 낱말로 거칠게 센 것. 실제 · 비공개 소재는 쓰지 않았다(자료 없음)`,
    '',
    '## 요약',
    '',
    ...summary,
    '',
    '## 회차별(대본 전문 — 사실 · 흐름은 사람이 읽고 판정)',
    '',
    ...md,
  ].join('\n'),
);
console.log(`→ ${base}.md`);
