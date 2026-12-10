// 30일 뒤 내 계정 미리보기 (FR-BR-6 · 결정 2026-10-21). 게시물을 올리기 전에 프로필 화면을 인스타처럼 먼저 보여 준다.
// 계획 칸도 고정 템플릿 표지로 그려 보자마자 완성된 계정처럼 보이게 하되(devlog 2026-10-22-02), 계획 칸에는 반드시 「계획」 배지를
// 붙이고 게시물 수도 나눠 보인다 — 계획을 실제로 만든 것처럼 보이게 하지 않는다. 표지가 틀에 안 들어가면 그 칸만 자리표시와 이유.
// 격자 칸은 인스타 프로필처럼 카드의 양옆을 가린다(서버가 넘긴 render.safeArea.feed 값 그대로).
// 처음 들어오거나 계획을 새로 만들면 바이오가 타이핑되고 9칸이 왼쪽 위부터 뒤집히며 채워진다(CSS 만 · 움직임 줄이기 설정이면 끔).
import { PageHead, Tag } from '../ui/kit.tsx';
import { Icon } from '../ui/Icon.tsx';
import { loadError } from '../loadError.ts';
import { useCallback, useEffect, useState } from 'react';
import type { InferResponseType } from 'hono/client';
import { api } from '../api.ts';
import { useJob } from '../useJob.ts';
import { loadBrandFonts } from '../brand/loadFonts.ts';
import { PremadeBadge } from '../premade.tsx';
import { badgeFor, cellBox, FLIP_DURATION_S, flipDelay } from './grid.ts';
import { JobProgress } from '../ui/JobProgress.tsx';

type View = Extract<InferResponseType<typeof api.api.preview.$get>, { cells: unknown }>;
type Cell = View['cells'][number];
type Cover = { ok: true; file: string } | { ok: false; reason: string };

export function PreviewPage() {
  const [view, setView] = useState<View | null>(null);
  const [covers, setCovers] = useState<Record<number, Cover> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  /** 바뀌면 모션을 처음부터 다시 — 「다시 보기」 · 새 계획 */
  const [play, setPlay] = useState(0);
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  /** 다시 그린 만든 표지를 브라우저가 새로 받게(주소가 같아서) */
  const [coverRev, setCoverRev] = useState(0);
  const [recoloring, setRecoloring] = useState(false);
  /** 만든 세트 표지를 지금 색 규칙으로 다시 그린다(AI 없음, 표지만 — 결정 2026-11-04) */
  const recolor = async () => {
    setError(null);
    setInfo(null);
    setRecoloring(true);
    const r = await fetch('/api/preview/covers/recolor', { method: 'POST' }).catch(() => null);
    setRecoloring(false);
    if (!r?.ok) return setError(((await r?.json().catch(() => null)) as { error?: string } | null)?.error ?? '표지 색을 다시 맞추지 못했어요. 서버가 켜져 있는지 확인하고 다시 시도하세요.');
    const b = (await r.json()) as { redrawn: number[]; failed: Array<{ setId: number; reason: string }>; unchanged: number };
    setCoverRev((n) => n + 1);
    if (b.failed.length) setError(`표지 ${b.failed.length}개는 그대로 뒀어요: ${b.failed[0]!.reason}`);
    setInfo(`표지 ${b.redrawn.length}개를 다시 그렸어요${b.unchanged ? ` · ${b.unchanged}개는 이미 맞아 그대로` : ''}.`);
    await load(false);
  };
  /** 같은 축이 같은 열에 이어지지 않게 칸 순서만 맞춘다(AI 없음, 결정 2026-10-25) — 설정 preview.arrangeByPillar 를 켰을 때만 보인다 */
  const arrange = async () => {
    setError(null);
    setInfo(null);
    const r = await fetch('/api/preview/plan/arrange', { method: 'POST' }).catch(() => null);
    if (!r?.ok) return setError('칸 순서를 맞추지 못했어요. 다시 시도하세요.');
    const b = (await r.json()) as { changed: boolean };
    setInfo(b.changed ? '같은 축이 같은 열에 이어지지 않게 칸 순서를 바꿨어요.' : '이미 같은 축이 같은 열에 이어지지 않아요.');
    await load(true);
  };
  /** 고친다고 고른 계획 칸 번호 — 고치기 · 고정은 폰 틀 밖에서 */
  const [selected, setSelected] = useState<number | null>(null);

  // 공유 이미지(FR-BR-7): 서버가 스토리 크기 PNG 로 그린다. 계획 칸 배지는 그대로 남는다(결정 2026-10-24)
  const saveImage = () => {
    setSaving(true);
    setError(null);
    fetch('/api/preview/share.png')
      .then(async (r) => {
        if (!r.ok) throw new Error(((await r.json()) as { error?: string }).error ?? '이미지를 만들지 못했어요.');
        const url = URL.createObjectURL(await r.blob());
        const a = document.createElement('a');
        a.href = url;
        a.download = '퍼스트피드-30일-미리보기.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setSaving(false));
  };

  // 계획 칸 표지를 차례로 물어 다 모이면 한꺼번에 보인다(그 뒤 모션). 이미 그린 칸은 서버가 바로 돌려준다
  const loadCovers = useCallback(async (v: View) => {
    const out: Record<number, Cover> = {};
    for (const c of v.cells) {
      if (c.kind !== 'plan') continue;
      const r = await api.api.preview.plan[':idx'].cover.$get({ param: { idx: String(c.slot) } });
      out[c.slot] = (await r.json()) as Cover;
    }
    return out;
  }, []);

  const load = useCallback(
    (replay: boolean) =>
      api.api.preview
        .$get()
        .then((r) => r.json())
        .then(async (b) => {
          if (!('cells' in b)) return setError('미리보기를 불러오지 못했어요.');
          setView(b);
          setCovers(await loadCovers(b));
          if (replay) setPlay((n) => n + 1);
        })
        .catch((e: unknown) => setError(loadError(e))),
    [loadCovers],
  );
  useEffect(() => {
    void load(false);
    void loadBrandFonts();
  }, [load]);

  const { job, cancel } = useJob(
    jobId,
    (j) => {
      setJobId(null);
      if (j.phase === 'failed') setError(`${j.error?.message ?? '실패했어요.'} ${j.error?.hint ?? ''}`);
      if (j.phase === 'cancelled') setError('멈췄어요. 다시 하려면 버튼을 누르세요.');
      void load(j.phase === 'done');
    },
    () => setJobId(null),
  );

  const plan = async () => {
    setError(null);
    const r = await api.api.preview.plan.$post();
    setJobId((await r.json()).jobId);
  };
  const edit = async (idx: number, patch: { title?: string; locked?: boolean }) => {
    const r = await api.api.preview.plan[':idx'].$put({ param: { idx: String(idx) }, json: patch });
    if (!r.ok) {
      const b = (await r.json()) as { error?: string };
      setError(b.error ?? '저장하지 못했어요.');
      return false;
    }
    setError(null);
    await load(false); // 고친 칸만 새로 그려진다(나머지는 서버가 그린 것을 다시 쓴다)
    return true;
  };
  /** 계획 칸에 그림 올리기 · 빼기(2026-11-04) — 시안 F 를 고정했으면 그 그림을 바탕으로 표지를 그린다 */
  const slotImage = async (idx: number, file: File | null) => {
    const r = await fetch(`/api/preview/plan/${idx}/image`, file ? { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file } : { method: 'DELETE' }).catch(() => null);
    if (!r?.ok) {
      const b = r ? ((await r.json().catch(() => ({}))) as { error?: string }) : {};
      setError(b.error ?? '그림을 바꾸지 못했어요. 다시 시도하세요.');
      return;
    }
    setError(null);
    await load(false);
  };

  if (!view) return <section className="card">{error ?? '불러오는 중…'}</section>;
  if (!view.ready.profile) return <section className="card">먼저 「정체성」에서 프로필을 만들고 확정하세요. 미리보기는 그 프로필로 그립니다.</section>;

  const p = view.profile;
  const bioLines = (p.bio ?? '').split('\n');
  const picked = selected !== null ? view.cells.find((c) => c.kind === 'plan' && c.slot === selected) : undefined;
  const pickedPlan = picked && picked.kind === 'plan' ? picked : null;
  return (
    <section className="card preview">
      <PageHead
        area="preview"
        title="30일 뒤 내 계정"
        sub={`프로필과 첫 ${view.cells.length}개 게시물 미리보기`}
        actions={
          <Tag icon="circle-dashed" tone="line" hint="점선 칸은 아직 만들지 않은, 앞으로 올릴 게시물이에요">
            점선 칸 = 앞으로 올릴 것
          </Tag>
        }
      />

      <div className="preview-layout">
        {/* 아이폰 틀(테 · 옆 단추 · 다이내믹 아일랜드 · 상태 줄 · 아래 탭) 안에 프로필 — 「30일 뒤 내 폰에서 이렇게 보인다」가 한눈에 읽히게.
            안쪽은 소개 페이지(site/)의 폰 프로필 모양 그대로: 인스타 로고 · 인증 배지 · 무지개 테두리 · 고유 아이콘 없음, 팔로워 · 팔로잉은 「–」 */}
        <div className="iphone" key={`p${play}`}>
          <i className="iphone-btn act" aria-hidden="true" />
          <i className="iphone-btn vu" aria-hidden="true" />
          <i className="iphone-btn vd" aria-hidden="true" />
          <i className="iphone-btn pw" aria-hidden="true" />
          <div className="iphone-frame">
            <div className="iphone-scr">
              <div className="iphone-island" aria-hidden="true" />
              <StatusBar />
              <div className="phone">
                {/* 실제 계정 화면으로 읽히지 않게(외부 평가 2026-12-09: 「실제 성장 결과와 계획상 시뮬레이션의 경계가 불명확」) — 공유 이미지는 서버가 따로 그려 이 띠가 없다 */}
                <div className="phone-ribbon">미리보기 · 실제 계정이 아니에요{view.counts.plan ? ` · 계획 ${view.counts.plan}칸은 아직 만들지 않은 것` : ''}</div>
                <div className="phone-top" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                  <span className="phone-handle">
                    {p.handle ?? '(아이디 미정)'}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
                  </span>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
                </div>
                {!p.handle && <div className="phone-missing">(아이디 미정 — 「브랜드」에서 고르세요)</div>}
                <div className="ig-head">
                  <span className="phone-ring">
                    <Avatar image={p.profileImage} swatch={view.swatches?.avatar ?? null} />
                  </span>
                  <div className="phone-who">
                    <div className="ig-name">{p.displayName ?? <span className="phone-muted">(이름 — 「브랜드」에서 골라요)</span>}</div>
                    <div className="phone-stats">
                      <div>
                        <b>{view.counts.madeShown + view.counts.plan}</b>
                        <span>게시물</span>
                      </div>
                      <div>
                        <b>–</b>
                        <span>팔로워</span>
                      </div>
                      <div>
                        <b>–</b>
                        <span>팔로잉</span>
                      </div>
                    </div>
                    <div className="ig-counts phone-muted small">
                      (만든 카드 {view.counts.madeShown} · 계획 {view.counts.plan}
                      {view.counts.posted ? ` · 올림 ${view.counts.posted}` : ''})
                    </div>
                  </div>
                </div>
                <div className="ig-bio">
                  {p.bio
                    ? bioLines.map((line, i) => (
                        <span
                          key={i}
                          className="ig-type"
                          style={{ ['--n' as string]: Math.max(1, [...line].length), ['--d' as string]: `${bioLines.slice(0, i).reduce((s, l) => s + [...l].length, 0) * 0.02}s` }}
                        >
                          {line || ' '}
                        </span>
                      ))
                    : <span className="phone-muted">(계정 소개 — 「브랜드」에서 골라요)</span>}
                </div>
                <div className="phone-btns" aria-hidden="true">
                  <span>프로필 편집</span>
                  <span>프로필 공유</span>
                </div>
                {view.highlights.length > 0 && (
                  <div className="ig-highlights">
                    {view.highlights.map((h, i) => {
                      // 축 색 원 + 축 이름 첫 글자(소개 페이지와 같은 방식) — 하이라이트 커버 그림을 올리기 전 자리
                      const sw = view.swatches?.highlights[i];
                      // 올린 커버 그림이 있으면 그 그림(브랜드 화면에서 올림), 없으면 축 색 원
                      const img = view.profile.highlightImages?.[h];
                      return (
                        <div key={h} className="ig-hl">
                          {img ? (
                            <img className="ig-hl-circle" src={`/api/brand/assets/${img}`} alt="" />
                          ) : (
                            <span className={sw ? 'ig-hl-circle ig-hl-mark' : 'ig-hl-circle'} style={sw ? { background: sw.bg, color: sw.fg } : undefined} title="하이라이트 커버 그림은 브랜드 화면에서 올릴 수 있어요">
                              {sw?.mark}
                            </span>
                          )}
                          <span className="small">{h}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="phone-tabs" aria-hidden="true">
                  <span className="on">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="5" height="5" rx="1" /><rect x="9.5" y="3" width="5" height="5" rx="1" /><rect x="16" y="3" width="5" height="5" rx="1" /><rect x="3" y="9.5" width="5" height="5" rx="1" /><rect x="9.5" y="9.5" width="5" height="5" rx="1" /><rect x="16" y="9.5" width="5" height="5" rx="1" /><rect x="3" y="16" width="5" height="5" rx="1" /><rect x="9.5" y="16" width="5" height="5" rx="1" /><rect x="16" y="16" width="5" height="5" rx="1" /></svg>
                  </span>
                  <span>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M10 8.5l5 3.5-5 3.5z" /></svg>
                  </span>
                  <span>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="4" width="18" height="16" rx="4" /><circle cx="12" cy="10.5" r="3" /><path d="M7 18c1.2-2.2 3-3 5-3s3.8.8 5 3" /></svg>
                  </span>
                </div>
                {covers === null ? (
                  <p className="phone-muted small phone-wait">계획 칸 표지를 그리는 중… (처음엔 칸마다 1초 안팎)</p>
                ) : (
                  // 계획을 만드는 동안 채워질 빈칸만 천천히 밝기가 오르내린다 — 무엇이 채워질지 보이게(진행 정도는 짐작하지 않음)
                  <div className={`ig-grid ig-anim${jobId ? ' is-planning' : ''}`} key={`g${play}`}>
                    {view.cells.map((c, i) => (
                      <GridCell key={i} i={i} c={c} cover={c.kind === 'plan' ? (covers[c.slot] ?? null) : null} view={view} showHidden={showHidden} selected={c.kind === 'plan' && c.slot === selected} onSelect={setSelected} coverRev={coverRev} />
                    ))}
                  </div>
                )}
              </div>
              <PhoneNav profileImage={p.profileImage} swatch={view.swatches?.avatar ?? null} />
              <div className="iphone-glare" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* 조작은 폰 틀 밖에 — 폰 안은 인스타 화면처럼 보이게 */}
        <div className="preview-controls">
          <StatusSummary view={view} />
          <div className="actions">
            {!jobId && (
              <button type="button" className="primary" disabled={!view.ready.template} onClick={() => void plan()} title="AI 1번(규칙에 걸리면 다시 써요) · 숫자 · 영문 이름은 프로필 · 답에 있는 것만">
                {view.plan ? '계획 다시 만들기(고정한 칸은 그대로)' : '첫 9개 게시물 계획 만들기'}
              </button>
            )}
            <button type="button" onClick={() => setPlay((n) => n + 1)}>
              다시 보기
            </button>
            {view.arrangeByPillar && (
              <button type="button" disabled={!view.plan || !!jobId} onClick={() => void arrange()} title="AI 없이 칸 순서만 — 고정 · 이은 · 올린 칸은 그대로">
                칸 순서 맞추기
              </button>
            )}
            {view.coverColor.stale > 0 && (
              <button type="button" disabled={recoloring} onClick={() => void recolor()} title="AI 없이 만든 카드의 표지만 지금 색 규칙으로 다시 그려요 — 본문 · 마무리는 그대로">
                {recoloring ? '표지 다시 그리는 중…' : `옛 표지 ${view.coverColor.stale}개 새 색으로`}
              </button>
            )}
            <button type="button" disabled={saving || covers === null} onClick={saveImage} title="스토리 크기(1080×1920) PNG — 계획 칸의 「계획」 배지는 그대로 남아요">
              {saving ? '이미지 만드는 중…' : '이미지로 저장'}
            </button>
            <label className="small">
              <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} /> 격자에서 가려지는 곳 보기
            </label>
          </div>
          {jobId && <JobProgress job={job} title="첫 9개 게시물 계획 만드는 중" onCancel={() => void cancel()} />}
          {view.counts.plan === 0 && view.cells.some((c) => c.kind === 'empty') && (
            <p className="muted small">
              <Icon name="plus" size={14} /> 빈칸 {view.cells.filter((c) => c.kind === 'empty').length}개는 「첫 9개 게시물 계획 만들기」로 채워요
            </p>
          )}
          {!view.ready.template && <p className="note small">「템플릿」에서 시안을 고정해야 계획 칸을 그 틀의 표지로 그릴 수 있어요.</p>}
          {view.plan?.stale && <p className="note small">계획을 만든 뒤 프로필이 바뀌었어요. 다시 만들면 바뀐 축으로 계획합니다.</p>}
          {error && <p className="status error">{error}</p>}
          {info && <p className="status ok small">{info}</p>}
          {view.counts.plan > 0 && <SlotEditor key={pickedPlan ? `${pickedPlan.slot}:${pickedPlan.title}` : 'none'} cell={pickedPlan} edit={edit} slotImage={slotImage} photoDraft={view.photoCover} onClose={() => setSelected(null)} />}
          <StatusLists view={view} covers={covers} coverRev={coverRev} selected={selected} onSelect={setSelected} />
        </div>
      </div>
    </section>
  );
}

// 상태별로 나눠 보기(화면 틀 v5, Planoly 격자 참고) — 폰 안 격자는 인스타 순서 그대로 두고, 같은 칸을 왼쪽에서 「올린 것 · 만든 것 · 앞으로 올릴 것 · 빈칸」으로 묶는다
type Group = 'posted' | 'made' | 'plan' | 'empty';
const GROUPS: Array<{ key: Group; label: string; hint: string }> = [
  { key: 'plan', label: '앞으로 올릴 것', hint: '아직 만들지 않은 계획 칸 — 눌러서 제목을 고치거나 고정해요' },
  { key: 'made', label: '만든 것', hint: '카드뉴스로 만든 세트' },
  { key: 'posted', label: '올린 것', hint: '내가 「올렸어요」로 표시한 칸' },
  { key: 'empty', label: '빈칸', hint: '계획을 만들면 채워져요' },
];
const groupOf = (c: Cell): Group => (c.kind === 'empty' ? 'empty' : c.state === 'posted' ? 'posted' : c.kind === 'made' ? 'made' : 'plan');

function StatusSummary({ view }: { view: View }) {
  const n = (g: Group) => view.cells.filter((c) => groupOf(c) === g).length;
  return (
    <div className="pv-summary">
      {GROUPS.map((g) => (
        <div key={g.key} className={`pv-sum pv-${g.key}`} title={g.hint}>
          <b>{n(g.key)}</b>
          <span>{g.label}</span>
        </div>
      ))}
    </div>
  );
}

function StatusLists({ view, covers, coverRev, selected, onSelect }: { view: View; covers: Record<number, Cover> | null; coverRev: number; selected: number | null; onSelect: (slot: number) => void }) {
  const cells = view.cells.map((c, i) => ({ c, i })).filter(({ c }) => c.kind !== 'empty');
  if (cells.length === 0) return null;
  return (
    <div className="pv-lists">
      {GROUPS.filter((g) => g.key !== 'empty').map((g) => {
        const rows = cells.filter(({ c }) => groupOf(c) === g.key);
        if (rows.length === 0) return null;
        return (
          <section key={g.key} className="pv-group">
            <h3 className={`pv-group-h pv-${g.key}`}>
              {g.label} <span>{rows.length}</span>
            </h3>
            <ol>
              {rows.map(({ c, i }) => {
                if (c.kind === 'empty') return null;
                const src = c.kind === 'made' ? `/api/cards/sets/${c.setId}/png/01-cover.png?r=${coverRev}` : covers?.[c.slot]?.ok ? `/api/preview/png/${(covers[c.slot] as { file: string }).file}` : null;
                const title = c.kind === 'made' ? c.headline.replace(/\*\*/g, '').replace(/\s*\n\s*/g, ' ') : c.title;
                const meta = c.kind === 'plan' ? [c.pillarName, c.locked ? '고정' : null].filter(Boolean).join(' · ') : c.slot !== null ? `계획 ${c.slot + 1}번 칸에 이음` : '계획 칸에 안 이음';
                const body = (
                  <>
                    <span className="pv-pos">{i + 1}</span>
                    <span className="pv-thumb">{src && <img src={src} alt="" loading="lazy" />}</span>
                    <span className="pv-title">
                      {title}
                      {meta && <small>{meta}</small>}
                    </span>
                  </>
                );
                return (
                  <li key={i} className={c.kind === 'plan' && selected === c.slot ? 'on' : ''}>
                    {c.kind === 'plan' ? (
                      <button type="button" onClick={() => onSelect(c.slot)} aria-pressed={selected === c.slot}>
                        {body}
                      </button>
                    ) : (
                      <div>{body}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** 고른 계획 칸 고치기 · 고정 — 폰 틀 밖(결정 2026-10-25 · 화면 다듬기 A). 칸을 누르면 여기에 열린다 */
function SlotEditor({
  cell,
  edit,
  slotImage,
  photoDraft,
  onClose,
}: {
  cell: Extract<Cell, { kind: 'plan' }> | null;
  edit: (i: number, p: { title?: string; locked?: boolean }) => Promise<boolean>;
  slotImage: (i: number, file: File | null) => Promise<void>;
  /** 고정한 시안이 F(그림 바탕 표지)인가 — 아니면 그림을 올려도 표지에 안 깔린다고 알린다 */
  photoDraft: boolean;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  if (!cell) return <p className="muted small">계획 칸을 누르면 여기서 제목을 고치거나 고정할 수 있어요.</p>;
  return (
    <div className="slot-editor">
      <p className="small">
        <b>{cell.slot + 1}번 칸</b> · {cell.pillarName ?? '(없는 축)'}
        {cell.locked ? ' · 고정' : ''}
        {cell.origin === 'edit' ? ' · 직접 고침' : ''}
        {cell.state === 'posted' ? ' · 올림(내가 표시)' : ''}
      </p>
      {draft === null ? (
        <>
          <p className="slot-editor-title">{cell.title}</p>
          <div className="actions">
            <button type="button" className="small" onClick={() => setDraft(cell.title)}>
              고치기
            </button>
            <button type="button" className="small" onClick={() => void edit(cell.slot, { locked: !cell.locked })}>
              {cell.locked ? '고정 풀기' : '고정'}
            </button>
            <button type="button" className="small" onClick={onClose}>
              닫기
            </button>
          </div>
          <div className="actions">
            <label className="small">
              {cell.image ? '그림 바꾸기' : '그림 올리기'}{' '}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && void slotImage(cell.slot, e.target.files[0])} />
            </label>
            {cell.image && (
              <button type="button" className="small" onClick={() => void slotImage(cell.slot, null)}>
                그림 빼기
              </button>
            )}
          </div>
          <p className="muted small">
            {photoDraft
              ? '올린 그림을 표지 바탕으로 깔아요(글자가 잘 보이게 아래쪽을 어둡게). 그림을 올린 칸은 고정돼 계획을 다시 만들어도 남아요.'
              : '그림 바탕 표지는 「템플릿」에서 시안 F 를 고정했을 때만 깔려요. 지금 시안에서는 글자 표지 그대로예요.'}
          </p>
        </>
      ) : (
        <div className="actions">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={`${cell.slot + 1}번 칸 제목`} />
          <button type="button" className="small primary" onClick={() => void edit(cell.slot, { title: draft }).then((ok) => ok && setDraft(null))}>
            저장
          </button>
          <button type="button" className="small" onClick={() => setDraft(null)}>
            그만두기
          </button>
        </div>
      )}
    </div>
  );
}

/** 프로필 사진: 올린 파일이 있으면 그것, 없으면 주색 원 + 이름 첫 글자(소개 페이지와 같은 방식, 2026-10-25), 이름도 없으면 빈 원 */
function Avatar({ image, swatch }: { image: string | null; swatch: { bg: string; fg: string; mark: string } | null }) {
  if (image) return <img className="ig-avatar" src={`/api/brand/assets/${image}`} alt="프로필 사진" />;
  if (swatch)
    return (
      <span className="ig-avatar ig-mark" style={{ background: swatch.bg, color: swatch.fg }} title="프로필 사진을 아직 고르지 않았어요 — 이름 첫 글자로 보여요">
        {swatch.mark}
      </span>
    );
  return <span className="ig-avatar ig-empty" title="프로필 사진을 아직 고르지 않았어요" />;
}

function GridCell({
  i,
  c,
  cover,
  view,
  showHidden,
  selected,
  onSelect,
  coverRev,
}: {
  coverRev: number;
  i: number;
  c: Cell;
  cover: Cover | null;
  view: View;
  showHidden: boolean;
  selected: boolean;
  onSelect: (slot: number) => void;
}) {
  const box = cellBox(view.grid, showHidden);
  const anim = { animationDelay: `${flipDelay(i)}s`, animationDuration: `${FLIP_DURATION_S}s` };
  const badge = badgeFor(c);
  if (c.kind === 'empty') return <div className="ig-cell ig-empty-cell" style={{ aspectRatio: box.aspect, ...anim }}><span aria-hidden="true">+</span></div>;
  const img = (src: string, alt: string) => (
    <img src={src} alt={alt} style={{ width: `${box.imgWidthPct}%`, left: `${box.imgLeftPct}%` }} />
  );
  if (c.kind === 'made')
    return (
      <div className="ig-cell ig-made" style={{ aspectRatio: box.aspect, ...anim }}>
        {img(`/api/cards/sets/${c.setId}/png/01-cover.png?r=${coverRev}`, c.headline.replace(/\*\*/g, ''))}
        {showHidden && <Hidden box={box} />}
        <PremadeBadge createdAt={c.createdAt} />
        {badge && (
          <span className="ig-badge" title="내가 「올렸어요」로 표시한 칸">
            {badge}
          </span>
        )}
      </div>
    );
  const look = view.look;
  const drawn = cover?.ok ? cover.file : null;
  return (
    <button
      type="button"
      className={`${drawn ? 'ig-cell ig-made ig-planned' : 'ig-cell ig-plan'}${selected ? ' ig-selected' : ''}`}
      aria-pressed={selected}
      aria-label={`${c.slot + 1}번 계획 칸 「${c.title}」 — 고치기 · 고정`}
      onClick={() => onSelect(c.slot)}
      style={{ aspectRatio: box.aspect, ...anim, ...(drawn ? {} : { background: look?.background ?? '#eee', color: look?.text ?? '#222', borderColor: look?.accent ?? '#999' }) }}
    >
      {drawn ? (
        img(`/api/preview/png/${drawn}`, c.title)
      ) : (
        <>
          <span className="ig-plan-title" style={{ fontFamily: view.titleFont?.family, fontWeight: view.titleFont?.weight }}>
            {c.title}
          </span>
          <span className="ig-plan-pillar small" style={{ color: look?.primary }}>
            {c.pillarName ?? '(없는 축)'}
          </span>
          {cover && !cover.ok && <span className="ig-plan-reason">표지로 못 그림: {cover.reason}</span>}
        </>
      )}
      {showHidden && <Hidden box={box} />}
      {badge && (
        <span className="ig-badge" title={`${c.state === 'posted' ? '내가 「올렸어요」로 표시한 칸' : '아직 만들지 않은 계획 칸'}${c.locked ? ' · 고정' : ''}${c.origin === 'edit' ? ' · 직접 고침' : ''}`}>
          {badge}
          {c.locked ? ' · 고정' : ''}
        </span>
      )}
    </button>
  );
}

/** 격자에서 가려지는 양옆 띠 */
function Hidden({ box }: { box: ReturnType<typeof cellBox> }) {
  return (
    <>
      <span className="ig-hidden" style={{ left: 0, width: `${box.hiddenPct}%` }} />
      <span className="ig-hidden" style={{ right: 0, width: `${box.hiddenPct}%` }} />
    </>
  );
}

/** 아이폰 상태 줄 — 시각은 Apple 제품 사진의 관례(9:41)로 고정. 실제 시각 · 배터리처럼 보이지 않게 */
function StatusBar() {
  return (
    <div className="iphone-sb" aria-hidden="true">
      <b>9:41</b>
      <span>
        <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg viewBox="0 0 16 12"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.6 6.6 0 0 1 9.2 0l-1.4 1.4a4.6 4.6 0 0 0-6.4 0zM1 4.4a10 10 0 0 1 14 0l-1.4 1.4a8 8 0 0 0-11.2 0z" /></svg>
        <svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="19" height="8" rx="1.8" /><rect x="24" y="4" width="2" height="4" rx="1" opacity=".5" /></svg>
      </span>
    </div>
  );
}

/** 아래 탭 줄(홈 · 검색 · 만들기 · 릴스 · 내 프로필) — 선 아이콘만, 인스타 고유 아이콘 · 로고는 쓰지 않는다 */
function PhoneNav({ profileImage, swatch }: { profileImage: string | null; swatch: { bg: string; fg: string; mark: string } | null }) {
  return (
    <div className="iphone-nav" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
      <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" /></svg>
      <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M10 8.5l5 3.5-5 3.5z" /></svg>
      <span className="iphone-nav-me">
        <Avatar image={profileImage} swatch={swatch} />
      </span>
      <i className="iphone-home" />
    </div>
  );
}
