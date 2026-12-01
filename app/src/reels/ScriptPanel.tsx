// 대본(AI) — FR-MK-4 · 2026-11-30. 소재(붙여 넣기 또는 만든 카드 세트) → 훅 후보(원형 4) 고르기 → 대본 → 「편집 화면에 넣기」.
// 넣기 전에는 편집 내용을 바꾸지 않는다. 넣으면 문장마다 자막 하나(시간은 글자 수로 나눈 추정), 화면 글자는 같은 시간의 큰 제목 —
// 편집 되돌리기(⌘Z) 한 번으로 되돌린다. 길이는 「읽는 속도 추정」이라 음성 · 녹음을 넣은 뒤 자막 시간을 맞춰야 한다.
// 「목소리로 읽고 넣기」(2026-12-01): 설정에서 고른 목소리로 문장마다 소리 파일을 만들고, 자막 · 큰 제목 · 소리를 **실제 소리 길이**로 놓는다
import { useEffect, useState } from 'react';
import { FPS, scriptToSubtitles, STYLE_PRESETS, defaultTextStyle, uid, type TextClip } from '../../../server/src/reels/model.ts';
import { blogCall } from '../blog/useBlogJob.tsx';
import { StageLine } from '../StageLine.tsx';
import { useJob } from '../useJob.ts';
import { useCtx } from './context.ts';

type HookType = 'question' | 'twist' | 'result_first' | 'number';
interface Hook {
  type: HookType;
  say: string;
  on_screen: string;
  first_scene: string;
}
interface Script {
  sentences: Array<{ say: string; on_screen: string | null }>;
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
const TYPE_LABEL: Record<HookType, string> = { question: '질문', twist: '반전', result_first: '결과 먼저', number: '숫자' };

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
  const [inserted, setInserted] = useState<{ replacedTitles: number; voice: string | null } | null>(null);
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
    const frames = timing ? Math.max(FPS, cursor) : Math.max(FPS, Math.round(script.seconds * FPS));
    if (narrated) {
      // 만든 소리 파일은 파일 목록에 바로(올리기와 같게 되돌리기 기록에는 넣지 않음 — 서버가 이미 릴스에 적었다)
      c.ed.update((q) => ({ ...q, assets: [...q.assets.filter((a) => !narrated.clips.some((cl) => cl.file === a.file)), ...narrated.clips.map((cl, i) => ({ file: cl.file, kind: 'audio' as const, name: `목소리-${i + 1}`, seconds: cl.seconds }))] }), false);
    }
    // 있던 「큰 제목」은 대본의 화면 글자와 같은 자리에 겹쳐 글자가 엉킨다(시뮬레이션 2026-11-30: 기본 릴스의 「첫 1초에 결과부터」) — 같이 바꾼다
    const isBigTitle = (t: TextClip) => !t.subtitle && t.style.preset === 'title';
    const replacedTitles = script.script.sentences.some((x) => x.on_screen) ? c.p.texts.filter(isBigTitle).length : 0;
    c.ed.update((q) => {
      const sub = q.texts.find((t) => t.subtitle)?.style ?? defaultTextStyle();
      const est = scriptToSubtitles(script.script.sentences.map((x) => x.say).join('\n'), 0, frames, sub);
      // 목소리가 있으면 자막은 그 문장의 소리 + 다음 문장 전까지의 쉼 동안 보인다
      const subs = timing ? est.map((s, i) => ({ ...s, start: timing[i]!.start, duration: timing[i]!.duration + (i < timing.length - 1 ? gap : 0) })) : est;
      const titles: TextClip[] = script.script.sentences.flatMap((x, i) =>
        x.on_screen ? [{ id: uid(), start: subs[i]!.start, duration: subs[i]!.duration, text: x.on_screen, subtitle: false, style: { ...defaultTextStyle(), ...STYLE_PRESETS.title.style } }] : [],
      );
      // 지금 자막만 바꾼다(손으로 넣은 제목 글자는 그대로) — 같은 대본을 두 번 넣어 제목이 겹치지 않게 넣은 뒤엔 단추를 막는다
      const voices = narrated ? narrated.clips.map((cl, i) => ({ id: uid(), start: timing![i]!.start, duration: timing![i]!.duration, src: c.media(cl.file), trim: 0, volume: 1 })) : [];
      return { ...q, texts: [...q.texts.filter((t) => !t.subtitle && !(titles.length && isBigTitle(t))), ...subs, ...titles], audio: [...q.audio, ...voices] };
    });
    setInserted({ replacedTitles, voice: narrated ? `${narrated.engine === 'local' ? '기본 목소리' : narrated.engine} · 소리 ${narrated.clips.length}개 · 약 ${(frames / FPS).toFixed(1)}초` : null });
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
        <b>대본(AI)</b> <span className="muted small">훅 후보 → 대본 → 편집 화면 · 숫자 · 이름은 소재에 있는 것만</span>
        <span className="grow" />
        <button className="small ghost" onClick={onClose}>닫기</button>
      </header>
      <div className="script-src">
        <label className="small">
          만든 카드 세트로{' '}
          <select value={setId} onChange={(e) => setSetId(e.target.value)}>
            <option value="">(쓰지 않음 — 아래에 붙여 넣기)</option>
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
          <span className="muted small">훅 보통 20초 · 대본 1~2분 · AI 1번 + 2번(규칙에 걸리면 더)</span>
        </div>
        {jobId && <StageLine stage={job?.stage} />}
        {error && <p className="note error small">{error}</p>}
      </div>
      {hooks && (
        <div className="hooks" role="radiogroup" aria-label="훅 후보">
          {hooks.map((h, i) => (
            <button key={i} role="radio" aria-checked={picked === i} className={`hook${picked === i ? ' on' : ''}`} onClick={() => setPicked(i)}>
              <span className="badge badge-off">{TYPE_LABEL[h.type]}</span>
              <b>{h.say}</b>
              <span className="small">화면 글자: {h.on_screen}</span>
              <span className="muted small">첫 화면: {h.first_scene}</span>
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
          <p className="small">
            문장 {script.script.sentences.length}개 · 읽는 길이 <b>약 {script.seconds}초</b>(글자 수로 낸 추정 — 음성 · 녹음을 넣으면 자막 시간을 맞추세요)
          </p>
          <ol>
            {script.script.sentences.map((x, i) => (
              <li key={i}>
                {x.say} {x.on_screen && <span className="badge badge-off">화면: {x.on_screen}</span>}
              </li>
            ))}
          </ol>
          <p className="small">
            표지 문구: <b style={{ whiteSpace: 'pre-line' }}>{script.script.cover}</b>
          </p>
          {script.script.glosses.map((g) => (
            <label key={g.sentence} className="small gloss-check">
              <input type="checkbox" checked={glossOk.has(g.sentence)} onChange={(e) => setGlossOk((s) => { const n = new Set(s); if (e.target.checked) n.add(g.sentence); else n.delete(g.sentence); return n; })} /> 소재에 없는 설명이에요 — 「{g.term}」 풀이: {g.sentence} · 확인했어요
            </label>
          ))}
          {script.warnings.length > 0 && <p className="muted small">참고(다시 쓰지는 않은 지적): {script.warnings.join(' / ')}</p>}
          <div className="row">
            <button className="primary" disabled={unchecked > 0 || inserted !== null || narrJob !== null || !voice?.ok} onClick={() => void narrate()} title={unchecked ? '소재에 없는 설명을 먼저 확인하세요' : voice && !voice.ok ? voice.why : undefined}>
              {narrJob ? '읽는 중…' : '🔊 목소리로 읽고 넣기'}
            </button>
            <button disabled={unchecked > 0 || inserted !== null || narrJob !== null} onClick={() => insert()} title={unchecked ? '소재에 없는 설명을 먼저 확인하세요' : undefined}>
              글만 넣기
            </button>
            {narrJob && <button className="small ghost" onClick={() => void narr.cancel()}>취소</button>}
          </div>
          <p className="muted small">
            목소리: {voice ? voice.label : '…'}
            {voice && !voice.ok && (
              <>
                {' '}— {voice.why} <a href="#/settings">설정 → 목소리</a>
              </>
            )}
            {voice?.ok && ' — 문장마다 소리를 만들어 자막 시간을 실제 소리 길이에 맞춰요(기본 목소리는 문장마다 약 1초).'}
          </p>
          {inserted && (
            <p className="status ok small">
              넣었어요 — 자막 {script.script.sentences.length}개{inserted.voice ? ` · ${inserted.voice}` : ' · 시간은 글자 수로 낸 추정'}
              {inserted.replacedTitles ? ` · 있던 큰 제목 ${inserted.replacedTitles}개는 대본의 화면 글자로 바꿨어요` : ''}. 되돌리려면 ⌘Z / Ctrl+Z.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
