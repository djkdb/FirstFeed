// 실제 claude 대신, 실제 동작(devlog 2026-10-13-03·04 에서 확인)을 흉내 내는 가짜 실행 파일로 시험한다:
//  - ANTHROPIC_API_KEY → api_key / CLAUDE_CODE_USE_* → third_party / CLAUDE_CODE_OAUTH_TOKEN → oauth_token / 없으면 claude.ai
//  - FAKE_AUTH_METHOD 로 설정 파일(apiKeyHelper 등) 때문에 생기는 경우를 흉내 낸다
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeAll, afterAll, describe, expect, it } from 'vitest';
import { ClaudeCodeProvider, NON_SUBSCRIPTION_ENV, isSubscriptionAuth, subscriptionEnv, usageLimitError } from './claude-code.ts';
import type { ProviderRunInput } from '../types.ts';

const FAKE_CLAUDE = `#!/usr/bin/env node
const fs = require('node:fs');
const log = (line) => process.env.FAKE_LOG && fs.appendFileSync(process.env.FAKE_LOG, line + '\\n');
const leaked = ${JSON.stringify(NON_SUBSCRIPTION_ENV)}.filter((k) => process.env[k] !== undefined);
const args = process.argv.slice(2);
if (args[0] === '--version') { console.log('9.9.9 (Claude Code)'); process.exit(0); }
if (args[0] === 'auth') {
  log('auth');
  const e = process.env;
  const third = ['BEDROCK', 'VERTEX', 'FOUNDRY', 'ANTHROPIC_AWS', 'MANTLE'].find((p) => e['CLAUDE_CODE_USE_' + p]);
  const authMethod = e.FAKE_AUTH_METHOD ?? (e.ANTHROPIC_API_KEY ? 'api_key' : third ? 'third_party' : e.ANTHROPIC_AUTH_TOKEN || e.CLAUDE_CODE_OAUTH_TOKEN ? 'oauth_token' : 'claude.ai');
  const apiProvider = third ? third.toLowerCase() : 'firstParty';
  console.log(JSON.stringify({ loggedIn: true, authMethod, apiProvider, subscriptionType: authMethod === 'claude.ai' ? 'max' : null }));
  process.exit(0);
}
log('run');
let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  // 받은 인자는 FAKE_ARGS 파일에 남긴다(구조화 결과 모양은 기존 시험 그대로 두려고). usage 는 2.1.318 실제 봉투의 칸 이름
  if (process.env.FAKE_ARGS) fs.writeFileSync(process.env.FAKE_ARGS, JSON.stringify(args));
  // 오류 봉투: 2026-12-01 측정 중 실제로 받은 모양(subtype 은 success, is_error 만 true)
  if (process.env.FAKE_RESULT) { console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: true, result: process.env.FAKE_RESULT })); return; }
  console.log(JSON.stringify({ type: 'result', is_error: false, result: '', structured_output: { leaked }, total_cost_usd: 0.01, duration_api_ms: 900,
    usage: { input_tokens: 2, cache_creation_input_tokens: 800, cache_read_input_tokens: 1144, output_tokens: 52, output_tokens_details: { thinking_tokens: 7 } } }));
});
`;

let dir: string;
let bin: string;
let logFile: string;
const touched = [...NON_SUBSCRIPTION_ENV, 'CLAUDE_CODE_OAUTH_TOKEN', 'FAKE_AUTH_METHOD', 'FAKE_LOG', 'FAKE_ARGS', 'FAKE_RESULT'];
const saved: Record<string, string | undefined> = {};
const input: ProviderRunInput = { prompt: 'p', jsonSchema: {}, model: 'sonnet', images: [], web: false, timeoutMs: 10_000 };
const calls = () => (fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8').trim().split('\n').filter(Boolean) : []);

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'firstfeed-fake-claude-'));
  bin = path.join(dir, 'claude');
  fs.writeFileSync(bin, FAKE_CLAUDE, { mode: 0o755 });
  for (const k of touched) saved[k] = process.env[k];
});

afterEach(() => {
  for (const k of touched) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

function freshLog() {
  logFile = path.join(dir, `log-${Math.random().toString(36).slice(2)}.txt`);
  process.env.FAKE_LOG = logFile;
}

describe('구독 경로의 환경 변수', () => {
  it('구독을 우회하는 변수만 빼고 나머지(구독 토큰 포함)는 그대로 둔다', () => {
    const base = Object.fromEntries(NON_SUBSCRIPTION_ENV.map((k) => [k, 'x']));
    const env = subscriptionEnv({ ...base, PATH: '/bin', CLAUDE_CODE_OAUTH_TOKEN: 'sub' });
    expect(env).toEqual({ PATH: '/bin', CLAUDE_CODE_OAUTH_TOKEN: 'sub' });
  });

  it('셸에 키·공급자 전환 변수가 있어도 claude 에 넘기지 않고, 구독으로 실행한다', async () => {
    freshLog();
    for (const k of NON_SUBSCRIPTION_ENV) process.env[k] = `firstfeed-test-${k}`;
    const p = new ClaudeCodeProvider({ bin });
    expect(await p.detect()).toMatchObject({ loggedIn: true, authMethod: 'claude.ai', subscription: 'max', supported: true, hint: null });
    const out = await p.run(input);
    expect(out.structured).toEqual({ leaked: [] });
  });
});

describe('구독 판정', () => {
  it.each([
    [{ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' }, {}, true],
    [{ loggedIn: true, authMethod: 'oauth_token', apiProvider: 'firstParty' }, { CLAUDE_CODE_OAUTH_TOKEN: 't' }, true],
    [{ loggedIn: true, authMethod: 'oauth_token', apiProvider: 'firstParty' }, {}, false],
    [{ loggedIn: true, authMethod: 'api_key', apiProvider: 'firstParty' }, {}, false],
    [{ loggedIn: true, authMethod: 'third_party', apiProvider: 'bedrock' }, {}, false],
    [{ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'vertex' }, {}, false],
    [{ loggedIn: false, authMethod: 'claude.ai' }, {}, false],
  ])('%j + env %j → %s', (auth, env, expected) => {
    expect(isSubscriptionAuth(auth, env)).toBe(expected);
  });
});

describe('실행 직전 차단', () => {
  it('구독이 아니면(예: 설정 파일의 apiKeyHelper) 호출을 막고 claude -p 는 실행하지 않는다', async () => {
    freshLog();
    process.env.FAKE_AUTH_METHOD = 'api_key';
    const p = new ClaudeCodeProvider({ bin });
    await expect(p.run(input)).rejects.toMatchObject({ kind: 'not_subscription', hint: /claude auth status/ });
    expect(calls()).toEqual(['auth']); // run 은 한 번도 없다
    const status = await p.detect();
    expect(status).toMatchObject({ supported: false });
    expect(status.hint).toMatch(/호출하지 않습니다/);
  });

  it('setup-token 구독 토큰(CLAUDE_CODE_OAUTH_TOKEN)은 막지 않는다', async () => {
    freshLog();
    process.env.CLAUDE_CODE_OAUTH_TOKEN = 'firstfeed-test-subscription-token';
    const out = await new ClaudeCodeProvider({ bin }).run(input);
    expect(out.structured).toEqual({ leaked: [] });
    expect(calls()).toEqual(['auth', 'run']);
  });

  it('로그인 확인 결과는 잠깐 기억해, 연속 호출마다 auth status 를 다시 돌리지 않는다', async () => {
    freshLog();
    const p = new ClaudeCodeProvider({ bin, authCacheMs: 60_000 });
    await p.run(input);
    await p.run(input);
    expect(calls()).toEqual(['auth', 'run', 'run']);
  });

  it('기억 시간이 지나면 다시 확인한다 (그사이 인증 방식이 바뀌면 막는다)', async () => {
    freshLog();
    const p = new ClaudeCodeProvider({ bin, authCacheMs: 0 });
    await p.run(input);
    process.env.FAKE_AUTH_METHOD = 'third_party';
    await expect(p.run(input)).rejects.toMatchObject({ kind: 'not_subscription' });
    expect(calls()).toEqual(['auth', 'run', 'auth']);
  });
});

describe('격리 · 시스템 프롬프트 · 사용량 (토큰 줄이기 2026-11-04)', () => {
  const argsOf = async (extra: Partial<ProviderRunInput>) => {
    freshLog();
    const file = path.join(dir, `args-${Math.random().toString(36).slice(2)}.json`);
    process.env.FAKE_ARGS = file;
    const out = await new ClaudeCodeProvider({ bin }).run({ ...input, ...extra });
    return { out, args: JSON.parse(fs.readFileSync(file, 'utf8')) as string[] };
  };
  const after = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

  it('설정 파일 · 슬래시 명령을 끄고, 안전 모드 · 도구 끔은 그대로', async () => {
    const { args } = await argsOf({});
    expect(after(args, '--setting-sources')).toBe('');
    expect(args).toContain('--disable-slash-commands');
    expect(args).toContain('--safe-mode');
    expect(args).toContain('--strict-mcp-config');
    expect(after(args, '--tools')).toBe('');
    expect(args).not.toContain('--system-prompt'); // 주지 않으면 CLI 기본
  });

  it('앱 시스템 프롬프트를 주면 --system-prompt 로 넘긴다', async () => {
    const { args } = await argsOf({ systemPrompt: '앱 전용' });
    expect(after(args, '--system-prompt')).toBe('앱 전용');
  });

  it('이미지 경로는 읽기 도구만, 웹은 검색 + 열기 · 「검색만」은 검색 도구만 연다(시스템 프롬프트를 바꿔도)', async () => {
    const img = path.join(dir, 'a.png');
    fs.writeFileSync(img, 'x');
    const withImage = (await argsOf({ systemPrompt: 's', images: [img] })).args;
    expect(after(withImage, '--tools')).toBe('Read');
    expect(after(withImage, '--allowedTools')).toBe('Read');
    expect(withImage).toContain('--add-dir');
    const withWeb = (await argsOf({ systemPrompt: 's', web: true })).args;
    expect(after(withWeb, '--tools')).toBe('WebSearch,WebFetch');
    // 「검색만」은 페이지 열기 도구를 빼고 연다 — 자동 접속을 막는 사이트를 AI 가 열지 않게(결정 2026-11-30)
    const searchOnly = (await argsOf({ systemPrompt: 's', web: 'search' })).args;
    expect(after(searchOnly, '--tools')).toBe('WebSearch');
    expect(after(searchOnly, '--allowedTools')).toBe('WebSearch');
  });

  it('결과 봉투의 usage 를 읽는다', async () => {
    const { out } = await argsOf({});
    expect(out.usage).toEqual({ inputTokens: 2, cacheCreationTokens: 800, cacheReadTokens: 1144, outputTokens: 52, thinkingTokens: 7, costUsd: 0.01, apiMs: 900 });
  });
});

describe('구독 사용량 한도(2026-12-01 측정 중 실제로 받은 문장)', () => {
  const REAL = "You've hit your 5-hour limit · resets 9:40pm (UTC)";
  const local = (d: Date) => d.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

  it('한도 문장을 알아보고, 풀리는 시각을 이 컴퓨터 시각으로 바꿔 한국어로 안내한다', () => {
    const now = new Date(Date.UTC(2026, 10, 30, 12, 0));
    const e = usageLimitError(REAL, now)!;
    expect(e.kind).toBe('usage_limit');
    expect(e.message).toContain('저장되지 않았어요');
    expect(e.hint).toContain(local(new Date(Date.UTC(2026, 10, 30, 21, 40))));
    expect(e.hint).toContain('이 컴퓨터 시각');
  });
  it('그 시각이 이미 지났으면 다음 날로 본다', () => {
    const now = new Date(Date.UTC(2026, 10, 30, 22, 0));
    const at = new Date(Date.UTC(2026, 11, 1, 21, 40));
    const e = usageLimitError(REAL, now)!;
    expect(e.hint).toContain(local(at));
    expect(e.hint).toContain(at.toDateString() === now.toDateString() ? '오늘' : '내일');
  });
  it('시각 모양이 다르면 짐작하지 않고 원문 조각을 붙이고, 한도 문장이 아니면 알아보지 않는다', () => {
    expect(usageLimitError("You've hit your weekly limit · resets Mon 9am (Asia/Seoul)")!.hint).toContain('resets Mon 9am (Asia/Seoul)');
    expect(usageLimitError('Some other error')).toBeNull();
  });
  it('CLI 가 오류 봉투로 한도를 알리면 usage_limit 로 던진다(영어 원문 대신 한국어 안내)', async () => {
    freshLog();
    process.env.FAKE_RESULT = REAL;
    await expect(new ClaudeCodeProvider({ bin }).run(input)).rejects.toMatchObject({ kind: 'usage_limit' });
  });
});
