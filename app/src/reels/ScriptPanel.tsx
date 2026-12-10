// 대본(AI) — FR-MK-4 · 2026-11-30. 소재(붙여 넣기 또는 만든 카드 세트) → 훅 후보(원형 4) 고르기 → 대본 → 「편집 화면에 넣기」.
// 넣기 전에는 편집 내용을 바꾸지 않는다. 넣으면 문장마다 자막 하나(시간은 글자 수로 나눈 추정), 화면 글자는 같은 시간의 큰 제목 —
// 편집 되돌리기(⌘Z) 한 번으로 되돌린다. 길이는 「읽는 속도 추정」이라 음성 · 녹음을 넣은 뒤 자막 시간을 맞춰야 한다.
// 「목소리로 읽고 넣기」(2026-12-01): 설정에서 고른 목소리로 문장마다 소리 파일을 만들고, 자막 · 큰 제목 · 소리를 **실제 소리 길이**로 놓는다
import { useEffect, useState } from 'react';
import { FPS } from '../../../server/src/reels/model.ts';
import { BEAT_EMOJI, BEAT_LABEL, scriptToTimeline, type ScriptSentence } from '../../../server/src/reels/scriptTimeline.ts';
import { blogCall } from '../blog/useBlogJob.tsx';
import { StageLine } from '../StageLine.tsx';
import { useJob } from '../useJob.ts';
import { useCtx } from './context.ts';

type HookType = 'question' | 'twist' | 'result_first' | 'number' | 'list_promise' | 'mistake' | 'compare' | 'audience' | 'story';
interface Hook {
  type: HookType;
  say: string;
  on_screen: string;
  first_scene: string;
}
interface Script {
  sentences: ScriptSentence[];
  cover: string;
  glosses: Array<{ sentence: string; term: string }>;
}
interface Narrated {
  clips: Array<{ file: string; seconds: number; text: string }>;
  engine: string;
  voice: string;
  gapSeconds: number;
}
interface VoiceView {
  choice: { engine: 'local' | 'fish' | 'elevenlabs'; localVoice: string };
  local: { voices: Array<{ id: string; name: string }> };
  ready: { ok: boolean; message: string; hint: string };
}
const TYPE_LABEL: Record<HookType, string> = { question: '질문', twist: '반전', result_first: '결과 먼저', number: '숫자', list_promise: '목록 예고', mistake: '실수 경고', compare: '비교', audience: '대상 부르기', story: '이야기 시작' };
/** 훅 원형 이모지 — 뱃지로 줄여 보인다(2026-12-09) */
const TYPE_EMOJI: Record<HookType, string> = { question: '❓', twist: '🔄', result_first: '🏁', number: '🔢', list_promise: '📋', mistake: '⚠️', compare: '⚖️', audience: '🙋', story: '📖' };

export function ScriptPanel({ onClose }: { onClose: () => void }) {
  const c = useCtx();
  const [source, setSource] = useState('');
  const [setId, setSetId] = useState<string>('');
  const [sets, setSets] = useState<Array<{ id: number; cover: string }>>([]);
  const [hooks, setHooks] = useState<Hook[] | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [script, setScript] = useState<{ script: Script; seconds: number; warnings: string[] } | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [glossOk, setGlossOk] = useState<Set<string>>(new Set());
  const [inserted, setInserted] = useState<{ replacedTitles: number; voice: string | null; scenes: 'laid' | 'memo' | null } | null>(null);
  const [voice, setVoice] = useState<{ ok: boolean; label: string; why: string } | null>(null);
  const [narrJob, setNarrJob] = useState<string | null>(null);

  useEffect(() => {
    void blogCall<{ sets: Array<{ id: number; cover: string }> }>('GET', '/api/reels/script/sets').then((r) => r.ok && setSets(r.data.sets));
    // 고른 목소리 — 준비 전이면 이유와 설정으로 가는 길을 보인다
    void blogCall<VoiceView>('GET', '/api/voice').then((r) => {
      if (!r.ok) return;
      const d = r.data;
      const label = d.choice.engine === 'local' ? `기본 목소리 · ${d.local.voices.find((x) => x.id === d.choice.localVoice)?.name ?? d.choice.localVoice}` : d.choice.engine === 'fish' ? 'Fish Audio' : 'ElevenLabs';
      setVoice({ ok: d.ready.ok, label, why: d.ready.ok ? '' : `${d.ready.message} ${d.ready.hint}` });
    });
  }, []);

  const { job, cancel } = useJob(
    jobId,
    (j) => {
      setJobId(null);
      const r = j.result as { status?: string; hooks?: Hook[]; script?: Script; seconds?: number; warnings?: string[]; errors?: string[] } | null;
      if (j.phase !== 'done') return setError(j.phase === 'cancelled' ? '취소했어요.' : `${j.error?.message ?? '실패했어요.'} ${j.error?.hint ?? ''}`);
      if (r?.status === 'failed') return setError(`규칙을 통과한 결과가 나오지 않았어요. 다시 해 보세요. ${r.errors?.slice(0, 2).join(' / ') ?? ''}`);
      if (r?.hooks) setHooks(r.hooks);
      if (r?.script) setScript({ script: r.script, seconds: r.seconds ?? 0, warnings: r.warnings ?? [] });
    },
    () => setJobId(null),
  );

  const input = () => ({ source: setId ? null : source, setId: setId ? Number(setId) : null });
  const start = async (url: string, body: unknown) => {
    setError(null);
    const r = await blogCall<{ jobId: string }>('POST', url, body);
    if (!r.ok) return setError(r.data.error ?? '시작하지 못했어요.');
    setJobId(r.data.jobId);
  };
  const askHooks = () => (setHooks(null), setPicked(null), setScript(null), setInserted(null), void start('/api/reels/script/hooks', input()));
  const askScript = () => (setScript(null), setInserted(null), setGlossOk(new Set()), void start('/api/reels/script/write', { ...input(), hook: hooks![picked!] }));

  const unchecked = script ? script.script.glosses.filter((g) => !glossOk.has(g.sentence)).length : 0;
  /**
   * 편집 화면에 넣기 — 지금 자막은 바꾸고(제목 글자는 그대로), 문장 = 자막 하나 · 화면 글자 = 같은 시간의 큰 제목.
   * 목소리로 읽었으면(narrated) 문장마다 실제 소리 길이 + 쉼으로 시간을 정하고 소리 줄에 소리를 놓는다 — 없으면 글자 수로 나눈 추정
   */
  const insert = (narrated?: Narrated) => {
    if (!script) return;
    const gap = narrated ? Math.round(narrated.gapSeconds * FPS) : 0;
    let cursor = 0;
    const timing = narrated?.clips.map((cl) => {
      const t = { start: cursor, duration: Math.max(1, Math.ceil(cl.seconds * FPS)) };
      cursor += t.duration + gap;
      return t;
    });
    if (narrated) {
      // 만든 소리 파일은 파일 목록에 바로(올리기와 같게 되돌리기 기록에는 넣지 않음 — 서버가 이미 릴스에 적었다)
      c.ed.update((q) => ({ ...q, assets: [...q.assets.filter((a) => !narrated.clips.some((cl) => cl.file === a.file)), ...narrated.clips.map((cl, i) => ({ file: cl.file, kind: 'audio' as const, name: `목소리-${i + 1}`, seconds: cl.seconds }))] }), false);
    }
    // 자막 · 큰 제목 · (대본에 장면 지시가 있으면) 문장마다 장면 — 규칙은 scriptToTimeline 한 곳(테스트 있음)
    const r = scriptToTimeline(c.p, script.script.sentences, { totalSeconds: script.seconds, timing, gapFrames: gap });
    const hasShots = script.script.sentences.some((x) => x.shot);
    c.ed.update((q) => {
      const t = scriptToTimeline(q, script.script.sentences, { totalSeconds: script.seconds, timing, gapFrames: gap });
      const voices = narrated ? narrated.clips.map((cl, i) => ({ id: `v${i}-${cl.file}`, start: timing![i]!.start, duration: timing![i]!.duration, src: c.media(cl.file), trim: 0, volume: 1 })) : [];
      return { ...t.doc, audio: [...q.audio, ...voices] };
    });
    setInserted({ replacedTitles: r.replacedTitles, voice: narrated ? `${narrated.engine === 'local' ? '기본 목소리' : narrated.engine} · 소리 ${narrated.clips.length}개 · 약 ${(r.frames / FPS).toFixed(1)}초` : null, scenes: !hasShots ? null : r.scenesLaid ? 'laid' : 'memo' });
  };

  const narr = useJob(
    narrJob,
    (j) => {
      setNarrJob(null);
      if (j.phase !== 'done') return setError(j.phase === 'cancelled' ? '취소했어요.' : `${j.error?.message ?? '읽지 못했어요.'} ${j.error?.hint ?? ''}`);
      insert(j.result as unknown as Narrated);
    },
    () => setNarrJob(null),
  );
  const narrate = async () => {
    if (!script) return;
    setError(null);
    const r = await blogCall<{ jobId: string }>('POST', `/api/reels/${c.reelId}/narrate`, { sentences: script.script.sentences.map((x) => x.say) });
    if (!r.ok) return setError(`${r.data.error ?? '시작하지 못했어요.'} ${(r.data as { hint?: string }).hint ?? ''}`);
    setNarrJob(r.data.jobId);
  };

  return (
    <section className="motion-panel script-panel" aria-label="대본(AI)">
      <header>
        <b>대본(AI)</b> <span className="chip" title="숫자 · 이름은 소재에 있는 것만 써요 — 코드가 확인해요">🔒 근거만</span>
        <span className="grow" />
        <button className="small ghost" onClick={onClose}>닫기</button>
      </header>
      <div className="script-src">
        <label className="small">
          🃏 카드 세트{' '}
          <select value={setId} onChange={(e) => setSetId(e.target.value)}>
            <option value="">직접 붙여 넣기</option>
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · {s.cover}
              </option>
            ))}
          </select>
        </label>
        {!setId && <textarea rows={5} value={source} placeholder="릴스로 말할 소재 — 메모 · 정리한 글을 그대로 붙여 넣으세요. 숫자 · 이름은 여기 있는 것만 대본에 들어가요." onChange={(e) => setSource(e.target.value)} />}
        <div className="row">
          <button className="primary" disabled={jobId !== null || (!setId && source.trim().length < 20)} onClick={askHooks}>
            {hooks ? '훅 후보 다시 만들기' : '훅 후보 만들기'}
          </button>
          {jobId && <button onClick={() => void cancel()}>취소</button>}
          <span className="chip" title="훅 보통 20초 · 대본 1~2분 · AI 1번 + 2번(규칙에 걸리면 더)">⏱ 1~2분</span>
        </div>
        {jobId && <StageLine stage={job?.stage} startedAt={job?.startedAt} />}
        {error && <p className="note error small">{error}</p>}
      </div>
      {hooks && (
        <div className="hooks" role="radiogroup" aria-label="훅 후보">
          {hooks.map((h, i) => (
            <button key={i} role="radio" aria-checked={picked === i} className={`hook${picked === i ? ' on' : ''}`} onClick={() => setPicked(i)}>
              <span className="hook-head">
                <span className="chip" title={TYPE_LABEL[h.type]}>
                  {TYPE_EMOJI[h.type]} {TYPE_LABEL[h.type]}
                </span>
                <span className="chip soft" title="화면 글자">🖥 {h.on_screen}</span>
                <span className="chip ghost" title={`첫 화면: ${h.first_scene}`} aria-label={`첫 화면: ${h.first_scene}`}>
                  🎬
                </span>
              </span>
              <b>{h.say}</b>
            </button>
          ))}
          <div className="row">
            <button className="primary" disabled={picked === null || jobId !== null} onClick={askScript}>
              이 훅으로 대본 쓰기
            </button>
          </div>
        </div>
      )}
      {script && (
        <div className="script-out">
          <p className="chips">
            <span className="chip">📝 {script.script.sentences.length}문장</span>
            <span className="chip" title="글자 수로 낸 추정 — 목소리 · 녹음을 넣으면 실제 길이로 맞춰요">⏱ 약 {Math.round(script.seconds)}초</span>
            <span className="chip soft" title="표지 문구">🖼 {script.script.cover.replace(/\s*\n\s*/g, ' ')}</span>
          </p>
          <ol>
            {script.script.sentences.map((x, i) => (
              <li key={i}>
                {x.beat && (
                  <span className="beat" title={BEAT_LABEL[x.beat]} aria-label={BEAT_LABEL[x.beat]}>
                    {BEAT_EMOJI[x.beat]}
                  </span>
                )}
                <span className="say">{x.say}</span>
                {x.on_screen && <span className="chip soft" title="화면 글자">🖥 {x.on_screen}</span>}
                {x.shot && (
                  <span className="chip ghost" title={`장면: ${x.shot}`} aria-label={`장면: ${x.shot}`}>
                    🎬
                  </span>
                )}
              </li>
            ))}
          </ol>
          {script.script.glosses.map((g) => (
            <label key={g.sentence} className="small gloss-check">
              <input type="checkbox" checked={glossOk.has(g.sentence)} onChange={(e) => setGlossOk((s) => { const n = new Set(s); if (e.target.checked) n.add(g.sentence); else n.delete(g.sentence); return n; })} /> ⚠ 「{g.term}」 {g.sentence} <span className="muted">— 소재 밖 풀이, 확인했어요</span>
            </label>
          ))}
          {script.warnings.length > 0 && (
            <details className="small notes">
              <summary className="chip ghost">💬 참고 {script.warnings.length}</summary>
              <ul>{script.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </details>
          )}
          <div className="row">
            <button className="primary" disabled={unchecked > 0 || inserted !== null || narrJob !== null || !voice?.ok} onClick={() => void narrate()} title={unchecked ? '소재에 없는 설명을 먼저 확인하세요' : voice && !voice.ok ? voice.why : undefined}>
              {narrJob ? '읽는 중…' : '🔊 목소리로 읽고 넣기'}
            </button>
            <button disabled={unchecked > 0 || inserted !== null || narrJob !== null} onClick={() => insert()} title={unchecked ? '소재에 없는 설명을 먼저 확인하세요' : undefined}>
              글만 넣기
            </button>
            {narrJob && <button className="small ghost" onClick={() => void narr.cancel()}>취소</button>}
          </div>
          <p className="chips small">
            {voice?.ok ? (
              <span className="chip" title="문장마다 소리를 만들어 자막 시간을 실제 소리 길이에 맞춰요(기본 목소리는 문장마다 약 1초)">🔊 {voice.label}</span>
            ) : (
              <a className="chip warn" href="#/settings" title={voice?.why ?? ''}>
                🔇 목소리 없음 · 설정에서 받기
              </a>
            )}
          </p>
          {inserted && (
            <p
              className="status ok small"
              title={`${inserted.voice ? inserted.voice : '시간은 글자 수로 낸 추정'}${inserted.replacedTitles ? ` · 있던 큰 제목 ${inserted.replacedTitles}개는 대본의 화면 글자로 바꿨어요` : ''}${inserted.scenes === 'laid' ? ' · 장면 이름 = 보여 줄 것, 그 자리에 찍은 영상 · 사진을 넣으세요' : inserted.scenes === 'memo' ? ' · 영상이 든 장면이 있어 장면 지시는 메모에 적었어요' : ''}`}
            >
              ✅ 넣었어요 · 💬 자막 {script.script.sentences.length}{inserted.scenes === 'laid' ? ` · 🎬 장면 ${script.script.sentences.length}` : ''}{inserted.voice ? ' · 🔊' : ''} · ⌘Z 되돌리기
            </p>
          )}
        </div>
      )}
    </section>
  );
}
