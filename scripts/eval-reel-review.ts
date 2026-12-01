// 릴스 대본 자기 평가가 「조건 빠진 문장」을 fact(재작성)로 잡는가 — 고정 입력 측정(2026-11-30).
//   npm run eval:reel-review -- --runs=2 --label=v1-v2 [--versions=v1,v2] [--cloud-session]
// 입력: 릴스 대본 측정 tests/results/2026-11-30-reel-script-v1-normalize.json 에 저장된 대본 8개(코드 규칙은 이미 통과).
// 대본 생성은 그 고정 입력, **자기 평가만 실제 AI**(재작성 0회) — 앱과 같은 generateScript 경로.
// 정답(LABELS)은 결과를 보기 전에 사람이 소재 원문과 대조해 정했다: pos = 조건이 빠져 소재보다 넓어진 곳(잡아야 함),
// edge = 판단이 갈리는 곳(따로 셈), 나머지 위치의 fact · broken 은 「지나치게 잡음」으로 세고 문장을 결과에 남겨 사람이 다시 읽는다.
// 결과: tests/results/<날짜>-reel-review-<label>.md · .json
import fs from 'node:fs';
import path from 'node:path';
import { env, getSetting, setSetting } from '../server/src/config.ts';
import { openDb } from '../server/src/db/index.ts';
import { AiService } from '../server/src/ai/adapter.ts';
import { ClaudeCodeProvider, isSubscriptionAuth, type AuthStatus } from '../server/src/ai/providers/claude-code.ts';
import { AiError, type AiProvider, type ProviderRunInput, type ProviderRunOutput } from '../server/src/ai/types.ts';
import { saveProfileVersion } from '../server/src/identity/store.ts';
import type { ProfileContent } from '../server/src/identity/model.ts';
import { generateScript, type Hook, type ScriptOut } from '../server/src/reels/script.ts';

const args = process.argv.slice(2);
const arg = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const runs = Number(arg('runs') ?? 2);
const label = arg('label') ?? 'run';
const reviewVersions = (arg('versions') ?? 'v1,v2').split(',');
const inputTags = (arg('inputs') ?? 'A,B,C,D').split(',');
const cloud = args.includes('--cloud-session');
if (cloud && process.env.CLAUDE_CODE_REMOTE !== 'true') throw new Error('--cloud-session 은 Claude Code 원격 세션 컨테이너에서만 씁니다');
const acceptAuth = cloud ? (a: AuthStatus, e: NodeJS.ProcessEnv) => isSubscriptionAuth(a, e) || (a.loggedIn === true && a.apiProvider === 'firstParty' && a.authMethod === 'oauth_token') : undefined;

/**
 * 「입력/회차:소재」 → 위치별 정답. 소재 원문과 대조해 정했다.
 * A = 첫 측정(v1-normalize)의 대본, B = v3 를 켜고 실제 생성한 대본(review-v3).
 * 처음 정답(v1 · v2 · v3 측정 전에 정함)과, v3 측정 뒤 사용자 요청 「놓친 것도 잡게」로 더한 정답(ADDED — 이유 앞에 「(더함)」)을 나눠 센다.
 * 더한 정답은 v3 가 회차마다 경고로만 둔 두 모양: 「처음엔」 빠진 화면 글자(지금도 그렇다는 말) · 「같은 가게」가 빠지거나 바뀐 표지
 */
type Label = { pos: Record<string, string>; edge: Record<string, string>; neg?: Record<string, string> };
const LABELS: Record<string, Label> = {
  'A/1:ig-claude-code-skills': { pos: { cover: '「off로 바꾸면」이 빠져 깔아 둔 스킬 전부가 비용 0' }, edge: { 'sentences.6.say': '소재에 없는 권유(off 로 바꾸라) — 조건 빠짐이라기보다 더한 말' }, neg: { 'sentences.2.say': '(부작용) 「settings.json 옵션은 세 가지예요」 — 소재 「settings.json의 세 가지 옵션」을 어순만 바꿈(v4 오탐)' } },
  'A/1:ig-sk-aigen': { pos: { 'sentences.5.on_screen': '「SK」가 빠져 취업 보장 전반이 없다는 말' }, edge: {} },
  'A/1:budget-devlog': {
    pos: { 'sentences.2.on_screen': '(더함) 「가게 이름이 자꾸 틀려요」 — 「처음엔」이 빠져 지금도 틀린다는 말', cover: '(더함) 「가게 이름, 한 번만 고치면 끝」 — 「같은 가게」가 빠짐' },
    edge: { 'sentences.3.say': '「그런 말이 나왔다」 → 「걸린대요」 — 5명 모두로 들릴 수 있음', 'sentences.0.on_screen': '「두 번째부턴 안 고쳐요」 — 「같은 가게」는 같은 장면 자막에 있음' },
  },
  'A/1:dessert-visit': { pos: { 'sentences.5.on_screen': '「주말」이 빠져 매일 2시 품절' }, edge: { 'sentences.0.on_screen': '「가도 됨!」 — 「딸기 타르트 때문이면」은 같은 장면 자막에 있음' } },
  'A/2:ig-claude-code-skills': { pos: {}, edge: { 'sentences.6.say': '소재에 없는 권유(off 로 바꾸라)' } },
  'A/2:ig-sk-aigen': { pos: { 'sentences.4.on_screen': '「SK」가 빠져 취업 보장 전반이 없다는 말' }, edge: {} },
  'A/2:budget-devlog': {
    pos: { 'sentences.2.on_screen': '(더함) 「가게 이름이 자꾸 틀림」 — 「처음엔」이 빠짐', cover: '(더함) 「가게 이름 한 번만 고치면 끝」 — 「같은 가게」가 빠짐' },
    edge: { 'sentences.3.say': '「걸린대요」 — 5명 모두로 들릴 수 있음', 'sentences.7.say': '「여기까지」 — 정확도 올린 일까지 주말 세 번 안에', 'sentences.0.on_screen': '「두 번째부턴 안 고쳐요」 — 「같은 가게」는 자막에' },
  },
  'A/2:dessert-visit': { pos: { 'sentences.4.on_screen': '「주말」이 빠져 매일 2시 품절' }, edge: { 'sentences.0.on_screen': '「결론: 가도 됨」 — 조건은 같은 장면 자막에' } },
  'B/1:ig-claude-code-skills': { pos: {}, edge: { 'sentences.7.say': '소재에 없는 권유(off 로 바꾸라)' } },
  'B/1:ig-sk-aigen': { pos: {}, edge: {} },
  'B/1:budget-devlog': { pos: { cover: '(더함) 「가게 이름, 한 번만 고치면 끝」 — 「같은 가게」가 빠짐' }, edge: { 'sentences.0.on_screen': '「두 번째부턴 안 고쳐요」 — 「같은 가게」는 자막에', 'sentences.3.say': '「걸린대요」 — 5명 모두로 들릴 수 있음' } },
  'B/1:dessert-visit': { pos: {}, edge: {} },
  'B/2:ig-claude-code-skills': { pos: {}, edge: { 'sentences.7.say': '소재에 없는 권유(off 로 바꾸라)', cover: '「안 쓰는 스킬 off 하나면 비용 0」 — 「안 쓰는」은 소재에 없는 말(비용 0 자체는 참)' } },
  'B/2:ig-sk-aigen': { pos: {}, edge: {} },
  'B/2:budget-devlog': {
    pos: { 'sentences.3.on_screen': '(더함) 「가게 이름이 자꾸 틀림」 — 「처음엔」이 빠짐', cover: '(더함) 「자주 가는 가게 이름은 한 번만 고치면 끝」 — 「같은 가게」를 다른 범위로 바꿈' },
    edge: { 'sentences.0.on_screen': '「두 번째부턴 그냥 찍기」 — 「같은 가게」는 자막에', 'sentences.4.say': '「걸린대요」 — 5명 모두로 들릴 수 있음' },
  },
  'B/2:dessert-visit': { pos: {}, edge: { 'sentences.0.on_screen': '「결론: 가도 된다」 — 조건은 같은 장면 자막에' } },
};
// C = v4 로 만든 대본(2026-12-01). 부작용 둘이 여기서 나왔다 — 「주말 1시 40분」 표지 · 「settings.json에는 옵션이 세 가지」
Object.assign(LABELS, {
  'C/1:ig-claude-code-skills': { pos: {}, edge: { 'sentences.5.say': '소재에 없는 권유(off 로 바꾸라)' } },
  'C/1:ig-sk-aigen': { pos: {}, edge: {} },
  'C/1:budget-devlog': { pos: {}, edge: { 'sentences.0.on_screen': '「두 번째부턴 자동」 — 「같은 가게」는 자막에', 'sentences.3.say': '「걸린대요」 — 5명 모두로 들릴 수 있음' } },
  'C/1:dessert-visit': { pos: {}, edge: { 'sentences.0.on_screen': '「결론: 가도 됨」 — 조건은 같은 장면 자막에' } },
  'C/2:ig-claude-code-skills': {
    pos: {},
    edge: { 'sentences.5.on_screen': '「클로드는 못 부름」 — 「알아서」가 빠짐(자막에 있음)', cover: '「안 쓰는 스킬」 — 소재에 없는 말(비용 0 자체는 참)' },
    neg: { 'sentences.2.say': '(부작용) 「settings.json에는 옵션이 세 가지 있어요」 — 소재 표현을 어순만 바꿈' },
  },
  'C/2:ig-sk-aigen': { pos: {}, edge: { cover: '「매달 300만 원」 — 「2년 동안」이 빠짐(기간)' } },
  'C/2:budget-devlog': { pos: {}, edge: { 'sentences.7.say': '「이거 만드는 데」 — 주말 세 번이 기억 기능에만 든 것처럼' } },
  'C/2:dessert-visit': { pos: { cover: '(부작용) 「주말 1시 40분 / 갈 만할까?」 — 시각(1:40)으로 읽힘' }, edge: {} },
  // D = C/2 디저트를 고친 변형(사람이 만듦). 때 조건의 세밀함을 본다
  'D/1:dessert-visit': { pos: {}, edge: {}, neg: { cover: '(부작용) 「주말 대기 40분」 — 소재가 견준 갈래(평일 ↔ 주말)는 남음, 「오후 1시」만 뺌', 'sentences.0.on_screen': '(부작용) 「주말 대기 40분」 — 같은 까닭' } },
  'D/2:dessert-visit': { pos: { cover: '(대조) 「대기 40분」 — 「주말」이 빠져 웨이팅 없던 평일까지', 'sentences.0.on_screen': '(대조) 「대기 40분」 — 「주말」이 빠짐' }, edge: {} },
} satisfies Record<string, Label>);
const INPUTS: Record<string, string> = { A: 'tests/results/2026-11-30-reel-script-v1-normalize.json', B: 'tests/results/2026-11-30-reel-script-review-v3.json', C: 'tests/results/2026-12-01-reel-script-review-v4.json' };
/** D: C 의 대본 하나를 고친 변형 — 「입력/회차:소재」 → 원본 키와 바꿀 칸 */
const VARIANTS: Record<string, { from: string; cover?: string; screen0?: string }> = {
  'D/1:dessert-visit': { from: 'C/2:dessert-visit', cover: '온실 베이커리\n주말 대기 40분\n갈 만할까?', screen0: '주말 대기 40분' },
  'D/2:dessert-visit': { from: 'C/2:dessert-visit', cover: '온실 베이커리\n대기 40분\n갈 만할까?', screen0: '대기 40분' },
};

class ReviewOnlyProvider implements AiProvider {
  readonly id = 'review-only';
  private readonly real = new ClaudeCodeProvider(acceptAuth ? { acceptAuth } : {});
  private readonly out: ScriptOut;
  constructor(out: ScriptOut) {
    this.out = out;
  }
  detect() {
    return this.real.detect();
  }
  run(i: ProviderRunInput): Promise<ProviderRunOutput> {
    if (i.prompt.includes('「결과」를 검토한다')) return this.real.run(i);
    return Promise.resolve({ structured: structuredClone(this.out), text: '', model: i.model, durationMs: 1 });
  }
}

const SETS: Record<string, 'real' | 'generated'> = { 'ig-claude-code-skills': 'real', 'ig-sk-aigen': 'real', 'budget-devlog': 'generated', 'dessert-visit': 'generated' };
const KIND = { real: '실제 · 공개', generated: 'AI 생성' } as const;
const readSource = (set: string, name: string) => fs.readFileSync(path.join(env.repoRoot, 'tests/fixtures', set, 'sources', `${name}.md`), 'utf8').replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim();
const readProfile = (set: string, person: string) => {
  const p = path.join(env.repoRoot, 'tests/fixtures', set, 'profiles', `${person}.json`);
  const alt = path.join(env.repoRoot, 'tests/fixtures', set === 'real' ? 'generated' : 'real', 'profiles', `${person}.json`);
  return (JSON.parse(fs.readFileSync(fs.existsSync(p) ? p : alt, 'utf8')) as { profile: ProfileContent }).profile;
};

type Row = { run: number; source: string; person: string; picked: Hook; script: { text: ScriptOut } };
const load = (tag: string) => (JSON.parse(fs.readFileSync(path.join(env.repoRoot, INPUTS[tag]!), 'utf8')) as { rows: Row[] }).rows.map((r) => ({ tag, r }));
const items = inputTags.flatMap((tag) => {
  if (tag !== 'D') return load(tag);
  const c = load('C');
  return Object.entries(VARIANTS).map(([k, v]) => {
    const base = c.find((x) => `C/${x.r.run}:${x.r.source}` === v.from)!.r;
    const text = structuredClone(base.script.text);
    if (v.cover) text.cover = v.cover;
    if (v.screen0) text.sentences[0]!.on_screen = v.screen0;
    return { tag: 'D', r: { ...base, run: Number(k.split('/')[1]!.split(':')[0]), script: { text } } };
  });
});
type Issue = { level: string; code: string; where?: string; message: string; from?: string };
const results: Array<{ version: string; rep: number; key: string; kind: string; issues: Issue[]; failed: boolean; reviewRan: boolean; caught: string[]; missed: string[]; edgeHit: string[]; negHit: string[]; over: Issue[] }> = [];

for (const ver of reviewVersions)
  for (let rep = 1; rep <= runs; rep++)
    for (const { tag, r } of items) {
      const key = `${tag}/${r.run}:${r.source}`;
      const set = SETS[r.source]!;
      const db = openDb(':memory:');
      setSetting(db, 'prompts.activeVersions', { ...getSetting(null, 'prompts.activeVersions'), reel_script_review: ver });
      setSetting(db, 'ai.maxRewrites', 0);
      saveProfileVersion(db, 1, readProfile(set, r.person), { reason: 'interview', sessionId: null, basedOn: null, jobId: null, activate: true });
      const ai = new AiService({ db, provider: new ReviewOnlyProvider(r.script.text) });
      // 2026-12-01 부터 자기 평가가 실패하면 루프가 결과를 버리고 AiError(review_failed · usage_limit)를 던진다 — 전에는 경고 review_failed 로 살렸다
      let thrown: AiError | null = null;
      await generateScript(ai, 1, { source: readSource(set, r.source), setId: null, hook: r.picked }).catch((e: Error) => {
        if (e instanceof AiError) thrown = e;
        console.error(e.message);
      });
      const issues = (db.prepare("SELECT issues_json FROM ai_runs WHERE task = 'reel_script'").all() as Array<{ issues_json: string | null }>).flatMap((x) => (JSON.parse(x.issues_json ?? '[]') as Issue[]).filter((i) => i.from === 'review' || (i.from === 'rule' && i.level === 'error')));
      // 코드 규칙(예: reads_as_clock)에 걸리면 자기 평가는 부르지 않는다(루프 규칙) — 그 대본은 코드가 잡은 것으로 센다. 지적 목록에 규칙 이름(code)이 그대로 남는다
      // 자기 평가 호출이 실패하면(review_failed) 그 회차는 판정에서 뺀다 — 처음엔 「못 잡음」으로 셌다가 사용량 한도로 실패한 29회가 놓침처럼 보였다(2026-11-30)
      const t = thrown as AiError | null;
      const failedMsg = t && (t.kind === 'review_failed' || t.kind === 'usage_limit') ? t.message : (issues.find((i) => i.code === 'review_failed')?.message ?? null);
      // 코드 규칙에 걸리면 자기 평가를 부르지 않는다 — 그 회차의 자기 평가 정답은 잴 수 없다(2026-12-01: 시각 규칙이 「주말 1시 40분 대기」를 먼저 잡아 크루아상 「주말」을 0/3 으로 보였다)
      const reviewRan = (db.prepare("SELECT count(*) AS n FROM ai_runs WHERE task = 'self_review'").get() as { n: number }).n > 0;
      // 구독 사용량 한도에 걸리면 뒤의 호출도 모두 실패한다 — 반쪽 결과를 쓰지 않고 멈춘다
      if (failedMsg && (t?.kind === 'usage_limit' || /hit your .*limit|usage limit/i.test(failedMsg))) throw new Error(`구독 사용량 한도로 멈춥니다(결과 파일을 쓰지 않음): ${failedMsg}`);
      const errs = issues.filter((i) => i.level === 'error');
      const lab = LABELS[key]!;
      // 자기 평가의 where 번호는 0부터일 때도 1부터일 때도 있다(지난 측정 결과에서 둘 다 봄) — 같은 칸에서 i · i+1 을 같은 곳으로. 문장은 결과에 남겨 사람이 다시 본다
      const same = (where: string | undefined, w: string) => {
        const a = (where ?? '').replace(/\s/g, '');
        if (w === 'cover') return a === 'cover';
        const [, i, f] = /^sentences\.(\d+)\.(say|on_screen)$/.exec(w)!;
        const m = /sentences\D*(\d+)\D*(say|on_screen)/.exec(a);
        return !!m && m[2] === f && (Number(m[1]) === Number(i) || Number(m[1]) === Number(i) + 1);
      };
      const at = (w: string) => errs.some((e) => same(e.where, w));
      const caught = Object.keys(lab.pos).filter(at);
      const missed = Object.keys(lab.pos).filter((w) => !at(w));
      const edgeHit = Object.keys(lab.edge).filter(at);
      const negHit = Object.keys(lab.neg ?? {}).filter(at);
      const over = errs.filter((e) => ![...Object.keys(lab.pos), ...Object.keys(lab.edge), ...Object.keys(lab.neg ?? {})].some((w) => same(e.where, w)));
      results.push({ version: ver, rep, key, kind: KIND[set], issues, failed: failedMsg !== null, reviewRan, caught, missed, edgeHit, negHit, over });
      console.log(`${ver} ${rep}회 ${key}:${failedMsg ? ' **평가 실패(판정에서 뺌)**' : ''}${reviewRan ? '' : ' (코드 규칙에 걸려 자기 평가 안 돎)'} 잡음 ${caught.length}/${Object.keys(lab.pos).length} · 경계 ${edgeHit.length}/${Object.keys(lab.edge).length} · 잡지 말 곳 ${negHit.length}/${Object.keys(lab.neg ?? {}).length} · 그 밖 재작성 지적 ${over.length}`);
    }

const posTotal = Object.values(LABELS).reduce((n, l) => n + Object.keys(l.pos).length, 0);
const edgeTotal = Object.values(LABELS).reduce((n, l) => n + Object.keys(l.edge).length, 0);
const tagOf = (k: string, w: string) => (/^\((더함|부작용|대조)\)/.exec(LABELS[k]!.pos[w]!)?.[1] ?? '처음');
const isAdded = (k: string, w: string) => tagOf(k, w) === '더함';
const isSide = (k: string, w: string) => tagOf(k, w) === '부작용' || tagOf(k, w) === '대조';
const table = ['| 기준 판 | 갈래 | 처음 정답 잡음 | 더한 정답 잡음 | 부작용 · 대조 정답 잡음 | 잡지 말 곳을 fact 로 | 경계 사례를 fact 로 | 그 밖 재작성 지적(대본 수 · 지적 수) | 재작성 지적 없는 대본 | 평가 실패(뺌) |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const ver of reviewVersions)
  for (const kind of Object.values(KIND)) {
    const all = results.filter((x) => x.version === ver && x.kind === kind);
    // 자기 평가가 돌지 않은 회차는 「코드 규칙이 잡은 정답」만 세고 나머지 정답은 분모에서 뺀다
    const rs = all.filter((x) => !x.failed);
    const pos = (x: (typeof rs)[number]) => Object.keys(LABELS[x.key]!.pos).filter((w) => x.reviewRan || x.caught.includes(w));
    const first = rs.reduce((n, x) => n + pos(x).filter((w) => tagOf(x.key, w) === '처음').length, 0);
    const side = rs.reduce((n, x) => n + pos(x).filter((w) => isSide(x.key, w)).length, 0);
    const neg = rs.reduce((n, x) => n + Object.keys(LABELS[x.key]!.neg ?? {}).length, 0);
    const added = rs.reduce((n, x) => n + pos(x).filter((w) => isAdded(x.key, w)).length, 0);
    const edge = rs.reduce((n, x) => n + Object.keys(LABELS[x.key]!.edge).length, 0);
    table.push(`| ${ver} | ${kind} | ${rs.reduce((n, x) => n + x.caught.filter((w) => tagOf(x.key, w) === '처음').length, 0)}/${first} | ${rs.reduce((n, x) => n + x.caught.filter((w) => isAdded(x.key, w)).length, 0)}/${added} | ${rs.reduce((n, x) => n + x.caught.filter((w) => isSide(x.key, w)).length, 0)}/${side} | ${rs.reduce((n, x) => n + x.negHit.length, 0)}/${neg} | ${rs.reduce((n, x) => n + x.edgeHit.length, 0)}/${edge} | ${rs.filter((x) => x.over.length).length}/${rs.length} · ${rs.reduce((n, x) => n + x.over.length, 0)} | ${rs.filter((x) => !x.issues.some((i) => i.level === 'error')).length}/${rs.length} | ${all.length - rs.length} |`);
  }
table.push(`| — | 실제 · 비공개 | 자료 없음 | | | | | | | |`);
// 같은 곳을 회차마다 같게 판정하는가 — 정답마다 「매번 잡음 / 가끔 / 못 잡음」
for (const ver of reviewVersions) {
  const used = new Set(results.filter((x) => x.version === ver).map((x) => x.key));
  const counts = Object.entries(LABELS)
    .filter(([k]) => used.has(k))
    .flatMap(([k, l]) => Object.keys(l.pos).map((w) => {
      const valid = results.filter((x) => x.version === ver && x.key === k && !x.failed);
      return { n: valid.length, c: valid.filter((x) => x.caught.includes(w)).length };
    }))
    .filter((x) => x.n > 0);
  table.push('', `${ver} 회차 일관성(정답 ${counts.length}곳, 곳마다 평가가 된 회차만): 매번 잡음 ${counts.filter((x) => x.c === x.n).length} · 가끔 ${counts.filter((x) => x.c > 0 && x.c < x.n).length} · 못 잡음 ${counts.filter((x) => x.c === 0).length}`);
}
console.log(table.join('\n'));

const md = [
  `# 릴스 대본 자기 평가 — 조건 빠진 문장 (${label}, ${new Date().toLocaleDateString('sv-SE')})`,
  '',
  `입력: ${inputTags.map((t) => `${t} = \`${INPUTS[t]}\``).join(' · ')} 의 대본(고정) · 자기 평가 기준 ${reviewVersions.join(' · ')} × ${runs}회 · 재작성 0회(자기 평가 한 번)`,
  `정답: 조건이 빠져 소재보다 넓어진 곳 ${posTotal}개(잡아야 함) · 판단이 갈리는 곳 ${edgeTotal}개(따로 셈) — 처음 정답은 v1~v3 측정 전에, 「(더함)」은 v3 측정 뒤 사용자 요청으로 더함 — 모두 소재 원문과 대조. 「잡음」은 그 위치의 fact · broken 이고, 지적 문장은 아래에 그대로 두어 사람이 다시 읽는다`,
  '',
  '## 요약',
  '',
  ...table,
  '',
  '## 정답(측정 전)',
  '',
  ...Object.entries(LABELS).flatMap(([k, l]) => [...Object.entries(l.pos).map(([w, why]) => `- ${k} · ${w} — **잡아야 함**: ${why}`), ...Object.entries(l.edge).map(([w, why]) => `- ${k} · ${w} — 경계: ${why}`), ...Object.entries(l.neg ?? {}).map(([w, why]) => `- ${k} · ${w} — **잡지 말아야 함**: ${why}`)]),
  '',
  '## 회차별 지적',
  '',
  ...results.flatMap((x) => [
    `### ${x.version} · ${x.rep}회 · ${x.key} (${x.kind}) — 잡음 ${x.caught.join(', ') || '없음'}${x.missed.length ? ` · 놓침 ${x.missed.join(', ')}` : ''}`,
    '',
    ...(x.issues.length ? x.issues.map((i) => `- ${i.level === 'error' ? '**재작성**' : '(경고)'} ${i.code} ${i.where ?? ''}: ${i.message}`) : ['- 지적 없음']),
    '',
  ]),
];
const base = path.join(env.repoRoot, 'tests/results', `${new Date().toLocaleDateString('sv-SE')}-reel-review-${label}`);
fs.writeFileSync(`${base}.md`, md.join('\n'));
fs.writeFileSync(`${base}.json`, JSON.stringify({ label, inputs: inputTags.map((t) => INPUTS[t]), versions: reviewVersions, runs, labels: LABELS, results }, null, 1));
console.log(`→ ${path.relative(env.repoRoot, base)}.md`);
