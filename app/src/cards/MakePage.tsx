// 카드뉴스 만들기 (FR-MK-1): 소재 붙여넣기 → 표지 제목 후보(고정 틀로 그린 PNG) → 고르기 → 본문 → 세트.
// 2회 재작성 뒤에도 넘친 카드는 어느 칸이 약 몇 자 넘쳤는지 보이고 직접 줄이게 한다(줄여야 저장).
// 긴 AI 작업은 진행·취소를 보이고, 새로고침해도 이어서 보도록 작업 ID 를 이 브라우저에 임시 저장한다
import { Icon } from '../ui/Icon.tsx';
import { PageHead, Tag, TimeTag } from '../ui/kit.tsx';
import { loadError } from '../loadError.ts';
import { useCallback, useEffect, useState } from 'react';
import type { InferResponseType } from 'hono/client';
import { api } from '../api.ts';
import { useJob } from '../useJob.ts';
import { KEY, load, save } from './jobStorage.ts';
import type { BodyResult, CoversResult, Overflow } from './makeTypes.ts';
import { JobProgress } from '../ui/JobProgress.tsx';
import { CoverPicker } from './CoverPicker.tsx';
import { OverflowEditor } from './OverflowEditor.tsx';
import { SetView } from './SetView.tsx';
import { SetHistory } from './SetHistory.tsx';
import { useActivityTask } from './useActivityTask.ts';
import { SAMPLE_SOURCE } from './sampleSource.ts';
import { SourceFinder, type SourceMode } from './SourceFinder.tsx';
import { TemplateSample } from './TemplateSample.tsx';

type State = InferResponseType<typeof api.api.cards.$get>;

/** 홈의 「이 칸으로 만들기」로 왔을 때(#/make?slot=N) 그 칸 번호 */
const slotFromHash = (): number | null => {
  const v = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('slot');
  return v !== null && /^\d+$/.test(v) ? Number(v) : null;
};

/** 작업 콘솔에서 왔을 때(#/make?set=N) 열 세트 */
const setFromHash = (): number | null => {
  const v = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('set');
  return v !== null && /^\d+$/.test(v) ? Number(v) : null;
};

export function MakePage() {
  const [state, setState] = useState<State | null>(null);
  // 홈에서 고른 계획 칸 — 세트를 다 만들면 그 칸에 잇는다(FR-HM-2 · 결정 2026-10-24)
  const [slot, setSlot] = useState<number | null>(slotFromHash);
  const [slotTitle, setSlotTitle] = useState<string | null>(null);
  const [slotNotice, setSlotNotice] = useState<string | null>(null);
  const [body, setBody] = useState('');
  // 소재를 어디서 가져올지 — 내 글 붙여 넣기 · 주제로 웹에서 찾기 · RSS 피드(2026-12-09)
  const [srcMode, setSrcMode] = useState<SourceMode | 'paste'>('paste');
  const [srcNote, setSrcNote] = useState<string | null>(null);
  const [memo, setMemo] = useState('');
  // 대외활동 할 일에서 왔을 때(#/make?task=N) — 할 일 정보를 안내하고, 다 만들면 그 할 일에 잇는다
  const task = useActivityTask();
  const [requested, setRequested] = useState<number | null>(null);
  const [coverJobId, setCoverJobId] = useState<string | null>(() => load(KEY.cover));
  const [bodyJobId, setBodyJobId] = useState<string | null>(() => load(KEY.body));
  const [covers, setCovers] = useState<CoversResult | null>(null);
  const [bodyResult, setBodyResult] = useState<BodyResult | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [viewSet, setViewSet] = useState<number | null>(setFromHash);
  // 작업 콘솔의 줄(#/make?set=N)을 누르면 그 세트를 연다 — 같은 탭 안에서 주소만 바뀌어도
  useEffect(() => {
    const onHash = () => {
      const id = setFromHash();
      if (id === null) return;
      setViewSet(id);
      setTimeout(() => {
        void document.getElementById('set-view')?.scrollIntoView({ block: 'start' });
      }, 300);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // 표지를 만든 뒤에는 입력 칸을 한 줄로 접는다 — 결과가 화면 아래로 밀려 보이지 않았다(2026-12-10 실제 생성 확인). 고른 표지 번호는 후보를 접는 데 쓴다
  const [editSrc, setEditSrc] = useState(false);
  const [chosen, setChosen] = useState<number | null>(() => (load(KEY.chosen) === null ? null : Number(load(KEY.chosen))));

  const refresh = useCallback(() => api.api.cards.$get().then((r) => r.json()).then(setState), []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  // 이미 「만들기」 탭에 있을 때 홈에서 다른 칸을 골라 와도 읽는다
  useEffect(() => {
    const onHash = () => setSlot(slotFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (slot === null) return;
    fetch('/api/home')
      .then((r) => r.json() as Promise<{ slots?: Array<{ title: string }> }>)
      .then((h) => setSlotTitle(h.slots?.[slot]?.title ?? null))
      .catch(() => setSlotTitle(null));
  }, [slot]);
  /** 다 만든 세트를 홈의 그 칸에 잇는다. 실패해도 세트는 그대로 — 홈에서 다시 이을 수 있다고 알린다 */
  const linkToSlot = (setId: number) => {
    if (slot === null) return;
    const n = slot;
    fetch(`/api/home/slots/${n}/set`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ setId }) })
      .then(async (r) => {
        if (!r.ok) throw new Error(((await r.json()) as { error?: string }).error ?? '잇지 못했어요.');
        setSlotNotice(`홈의 ${n + 1}번 칸에 이었어요. 업로드 준비를 마치고 홈에서 「올렸어요」를 누르세요.`);
        setSlot(null);
        window.history.replaceState(null, '', '#/make');
      })
      .catch((e: unknown) => setSlotNotice(`${loadError(e, `세트는 만들었지만 ${n + 1}번 칸에 잇지`)} 홈에서 「이 칸에 잇기」로 이으세요.`));
  };

  const coverJob = useJob(coverJobId, (j) => {
    if (j.phase === 'done') setCovers(j.result as unknown as CoversResult);
    else setError(j.phase === 'cancelled' ? '취소했습니다.' : `${j.error?.message ?? '실패했습니다.'} ${j.error?.hint ?? ''}`);
    if (j.phase !== 'done') {
      save(KEY.cover, null);
      setCoverJobId(null);
    }
  }, () => {
    save(KEY.cover, null);
    setCoverJobId(null);
  });
  const bodyJob = useJob(bodyJobId, (j) => {
    if (j.phase === 'done') {
      const r = j.result as unknown as BodyResult;
      setBodyResult(r);
      if (r.status === 'saved') {
        setViewSet(r.setId);
        linkToSlot(r.setId);
        task.link(r.setId);
        void refresh();
      }
    } else {
      setError(j.phase === 'cancelled' ? '취소했습니다.' : `${j.error?.message ?? '실패했습니다.'} ${j.error?.hint ?? ''}`);
      save(KEY.body, null);
      setBodyJobId(null);
    }
  }, () => {
    save(KEY.body, null);
    setBodyJobId(null);
  });

  const startCovers = async () => {
    setError(null);
    setEditSrc(false);
    setChosen(null);
    save(KEY.chosen, null);
    setCovers(null);
    setBodyResult(null);
    setViewSet(null);
    const s = await api.api.cards.sources.$post({ json: { body, memo: memo || null } });
    const sb = await s.json();
    if ('error' in sb) return setError(sb.error);
    const r = await api.api.cards.covers.$post({ json: { sourceId: sb.sourceId, requested } });
    const b = await r.json();
    if ('error' in b) return setError(b.error);
    save(KEY.cover, b.jobId);
    save(KEY.body, null);
    setBodyJobId(null);
    setCoverJobId(b.jobId);
  };

  const choose = async (index: number) => {
    if (!coverJobId) return;
    setError(null);
    setChosen(index);
    save(KEY.chosen, String(index));
    setBodyResult(null);
    const r = await api.api.cards.body.$post({ json: { coverJobId, index } });
    const b = await r.json();
    if ('error' in b) return setError(b.error);
    save(KEY.body, b.jobId);
    setBodyJobId(b.jobId);
  };

  const finish = async () => {
    if (!bodyJobId || bodyResult?.status !== 'needs_edit') return;
    setBusy(true);
    setError(null);
    try {
      const list = Object.entries(edits).map(([key, value]) => {
        const [where, field] = key.split('|') as [string, string];
        return { where, [field]: value };
      });
      const r = await api.api.cards.finish.$post({ json: { bodyJobId, edits: list } });
      const b = (await r.json().catch(() => ({ error: `서버 오류(HTTP ${r.status})` }))) as { status?: string; setId?: number; overflows?: Overflow[]; problems?: string[]; error?: string };
      if (b.error) return setError(b.error);
      if (b.status === 'saved' && b.setId) {
        setViewSet(b.setId);
        linkToSlot(b.setId);
        setBodyResult(null);
        void refresh();
      } else setError(['아직 넘칩니다:', ...(b.overflows ?? []).map((o) => `${o.where} — ${o.message}`), ...(b.problems ?? [])].join(' '));
    } finally {
      setBusy(false);
    }
  };

  if (!state) return <section className="card">불러오는 중…</section>;
  const notReady = !state.ready.profile ? '「정체성」에서 프로필을 먼저 확정하세요.' : !state.ready.template ? '「템플릿」에서 틀을 먼저 고정하세요. 카드 글자 수는 고정한 틀에서 정해져요.' : null;
  const coverRunning = coverJobId !== null && !covers && (coverJob.job === null || coverJob.job.phase === 'running');
  const bodyRunning = bodyJobId !== null && !bodyResult && (bodyJob.job === null || bodyJob.job.phase === 'running');
  // 지금 어느 단계인가 — 실제 상태(작업 · 결과 · 연 세트)에서만 정한다(가짜 진행 표시 금지, 결정 2026-10-24)
  const step = bodyRunning || bodyResult?.status === 'needs_edit' ? 2 : coverRunning || (covers && !bodyResult) ? 1 : viewSet !== null ? 3 : 0;
  const srcCollapsed = step >= 1 && !editSrc && !notReady;

  return (
    <>
      <section className="card">
        <PageHead area="make" title="카드뉴스 만들기" sub="내 글 · 주제 검색 · RSS 글로 카드 세트를 만들어요" />
        <ol className="stepper" aria-label="만드는 단계">
          {['글 넣기', '표지 고르기', '본문 카드', '확인 · 캡션', '올릴 파일 받기'].map((label, i) => (
            <li key={label} className={i < step ? 'done' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}>
              <span className="stepper-n">{i < step ? <Icon name="check" size={12} /> : i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        {notReady && <p className="note">{notReady}</p>}
        {slotNotice && <p className="status ok small">{slotNotice}</p>}
        {task.notice && <p className="status ok small">{task.notice}</p>}
        {srcCollapsed ? (
          <div className="src-summary">
            <Icon name="file-text" size={18} />
            <span className="src-summary-text">{body.trim() ? <>「{[...body.trim().split('\n')[0]!].slice(0, 60).join('')}{[...body.trim()].length > 60 ? '…' : ''}」 <span className="muted">· {[...body.trim()].length.toLocaleString('ko-KR')}자</span></> : <span className="muted">다른 글로 새 카드뉴스를 만들 수 있어요</span>}</span>
            <button type="button" className="small ghost" disabled={coverRunning || bodyRunning} onClick={() => setEditSrc(true)}>
              {body.trim() ? '글 고치기' : '새로 만들기'}
            </button>
          </div>
        ) : (
        <>
        {/* 두 칸(화면 틀 v5): 왼쪽 입력, 오른쪽 「이렇게 나와요」 — 쓰는 동안 결과 모양을 계속 보게(Typefully 미리보기 기본 열기 참고) */}
        <div className="work-grid">
        <div className="work-main">
        {slot !== null && (
          <p className="note small">
            홈의 {slot + 1}번 칸{slotTitle ? ` 「${slotTitle}」` : ''}으로 만들어요. 이 칸에 맞는 소재를 붙여 넣으세요 — 표지 제목은 소재에서 다시 만들어요(칸 제목을 그대로 쓰지 않아요). 다 만들면 그 칸에 저절로 이어요.{' '}
            <button
              type="button"
              className="link"
              onClick={() => {
                setSlot(null);
                window.history.replaceState(null, '', '#/make');
              }}
            >
              칸에 잇지 않기
            </button>
          </p>
        )}
        {task.info && (
          <div className="note small">
            <p style={{ margin: 0 }}>
              대외활동 「{task.info.activity}」의 할 일 「{task.info.title}」로 만들어요{task.info.format ? ` — 형식: ${task.info.format}` : ''}. 공지 글은 무엇을 만들지 알려 주는 글이라 소재로 넣지 않았어요 — 카드에 담을 내용(안내문 · 내가 정리한 메모)을 아래에 붙여 넣으세요. 다 만들면 이 할 일에 이어요.{' '}
              <button type="button" className="link" onClick={task.forget}>
                할 일에 잇지 않기
              </button>
            </p>
            {!task.info.checked && <p style={{ margin: '4px 0 0' }}>이 할 일은 아직 「확인 전」이에요 — 대외활동 탭에서 원문과 대조해 확인해 주세요.</p>}
            {task.info.marks.length > 0 && <p style={{ margin: '4px 0 0' }}>필수 표기: {task.info.marks.join(' · ')} — 업로드 준비에서 캡션에 들어갔는지 확인해요.</p>}
            {task.info.notice && (
              <details style={{ marginTop: 4 }}>
                <summary>공지 글 보기</summary>
                <pre className="act-notice-ref">{task.info.notice}</pre>
              </details>
            )}
          </div>
        )}
        <h3 className="work-h">어디서 시작할까요?</h3>
        <div className="src-tiles" role="tablist" aria-label="글 가져오기">
          {(
            [
              ['paste', '내 글', '써 둔 메모 · 공지를 붙여 넣어요', '/emoji/memo_flat.svg', 't-gray'],
              ['topic', '주제로 찾기', '웹에서 사실과 출처를 모아요', '/emoji/magnifying_glass_tilted_left_flat.svg', 't-indigo'],
              ['rss', 'RSS 피드', '자주 보는 블로그의 새 글', '/emoji/newspaper_flat.svg', 't-amber'],
            ] as const
          ).map(([m, label, desc, img, tone]) => (
            <button key={m} type="button" role="tab" aria-selected={srcMode === m} className={`src-tile ${tone}${srcMode === m ? ' on' : ''}`} onClick={() => setSrcMode(m)}>
              <img src={img} alt="" />
              <b>{label}</b>
              <span>{desc}</span>
            </button>
          ))}
        </div>
        {srcMode !== 'paste' && (
          <SourceFinder
            mode={srcMode}
            disabled={!!notReady}
            onPick={(text, note) => {
              setBody(text);
              setSrcNote(note);
            }}
          />
        )}
        {srcNote && body.trim() && <p className="status ok small">{srcNote}</p>}
        <label className="field">
          <span className="field-label">
            카드로 만들 글 <Tag icon="info" tone="line" hint="숫자 · 이름은 여기 있는 것만 카드에 들어가요 — 없는 걸 AI 가 지어내면 코드가 되돌려요">지어내지 않아요</Tag>
          </span>
          <span className="field-hint">거창하지 않아도 돼요 — 써 본 것 메모 몇 줄 · 정리해 둔 글 · 공지를 그대로</span>
          <textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} disabled={!!notReady} placeholder="예) 직접 써 본 도구의 공식 발표문이나, 써 보며 적어 둔 메모" />
        </label>
        {!body.trim() && !notReady && (
          <p className="small">
            아직 쓸 글이 없나요?{' '}
            <button type="button" className="small ghost" onClick={() => setBody(SAMPLE_SOURCE)}>
              연습용 예시 글 넣기
            </button>{' '}
            <span className="muted">— 가상의 메모로 첫 카드뉴스가 어떻게 나오는지 먼저 봐요</span>
          </p>
        )}
        {body.trim() === SAMPLE_SOURCE.trim() && <p className="note small">연습용 가상 소재예요(실제 앱 · 내 경험이 아니에요). 흐름을 익힌 뒤, 실제로 올릴 카드는 내 메모로 만드세요.</p>}
        <label className="field">
          <span className="field-label">
            메모 <span className="muted">(선택)</span>
          </span>
          <span className="field-hint">내 경험 한 줄 — 카드에 써도 되는 사실이 돼요</span>
          <input value={memo} onChange={(e) => setMemo(e.target.value)} disabled={!!notReady} />
        </label>
        <div className="actions">
          <label className="small">
            본문 카드 수{' '}
            <select value={requested ?? ''} onChange={(e) => setRequested(e.target.value ? Number(e.target.value) : null)}>
              <option value="">자동 (글 양에 따라 {state.range[0]}~{state.range[1]}장)</option>
              {Array.from({ length: state.range[1] - state.range[0] + 1 }, (_, i) => state.range[0] + i).map((n) => (
                <option key={n} value={n}>
                  {n}장
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="primary big" disabled={!!notReady || body.trim().length < 20 || coverRunning} onClick={() => void startCovers()}>
            표지 제목 추천받기
          </button>
          <TimeTag time="1분" hint="AI 2번(규칙에 걸리면 더)" />
        </div>
        <p className="field-hint">이 글에서 표지 제목 여러 개를 추천해요 — 하나 고르면 그 제목으로 본문 카드를 만들어요. 글에 없는 사실은 넣지 않아요.</p>
        {error && <p className="status error">{error}</p>}
        </div>
        <aside className="work-side">
          <div className="work-preview">
            <div className="work-preview-head">
              <b>이렇게 나와요</b>
              {!notReady && (
                <Tag icon="layout-template" hint="「템플릿」에서 고른 디자인 — 표지 제목 후보도 이 디자인으로 그려 보여 드려요">
                  {state.ready.template!.draftId} 디자인
                </Tag>
              )}
            </div>
            <TemplateSample />
            <dl className="work-meta">
              <div>
                <dt>본문 카드</dt>
                <dd>{requested ? `${requested}장` : `자동 ${state.range[0]}~${state.range[1]}장`}</dd>
              </div>
              <div>
                <dt>지어내기 막기</dt>
                <dd>글에 있는 숫자 · 이름만</dd>
              </div>
            </dl>
          </div>
        </aside>
        </div>
        </>
        )}
      </section>

      {coverRunning && <JobProgress job={coverJob.job} onCancel={() => void coverJob.cancel()} title="표지 제목 후보 만드는 중" />}

      {covers && <CoverPicker covers={covers} bodyRunning={bodyRunning} chosen={chosen} onChoose={(i) => void choose(i)} />}

      {bodyRunning && <JobProgress job={bodyJob.job} onCancel={() => void bodyJob.cancel()} title="본문 카드 만드는 중" />}

      {bodyResult?.status === 'failed' && (
        <section className="card">
          <p className="status error">본문을 만들지 못했어요(재작성 {bodyResult.rewrites}번 뒤에도 규칙 위반). 다른 표지를 고르거나 다시 시도하세요.</p>
          <ul className="small">
            {bodyResult.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </section>
      )}

      {bodyResult?.status === 'needs_edit' && <OverflowEditor bodyResult={bodyResult} edits={edits} setEdits={setEdits} busy={busy} onFinish={() => void finish()} />}

      {viewSet !== null && (
        <section className="card" id="set-view">
          {/* 「#번호」 대신 표지 제목 — 번호는 만드는 사람 말(2026-12-10) */}
          <h2>{state.sets.find((x) => x.id === viewSet)?.cover.replace(/\*\*/g, '').replace(/\n/g, ' ') ?? '카드 세트'}</h2>
          <SetView setId={viewSet} />
        </section>
      )}

      {state.sets.length > 0 && <SetHistory sets={state.sets} onView={setViewSet} />}
    </>
  );
}
