// 주제로 자동 릴스(2026-12-11, 사용자 「릴스도 주제 리서치 → 그 주제로 대본 생성과 자동 릴스 생성, 요즘 AI 정보 올리는 얼굴 없는 크리에이터처럼」
// → 「주제만 넣고 끝까지」 · 출처 화면은 「넣되 켜고 끄기」). 새 AI 과제는 없다 — 이미 측정한 세 과제를 잇는다:
//   주제 조사(topic_research, 웹 검색) → 찾은 사실 전부를 소재 원문으로 → 훅 후보(reel_hooks) → 첫 후보로 대본(reel_script, 규칙 + 자기 평가)
//   → (켰으면) 문장과 겹치는 사실의 출처 페이지를 찍기. 목소리 · 편집 화면에 넣기는 화면이 기존 「목소리로 읽고 넣기」로 잇는다.
// 근거: 대본의 숫자 · 영문 이름은 조사한 사실 원문(요약 · 제목 포함)으로 코드가 대조한다 — 사람이 사실을 고르지 않는 대신 고른 것과 같은 규칙.
// 첫 훅 후보로 대본이 규칙을 통과하지 못하면 두 번째 후보로 한 번 더(사람이 고를 때 다른 후보를 누르는 것과 같은 일). 그래도 안 되면 저장 없이 실패.
import type { AiService, JobContext } from '../ai/adapter.ts';
import { getSetting } from '../config.ts';
import { piecesToSource, researchTopic, type Fact } from '../sources/research.ts';
import { saveMedia } from './media.ts';
import { generateHooks, generateScript, type Hook, type ScriptOut } from './script.ts';
import { captureSourceShot } from './sourceShot.ts';

export interface AutoShot {
  /** 이 출처 화면을 쓸 대본 문장 번호(0부터) */
  sentence: number;
  file: string;
  host: string;
  url: string;
}
export type AutoResult =
  | { status: 'done'; topic: string; source: string; facts: Fact[]; hook: Hook; script: ScriptOut; seconds: number; warnings: string[]; shots: AutoShot[]; shotNotes: string[]; calls: number; rewrites: number }
  | { status: 'failed'; step: 'research' | 'hooks' | 'script'; errors: string[]; calls: number; rewrites: number };

/** 비교용 낱말 — 숫자(쉼표 지움) · 영문 낱말 · 두 글자 이상 한글 낱말(조사 한 글자는 떼지 않고 그대로 — 겹침 셈은 넉넉하게) */
export function tokensOf(s: string): Set<string> {
  const t = s.toLowerCase().replace(/(\d),(\d)/g, '$1$2');
  return new Set((t.match(/\d+(?:\.\d+)?|[a-z][a-z0-9+.#-]*|[가-힣]{2,}/g) ?? []).map((x) => x.replace(/[.]+$/, '')));
}

/**
 * 문장마다 가장 많이 겹치는 사실 하나(겹침이 minMatch 이상일 때만). 훅 · 마지막 할 일 문장은 출처 화면을 쓰지 않는다 —
 * 훅은 첫 프레임 헤드라인이라 큰 글자가 보여야 하고, 마지막은 할 일 한 줄이라 근거 화면이 어울리지 않는다.
 * 주제 낱말과 사실 절반 이상에 든 낱말은 세지 않는다 — 2026-12-11 「Claude Code 새 기능」에서 모든 사실에 든 「claude · code」 두 개만으로
 * 「/usage 를 입력해요」 문장에 「세션 간 메시징」 화면이 붙었다(다른 기능 문단에 형광펜)
 */
export function matchFacts(sentences: ScriptOut['sentences'], facts: Pick<Fact, 'text' | 'snippet' | 'title'>[], minMatch: number, topic = ''): Array<number | null> {
  const ft = facts.map((f) => tokensOf(`${f.text} ${f.snippet} ${f.title}`));
  const common = tokensOf(topic);
  if (facts.length >= 3) {
    const seen = new Map<string, number>();
    for (const f of ft) for (const w of f) seen.set(w, (seen.get(w) ?? 0) + 1);
    for (const [w, n] of seen) if (n >= Math.ceil(facts.length / 2)) common.add(w);
  }
  return sentences.map((x, i) => {
    if (i === 0 || i === sentences.length - 1 || x.beat === 'hook' || x.beat === 'action') return null;
    const st = new Set([...tokensOf(`${x.say} ${x.on_screen ?? ''}`)].filter((w) => !common.has(w)));
    let best: number | null = null;
    let score = 0;
    ft.forEach((f, j) => {
      const n = [...st].filter((w) => f.has(w)).length;
      if (n > score) { score = n; best = j; }
    });
    return score >= minMatch ? best : null;
  });
}

export async function autoReel(ai: AiService, brandId: number, input: { topic: string; reelId: number; dataDir: string; sourceShots: boolean }, job?: JobContext): Promise<AutoResult> {
  const db = ai.db;
  let calls = 0;
  let rewrites = 0;
  const research = await researchTopic(ai, input.topic, job);
  if (research.status !== 'found' || research.facts.length === 0) {
    return { status: 'failed', step: 'research', errors: research.status === 'failed' ? research.errors : ['쓸 만한 사실을 찾지 못했어요. 주제를 조금 더 구체적으로(도구 이름 · 기능) 적어 보세요.'], calls, rewrites };
  }
  const facts = research.facts;
  const source = piecesToSource(input.topic, facts.map((f) => ({ text: f.text, quote: f.snippet, title: f.title, url: f.url, date: f.date })));
  const hooks = await generateHooks(ai, brandId, { source, setId: null }, job);
  calls += hooks.calls;
  rewrites += hooks.rewrites;
  if (hooks.status !== 'done' || hooks.hooks.length === 0) return { status: 'failed', step: 'hooks', errors: hooks.status === 'failed' ? hooks.errors : ['훅 후보가 나오지 않았어요.'], calls, rewrites };

  let hook = hooks.hooks[0]!;
  let script = await generateScript(ai, brandId, { source, setId: null, hook }, job);
  calls += script.calls;
  rewrites += script.rewrites;
  if (script.status !== 'done' && hooks.hooks[1] && !job?.signal.aborted) {
    hook = hooks.hooks[1];
    script = await generateScript(ai, brandId, { source, setId: null, hook }, job);
    calls += script.calls;
    rewrites += script.rewrites;
  }
  if (script.status !== 'done') return { status: 'failed', step: 'script', errors: script.errors, calls, rewrites };

  const shots: AutoShot[] = [];
  const shotNotes: string[] = [];
  if (input.sourceShots) {
    const cfg = getSetting(db, 'reels.auto');
    const match = matchFacts(script.script.sentences, facts, cfg.minMatch, input.topic);
    // 사실 하나는 한 번만 찍는다(처음 나온 문장에) — 같은 화면이 두 번 나오지 않게
    const firstUse = new Map<number, number>();
    match.forEach((f, i) => { if (f !== null && !firstUse.has(f)) firstUse.set(f, i); });
    for (const [f, sentence] of [...firstUse].slice(0, cfg.maxShots)) {
      if (job?.signal.aborted) break;
      const fact = facts[f]!;
      const r = await captureSourceShot(db, fact.url, fact.snippet, job?.signal);
      if (!r.ok) { shotNotes.push(`${fact.host} — ${r.why}`); continue; }
      const asset = saveMedia(input.dataDir, input.reelId, new Uint8Array(r.png), `출처-${fact.host}.png`, getSetting(db, 'reels.maxUploadBytes'));
      shots.push({ sentence, file: asset.file, host: fact.host, url: fact.url });
    }
    if (!firstUse.size) shotNotes.push('대본 문장과 겹치는 사실이 없어 출처 화면을 찍지 않았어요');
  }
  return {
    status: 'done',
    topic: input.topic,
    source,
    facts,
    hook,
    script: script.script,
    seconds: script.seconds,
    warnings: script.warnings,
    shots,
    shotNotes,
    calls,
    rewrites,
  };
}
