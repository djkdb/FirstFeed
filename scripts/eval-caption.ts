// 캡션 측정(2026-11-30 · FR-MK-7 댓글 유도): 이미 만든 카드 세트(고정 입력)로 앱과 같은 경로(generateCaption — 생성 → 코드 규칙 → 자기 평가 → 재작성)를 판마다 돌린다.
// DB 파일을 회차마다 임시로 복사해 쓰므로 원본은 바뀌지 않는다.
//   npm run eval:caption -- --db=<firstfeed.sqlite> --data=<데이터 폴더> --sets=1,2 --runs=2 --label=v1-v2 [--kind=AI 생성] [--cloud-session]
// 판 짝: v1(댓글 규칙 끔) · v2(댓글 규칙 켬) — v1 에 규칙을 켜면 프롬프트가 요구하지 않은 질문 때문에 재작성만 는다
// 결과: tests/results/<날짜>-caption-<label>.md · .json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env, getSetting, setSetting } from '../server/src/config.ts';
import { openDb } from '../server/src/db/index.ts';
import { AiService } from '../server/src/ai/adapter.ts';
import { ClaudeCodeProvider, isSubscriptionAuth, type AuthStatus } from '../server/src/ai/providers/claude-code.ts';
import { commentPromptIssues, generateCaption } from '../server/src/publish/caption.ts';
import { getCaption } from '../server/src/publish/store.ts';

const args = process.argv.slice(2);
const arg = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dbPath = arg('db');
const dataDir = arg('data') ?? (dbPath ? path.dirname(dbPath) : env.dataDir);
const sets = (arg('sets') ?? '1').split(',').map(Number);
const runs = Number(arg('runs') ?? 1);
const label = arg('label') ?? 'run';
const kind = arg('kind') ?? 'AI 생성';
if (!dbPath) throw new Error('--db=<firstfeed.sqlite> 를 넣으세요');
const cloud = args.includes('--cloud-session');
if (cloud && process.env.CLAUDE_CODE_REMOTE !== 'true') throw new Error('--cloud-session 은 Claude Code 원격 세션 컨테이너에서만 씁니다');
const acceptAuth = cloud ? (a: AuthStatus, e: NodeJS.ProcessEnv) => isSubscriptionAuth(a, e) || (a.loggedIn === true && a.apiProvider === 'firstParty' && a.authMethod === 'oauth_token') : undefined;

const VARIANTS = [
  { name: 'v1', version: 'v1', comment: false },
  { name: 'v2', version: 'v2', comment: true },
];

const rows: Array<Record<string, unknown>> = [];
const md: string[] = [];
const total: Record<string, { saved: number; question: number; bait: number; rewrites: number; n: number }> = {};
for (let run = 1; run <= runs; run++)
  for (const setId of sets)
    for (const v of VARIANTS) {
      const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ff-eval-cap-')), 'db.sqlite');
      fs.copyFileSync(dbPath, tmp);
      // 쓰던 DB 는 최근 쓰기가 -wal 파일에 있다 — 본 파일만 복사하면 세트가 없다(처음 돌렸을 때 6회 모두 0초 실패)
      for (const ext of ['-wal', '-shm']) if (fs.existsSync(dbPath + ext)) fs.copyFileSync(dbPath + ext, tmp + ext);
      const db = openDb(tmp);
      setSetting(db, 'prompts.activeVersions', { ...getSetting(db, 'prompts.activeVersions'), caption_min: v.version });
      setSetting(db, 'publish.captionCommentPrompt', v.comment);
      const ai = new AiService({ db, provider: new ClaudeCodeProvider(acceptAuth ? { acceptAuth } : {}) });
      const t0 = Date.now();
      const r = await generateCaption(ai, 1, setId, undefined, dataDir).catch((e: Error) => ({ status: 'error' as const, errors: [e.message], calls: 0, rewrites: 0 }));
      const cap = r.status === 'saved' ? getCaption(db, setId) : null;
      const last = cap?.lines[cap.lines.length - 1] ?? null;
      // v1 도 같은 잣대로 센다(전/후 비교) — 규칙이 켜졌는지와 상관없이 마지막 줄이 질문인가 · 미끼가 있는가
      const issues = cap ? commentPromptIssues(cap.lines).map((i) => i.code) : [];
      const reasons = (db.prepare("SELECT issues_json FROM ai_runs WHERE task = 'caption_min' ORDER BY id").all() as Array<{ issues_json: string | null }>).flatMap((x) =>
        ((JSON.parse(x.issues_json ?? '[]') as Array<{ level: string; code: string }>) ?? []).filter((i) => i.level === 'error').map((i) => i.code),
      );
      const t = (total[v.name] ??= { saved: 0, question: 0, bait: 0, rewrites: 0, n: 0 });
      t.n++;
      if (r.status === 'saved') t.saved++;
      if (cap && !issues.includes('comment_question_missing') && !issues.includes('comment_question_many')) t.question++;
      if (issues.includes('comment_bait')) t.bait++;
      t.rewrites += r.rewrites;
      const row = { run, setId, variant: v.name, status: r.status, rewrites: r.rewrites, seconds: Math.round((Date.now() - t0) / 1000), reasons, lastLineIssues: issues, caption: cap ? { hook: cap.hook, lines: cap.lines, hashtags: cap.hashtags } : null, error: 'errors' in r ? r.errors : null };
      rows.push(row);
      console.log(`${run}회 세트 ${setId} ${v.name}: ${r.status} · 재작성 ${r.rewrites} · ${row.seconds}초 · 마지막 줄 「${last ?? '-'}」${issues.length ? ` · ${issues.join(',')}` : ''}${reasons.length ? ` · 걸린 규칙 ${reasons.join(',')}` : ''}${row.error ? ` · ${JSON.stringify(row.error).slice(0, 200)}` : ''}`);
      md.push(`### ${run}회 · 세트 ${setId} · ${v.name} — ${r.status} · 재작성 ${r.rewrites} · ${row.seconds}초`, '');
      if (cap) md.push('```', cap.hook, '', ...cap.lines, '', cap.hashtags.join(' '), '```', '');
      md.push(`마지막 줄 판정: ${issues.length ? issues.join(', ') : '질문 한 개 · 미끼 없음'}${reasons.length ? ` · 재작성 사유: ${reasons.join(', ')}` : ''}`, '');
      db.close();
    }

const summary = ['| 판 | 저장 | 마지막 줄이 질문 한 개 | 미끼 | 재작성 합 |', '|---|---|---|---|---|', ...Object.entries(total).map(([k, t]) => `| ${k} | ${t.saved}/${t.n} | ${t.question}/${t.n} | ${t.bait} | ${t.rewrites} |`)];
console.log(summary.join('\n'));
const date = new Date().toLocaleDateString('sv-SE');
const base = path.join(env.repoRoot, 'tests/results', `${date}-caption-${label}`);
fs.writeFileSync(`${base}.json`, JSON.stringify({ label, kind, sets, runs, total, rows }, null, 1));
fs.writeFileSync(
  `${base}.md`,
  [`# 캡션 댓글 유도 측정 — ${label} (${date})`, '', `입력: 이미 만든 카드 세트 ${sets.join(', ')}(${kind}) · ${runs}회 · 판 v1(댓글 규칙 끔) / v2(댓글 규칙 켬) · 자기 평가 caption_min_review 는 설정 그대로`, '「마지막 줄이 질문 한 개」는 두 판 모두 같은 코드(commentPromptIssues)로 셌다.', '', '## 요약', '', ...summary, '', '## 회차별', '', ...md].join('\n'),
);
console.log(`→ ${base}.md`);
