// 템플릿 고정 (FR-TP-1·3). 시안들을 지금 브랜드로 그려 나란히 보여 주고, 하나를 고정한다.
// 그리기는 서버(Playwright)가 한다 — 화면은 PNG 를 받아 보여 줄 뿐이라 화면과 결과물이 어긋나지 않는다
import { PageHead, Tag } from '../ui/kit.tsx';
import { loadError } from '../loadError.ts';
import { useCallback, useEffect, useState } from 'react';
import { notifyChanged } from '../changed.ts';
import { NextStep } from '../NextStep.tsx';
import type { InferResponseType } from 'hono/client';
import { api } from '../api.ts';
import { localTime } from '../time.ts';

type State = InferResponseType<typeof api.api.templates.$get>;
interface Frame {
  kind: string;
  /** 본문 사진 칸에 예시 그림을 넣어 그린 것 */
  photo?: boolean;
  ok: boolean;
  png: string | null;
  problems: string[];
  shorten: string[];
  scale: number;
  browser: string;
  reference: boolean;
}
type DraftId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K';
const KIND_LABEL: Record<string, string> = { cover: '표지', body: '본문', closing: '마무리', reel_cover: '릴스 표지' };

async function fetchState(): Promise<State> {
  return (await api.api.templates.$get()).json();
}

function Frames({ frames }: { frames: Frame[] }) {
  return (
    <>
      <div className="frames">
        {frames.map((f) => (
          <figure key={`${f.kind}${f.photo ? '-photo' : ''}`} className={f.ok ? 'frame' : 'frame bad'}>
            {f.png ? <img src={f.png} alt={`${KIND_LABEL[f.kind]} 시안`} /> : <div className="noimg">그리지 못함</div>}
            <figcaption className="small">
              {KIND_LABEL[f.kind]}
              {f.photo && ' · 사진 넣은 모양'}
              {f.scale < 1 && <span className="muted"> · 글자 {Math.round(f.scale * 100)}%</span>}
            </figcaption>
            {[...f.problems, ...f.shorten].map((p, i) => (
              <p key={i} className="status error small">
                {p}
              </p>
            ))}
          </figure>
        ))}
      </div>
      {/* 어느 브라우저로 그렸는지는 기준과 다를 때만 알린다 — 늘 보이면 처음 쓰는 사람에게 뜻 없는 줄(2026-12-09 초보 페르소나 점검) */}
      {frames[0] && !frames[0].reference && (
        <p className="muted small" title={`그린 브라우저: ${frames[0].browser}`}>
          <strong>기준 브라우저가 아니에요 — 글이 넘치는지 판정이 실제와 다를 수 있어요</strong>
        </p>
      )}
    </>
  );
}

export function TemplatePage() {
  const [state, setState] = useState<State | null>(null);
  const [frames, setFrames] = useState<Record<string, Frame[] | 'loading' | { error: string }>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // 고른 시안 하나만 크게 — 11개가 4장씩 모두 펼쳐져 높이 5,700px 였다(2026-12-09 UI 고도화). 처음엔 고정한 시안
  const [pick, setPick] = useState<string | null>(null);

  const refresh = useCallback(() => fetchState().then(setState), []);

  const preview = useCallback(async (draftId: DraftId) => {
    setFrames((f) => ({ ...f, [draftId]: 'loading' }));
    try {
      const r = await api.api.templates.preview.$post({ json: { draftId } });
      const b = (await r.json().catch(() => ({ error: `서버 오류(HTTP ${r.status})로 그리지 못했습니다. 터미널의 서버 로그를 확인하세요.` }))) as { frames?: Frame[]; error?: string };
      setFrames((f) => ({ ...f, [draftId]: b.frames ?? { error: b.error ?? '그리지 못했습니다.' } }));
    } catch (e) {
      // 응답이 없거나 JSON 이 아니어도 「그리는 중」에 머물지 않게 (CLAUDE.md 겪은 오류: 화면은 실패를 반드시 보인다)
      setFrames((f) => ({ ...f, [draftId]: { error: loadError(e, '그리지') } }));
    }
  }, []);

  useEffect(() => {
    void fetchState().then(async (s) => {
      setState(s);
      // 시안을 차례로 그린다 (서버 브라우저 하나를 돌려 쓰므로 한꺼번에 보내지 않는다)
      if (s.missing.length === 0) for (const d of s.drafts) await preview(d.id as DraftId);
    });
  }, [preview]);

  const fix = async (draftId: DraftId) => {
    setBusy(true);
    setNotice(null);
    try {
      const r = await api.api.templates.fix.$post({ json: { draftId } });
      const b = (await r.json().catch(() => ({ error: `서버 오류(HTTP ${r.status})로 고정하지 못했습니다.` }))) as { version?: number; error?: string };
      setNotice(b.version ? `${draftId} 디자인으로 정했어요. 이제 모든 카드가 이 디자인으로 나와요.` : (b.error ?? '고정하지 못했습니다.'));
      await refresh();
      if (b.version) notifyChanged();
    } finally {
      setBusy(false);
    }
  };

  if (!state) return <section className="card">불러오는 중…</section>;
  const shown = pick ?? state.fixed?.draftId ?? state.drafts[0]?.id ?? null;
  const budget = state.fixed?.budget as Record<string, Record<string, { charsPerLine: number; maxLines: number | null; maxChars: number | null }>> | undefined;

  return (
    <>
      <section className="card">
        <PageHead area="template" title="템플릿" sub="고른 디자인으로 모든 카드가 나와요" />
        {state.missing.length > 0 && <p className="note">「브랜드」 탭에서 {state.missing.join('·')}을(를) 먼저 고르세요. 고른 색·폰트로 디자인을 그려 보여 드려요.</p>}
        {state.fixed && (
          <span className="tags">
            <Tag
              tone="ok"
              icon="circle-check"
              hint={[
                '이제 모든 카드가 이 디자인으로 나와요',
                budget?.cover?.headline ? `표지 제목은 한 줄 ${budget.cover.headline.charsPerLine}자 × ${budget.cover.headline.maxLines}줄까지` : '',
                budget?.body?.text?.maxChars ? `본문은 카드마다 약 ${budget.body.text.maxChars}자까지 — 넘치면 AI 가 줄여요` : '',
              ].filter(Boolean).join(' · ')}
            >
              {state.fixed.draftId} 디자인 쓰는 중
            </Tag>
          </span>
        )}
        {state.fixed && <NextStep after="template" />}
        {notice && <p className="status ok small">{notice}</p>}
        {/* 두 칸(화면 틀 v5, 카드뉴스와 같은 틀): 왼쪽에서 고르고, 오른쪽에 고른 디자인 네 장이 늘 크게 — 전에는 고른 시안이 고르기 목록 아래로 내려가 화면 높이가 2,200px 였다 */}
        {state.missing.length === 0 && (
          <div className="work-grid template-grid">
            <div className="work-main">
              {/* 한눈에 보기 — 시안이 11개라 섹션을 하나씩 내려 봐야 했다(사용자 시뮬레이션 2026-11-20). 표지만 나란히, 누르면 오른쪽에 그 시안 */}
              <h3 className="work-h">디자인 고르기</h3>
              <div className="draft-strip">
                {state.drafts.map((d) => {
                  const f = frames[d.id];
                  const cover = Array.isArray(f) ? f.find((x) => x.kind === 'cover')?.png : null;
                  return (
                    <a key={d.id} href={`#draft-${d.id}`} className={`draft-chip${shown === d.id ? ' on' : ''}${state.fixed?.draftId === d.id ? ' fixed' : ''}`} aria-pressed={shown === d.id} title={d.description} onClick={(e) => { e.preventDefault(); setPick(d.id); }}>
                      {cover ? (
                        <img src={cover} alt="" />
                      ) : f === 'loading' || !f ? (
                        // 그리는 동안은 글자 대신 자리만 — 같은 「그리는 중」 17개가 늘어서면 멈춘 것처럼 보였다(2026-12-10)
                        <span className="draft-chip-empty is-loading" role="img" aria-label="표지 그리는 중" />
                      ) : (
                        <span className="draft-chip-empty">못 그림</span>
                      )}
                      <span className="small">
                        {d.id} · {d.name}
                        {state.fixed?.draftId === d.id && ' · 쓰는 중'}
                        {'bodyPhoto' in d && d.bodyPhoto && ' · 사진 칸'}
                      </span>
                    </a>
                  );
                })}
              </div>
              {/* 수치 · 표지 색 규칙은 고르는 데 필요 없어 접어 둔다 — 처음 쓰는 사람에게 34px · 240px 가 먼저 보였다(AI 가상 사용자 테스트 2026-11-28 ⑤) */}
              <details className="small">
                <summary>표지 색 · 격자 설정</summary>
                <p className="muted">표지는 인스타 프로필 격자(3:4)에서 잘리는 자리를 피해 그려요 — 카드 좌우 34px · 릴스 표지 위아래 240px(실제 계정으로 확인한 값). 「사진 칸」 디자인은 본문 카드마다 사진을 넣을 수 있어요.</p>
                <CoverColorOptions />
              </details>
              {state.versions.length > 0 && (
                <details className="small history">
                  <summary>고른 기록 {state.versions.length}개</summary>
                  <ul>
                    {state.versions.map((v) => (
                      <li key={v.id}>
                        {v.draftId} 디자인 · {v.palette ?? ''} · {localTime(v.createdAt)}
                        {state.fixed?.id === v.id && <span className="badge ok">지금</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
            {state.drafts.filter((d) => d.id === shown).map((d) => {
              const f = frames[d.id];
              return (
                <aside key={d.id} id={`draft-${d.id}`} className="work-side">
                  <div className="work-preview">
                    <div className="work-preview-head">
                      <b>
                        {d.id} · {d.name}
                      </b>
                      {state.fixed?.draftId === d.id ? <Tag tone="ok">쓰는 중</Tag> : 'bodyPhoto' in d && d.bodyPhoto ? <Tag>사진 칸</Tag> : null}
                    </div>
                    <p className="muted small">{d.description}</p>
                    {f === 'loading' && <p className="job">그리는 중…</p>}
                    {f && typeof f === 'object' && 'error' in f && <p className="status error">{f.error}</p>}
                    {Array.isArray(f) && <Frames frames={f} />}
                    <button type="button" className="primary" disabled={busy} onClick={() => void fix(d.id as DraftId)}>
                      {state.fixed?.draftId === d.id ? '이 디자인 다시 쓰기' : '이 디자인 쓰기'}
                    </button>
                  </div>
                </aside>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

/** 표지 바탕색 규칙(2026-11-04) · 계획 칸 순서 맞추기 — 미리보기 계획 칸 · 실제 카드 표지 · 공유 이미지가 같은 규칙 */
type Options = { coverColorRule: 'checker' | 'single' | 'pillar'; arrangeByPillar: boolean; stale: number };
const RULES: Array<{ id: Options['coverColorRule']; label: string; note: string }> = [
  { id: 'checker', label: '바둑판', note: '게시 순서대로 바탕색 / 주색을 번갈아 — 격자가 바둑판이 돼요(게시물이 늘어 칸이 밀려도 그대로)' },
  { id: 'single', label: '한 톤', note: '모든 표지를 고정한 틀 그대로' },
  { id: 'pillar', label: '축마다 다른 색', note: '축마다 팔레트의 다른 색 — 축 순서에 따라 격자 색이 고르지 않을 수 있어요' },
];

function CoverColorOptions() {
  const [opt, setOpt] = useState<Options | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch('/api/templates/options')
      .then((r) => r.json() as Promise<Options>)
      .then(setOpt)
      .catch(() => setErr('설정을 불러오지 못했어요.'));
  }, []);
  if (opt === null) return err ? <p className="status error small">{err}</p> : null;
  const save = (patch: Partial<Options>) => {
    setErr(null);
    setInfo(null);
    return fetch('/api/templates/options', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(patch) })
      .then((r) => r.json() as Promise<Options>)
      .then(setOpt)
      .catch(() => setErr('바꾸지 못했어요. 다시 시도하세요.'));
  };
  // 만든 카드는 만들 때의 색으로 그려져 있다 — 규칙을 바꾼 뒤 표지만 다시 그린다(AI 없음)
  const recolor = () => {
    setBusy(true);
    setErr(null);
    setInfo(null);
    fetch('/api/preview/covers/recolor', { method: 'POST' })
      .then(async (r) => {
        const b = (await r.json()) as { redrawn?: number[]; failed?: Array<{ reason: string }>; unchanged?: number; error?: string };
        if (!r.ok) throw new Error(b.error ?? '다시 그리지 못했어요.');
        setInfo(`표지 ${b.redrawn!.length}개를 다시 그렸어요${b.unchanged ? ` · ${b.unchanged}개는 이미 맞아 그대로` : ''}.`);
        if (b.failed!.length) setErr(`표지 ${b.failed!.length}개는 그대로 뒀어요: ${b.failed![0]!.reason}`);
        return fetch('/api/templates/options').then((x) => x.json() as Promise<Options>).then(setOpt);
      })
      .catch((e: Error) => setErr(e.message))
      .finally(() => setBusy(false));
  };
  return (
    <div className="small">
      <p>
        표지 바탕색:{' '}
        {RULES.map((r) => (
          <label key={r.id} title={r.note} style={{ marginRight: '1em' }}>
            <input type="radio" name="coverColorRule" checked={opt.coverColorRule === r.id} onChange={() => void save({ coverColorRule: r.id })} /> {r.label}
          </label>
        ))}
        {/* 지금 규칙과 색이 다른 표지가 있을 때만 — 처음엔 다시 맞출 카드가 없다 */}
        {opt.stale > 0 && (
          <button type="button" disabled={busy} onClick={recolor} title="AI 없이 만든 카드의 표지만 지금 규칙의 색으로 다시 그려요 — 본문 · 마무리는 그대로">
            {busy ? '표지 다시 그리는 중…' : `표지 색 다시 맞추기(${opt.stale}개)`}
          </button>
        )}
      </p>
      <p className="muted">{RULES.find((r) => r.id === opt.coverColorRule)!.note}. 고정한 틀은 그대로, 표지 바탕만 브랜드 팔레트 안에서 바꿔요(글자색은 명암비 4.5:1 이상으로 자동). 축은 표지의 축 배지로 보여요.</p>
      <p>
        <label>
          <input type="checkbox" checked={opt.arrangeByPillar} onChange={(e) => void save({ arrangeByPillar: e.target.checked })} /> 계획 칸 순서 맞추기(같은 축이 같은 열에 이어지지 않게)
        </label>
        <span className="muted"> — 축마다 다른 색일 때 세로 줄무늬를 막으려던 것이라 기본은 꺼 둬요. 켜면 계획을 만들 때 자동으로, 미리보기에 버튼도 보여요.</span>
      </p>
      {err && <p className="status error">{err}</p>}
      {info && <p className="status ok">{info}</p>}
    </div>
  );
}
