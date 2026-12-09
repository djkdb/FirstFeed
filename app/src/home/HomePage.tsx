// 「오늘 올릴 것」 홈 (FR-HM-1~3 · 결정 2026-10-24): 30일 계획에서 오늘 할 칸 → 만들기 · 업로드 준비 → 「올렸어요」.
// 「올렸어요」는 사용자 표시일 뿐이라 화면에도 「내가 표시」로 적는다(인스타에 실제로 올라갔는지 확인하지 않음)
import { PageHead, SecHead, Tag } from '../ui/kit.tsx';
import { loadError } from '../loadError.ts';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.ts';
import { NextAction, StepLine } from '../NextStep.tsx';

type SlotState = 'plan' | 'made' | 'posted';
interface Slot {
  idx: number;
  title: string;
  pillarName: string | null;
  due: string;
  state: SlotState;
  setId: number | null;
  setCover: string | null;
  postedAt: string | null;
  delayDays: number;
}
interface Home {
  ready: boolean;
  today: string;
  start: string | null;
  cadence: 'every3' | 'twice' | 'thrice';
  slots: Slot[];
  todayIdx: number | null;
  nextIdx: number | null;
  counts: { posted: number; made: number; plan: number };
  freeSets: Array<{ id: number; cover: string; createdAt: string }>;
}

const CADENCE_LABEL: Record<Home['cadence'], string> = { every3: '3일마다 1개', twice: '주 2회', thrice: '주 3회' };
const STATE_LABEL: Record<SlotState, string> = { plan: '계획', made: '만듦', posted: '올림(내가 표시)' };
const plain = (t: string) => t.replace(/\*\*/g, '').replace(/\s*\n\s*/g, ' ');
/** 세트를 이은 칸은 그 세트의 표지 제목으로 — 계획 제목과 달라도 실제로 올린 것이 보이게(시뮬레이션 2026-11-30) */
const slotTitle = (s: Slot) => (s.setCover ? plain(s.setCover) : s.title);
/** 'YYYY-MM-DD' → 「10월 28일 (수)」 — 요일까지 보여야 주 2 · 3회 간격이 읽힌다 */
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });

async function call(method: string, url: string, body?: unknown): Promise<Home> {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const b = (await r.json()) as Home & { error?: string };
  if (!r.ok || b.error) throw new Error(b.error ?? '요청이 실패했습니다.');
  return b;
}

export function HomePage() {
  const [home, setHome] = useState<Home | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<string>('');
  // 처음 쓰는 사람의 단계 목록 — 작업 콘솔과 같은 판정(progressOf)
  const [progress, setProgress] = useState<Record<string, boolean> | null>(null);
  useEffect(() => {
    api.api.console
      .$get()
      .then((r) => r.json())
      .then((f) => setProgress({ ...f.progress, preview: false }))
      .catch(() => setProgress(null));
  }, []);
  /** 칸마다 작은 표지 — 만든 칸은 세트 표지, 계획 칸은 미리보기와 같은 계획 칸 표지(AI 없음, 서버가 그린 것을 다시 씀) */
  const [thumbs, setThumbs] = useState<Record<number, string | null>>({});

  useEffect(() => {
    call('GET', '/api/home')
      .then(setHome)
      .catch((e: unknown) => setError(loadError(e)));
  }, []);

  // 표지는 차례로 묻는다 — 서버가 한 번에 하나씩 그리므로(계획 칸 표지 캐시가 있으면 바로 온다)
  const slotKey = home?.slots.map((x) => `${x.idx}:${x.title}:${x.setId ?? ''}`).join('|') ?? '';
  useEffect(() => {
    if (!home?.ready) return;
    let stop = false;
    void (async () => {
      const out: Record<number, string | null> = {};
      for (const sl of home.slots) {
        if (sl.setId !== null) out[sl.idx] = `/api/cards/sets/${sl.setId}/png/01-cover.png`;
        else {
          const r = (await fetch(`/api/preview/plan/${sl.idx}/cover`).then((x) => x.json()).catch(() => null)) as { ok?: boolean; file?: string } | null;
          out[sl.idx] = r?.ok && r.file ? `/api/preview/png/${r.file}` : null;
        }
        if (stop) return;
        setThumbs({ ...out });
      }
    })();
    return () => {
      stop = true;
    };
    // 칸 제목 · 이은 세트가 바뀔 때만 다시 — 상태(올림)만 바뀌면 그림은 같다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotKey]);

  const run = useCallback((method: string, url: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    call(method, url, body)
      .then(setHome)
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  }, []);

  if (!home) return <section className="card">{error ? <p className="status error">{error}</p> : <p className="muted">불러오는 중…</p>}</section>;
  // 계획이 없을 때(처음 쓰는 사람) — 진행 대시보드가 아니라 「지금 올릴 수 있는 것」과 「지금 할 한 가지」가 먼저(외부 평가 2026-12-09).
  // 화면 틀 v5: 「지금 할 한 가지」를 큰 색 칸으로(보카플 · Buffer Home 2026 참고), 단계 줄은 그 아래
  if (!home.ready)
    return (
      <section className="card home">
        <PageHead area="home" title={progress?.identity ? '다음 할 일 하나만 하면 돼요' : '네 단계면 첫 게시물이 나와요'} sub={`${day(home.today)} · 오늘 올릴 것`} />
        <NextAction progress={progress} />
        <StepLine progress={progress} />
        {home.freeSets.length > 0 && (
          <div className="home-ready">
            <SecHead title="올릴 수 있는 게시물">
              <Tag tone="accent">{home.freeSets.length}세트</Tag>
            </SecHead>
            <ul className="home-ready-list">
              {home.freeSets.slice(0, 6).map((st) => (
                <li key={st.id}>
                  <a href={`#/make?set=${st.id}`}>
                    <img src={`/api/cards/sets/${st.id}/png/01-cover.png`} alt="" loading="lazy" />
                    <span>{plain(st.cover)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );

  const today = home.todayIdx !== null ? home.slots[home.todayIdx]! : null;
  const next = home.nextIdx !== null ? home.slots[home.nextIdx]! : null;
  const all = home.counts.posted === home.slots.length;

  return (
    <section className="card home">
      <PageHead
        area="home"
        title="오늘 올릴 것"
        sub={`${day(home.today)} · ${home.slots.length}칸 중 ${home.counts.posted}칸 올렸어요`}
        actions={
          <label className="small">
            올리는 간격{' '}
            <select value={home.cadence} disabled={busy} onChange={(e) => run('PUT', '/api/home/settings', { cadence: e.target.value })}>
              {(Object.keys(CADENCE_LABEL) as Home['cadence'][]).map((k) => (
                <option key={k} value={k}>
                  {CADENCE_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
        }
      />
      {/* 만든 세트가 칸에 안 이어져 있으면 미리보기(「만든 카드 1」)와 여기(「만듦 0」)가 달라 보인다 — 왜 다른지와 할 일을 적는다 */}
      {home.freeSets.length > 0 && (
        <p className="note small">
          만든 세트 {home.freeSets.length}개가 아직 계획 칸에 이어지지 않았어요 — 그래서 「만듦」에 세지 않아요. {today?.state === 'plan' ? '아래 오늘 칸의 「이미 만든 세트 고르기」로 이어 주세요.' : '그 세트를 올릴 칸이 오면 「이미 만든 세트 고르기」로 이어 주세요.'}
        </p>
      )}
      {/* 지금 할 일 큰 칸 — 왼쪽 글 · 단추, 오른쪽 표지(보카플 「DAY 01 · 학습 시작하기」처럼 한 가지만 크게) */}
      {today ? (
        <div className={`home-now ${today.state}`}>
          <div className="home-now-text">
            <p className="home-now-eyebrow">
              오늘 할 칸 · {today.idx + 1}번 · {day(today.due)}
              {today.due < home.today ? ' (지난 날짜)' : ''}
            </p>
            <p className="home-now-title">{slotTitle(today)}</p>
            <span className="tags">
              {today.pillarName && <Tag tone="line">{today.pillarName}</Tag>}
              <Tag tone={today.state === 'plan' ? 'line' : 'ok'}>{STATE_LABEL[today.state]}</Tag>
            </span>
            {today.setCover && plain(today.setCover) !== today.title && <p className="muted small">계획 제목: {today.title}</p>}
            <div className="actions">
              {today.state === 'plan' && (
                <a className="button primary big" href={`#/make?slot=${today.idx}`}>
                  이 칸으로 만들기
                </a>
              )}
              {today.state === 'made' && (
                <a className="button big" href="#/make">
                  업로드 준비하러
                </a>
              )}
              <button type="button" className={today.state === 'made' ? 'primary big' : ''} disabled={busy} onClick={() => run('POST', `/api/home/slots/${today.idx}/posted`, {})} title="내가 표시하는 것 — 인스타에 실제로 올라갔는지는 확인하지 않아요">
                올렸어요
              </button>
              <button type="button" className="ghost" disabled={busy} onClick={() => run('POST', `/api/home/slots/${today.idx}/delay`)} title="이 칸부터 뒤 칸까지 하루씩 밀어요">
                하루 미루기
              </button>
            </div>
            {today.state === 'plan' && home.freeSets.length > 0 && (
              <div className="actions home-now-link">
                <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="이을 세트">
                  <option value="">이미 만든 세트 고르기</option>
                  {home.freeSets.map((st) => (
                    <option key={st.id} value={st.id}>
                      {plain(st.cover)}
                    </option>
                  ))}
                </select>
                <button type="button" className="small" disabled={busy || !pick} onClick={() => run('PUT', `/api/home/slots/${today.idx}/set`, { setId: Number(pick) })}>
                  이 칸에 잇기
                </button>
              </div>
            )}
          </div>
          <div className="home-now-thumb">{thumbs[today.idx] ? <img src={thumbs[today.idx]!} alt={`${today.idx + 1}번 칸 표지`} /> : <span className="muted small">표지 그리는 중…</span>}</div>
        </div>
      ) : (
        <div className="home-now rest">
          <div className="home-now-text">
            <p className="home-now-eyebrow">오늘은 쉬는 날</p>
            <p className="home-now-title">{all ? `${home.slots.length}칸을 모두 올렸어요` : next ? `다음은 ${day(next.due)}` : '오늘은 올릴 칸이 없어요'}</p>
            {next && !all && <p className="muted">{next.idx + 1}번 「{slotTitle(next)}」 — 미리 만들어 둬도 돼요</p>}
            {next && !all && next.state === 'plan' && (
              <div className="actions">
                <a className="button primary big" href={`#/make?slot=${next.idx}`}>
                  미리 만들기
                </a>
              </div>
            )}
          </div>
          {next && thumbs[next.idx] && (
            <div className="home-now-thumb">
              <img src={thumbs[next.idx]!} alt="" />
            </div>
          )}
        </div>
      )}

      {/* 진도 격자 — 칸마다 한 칸(실제 칸 상태, 짐작하지 않는다). 올림 · 만듦 · 계획 · 오늘을 색으로 */}
      <div className="home-board">
        <SecHead title={`${home.slots.length}칸 진도`}>
          <span className="home-legend small">
            <i className="posted" /> 올림 {home.counts.posted}
            <i className="made" /> 만듦 {home.counts.made}
            <i className="plan" /> 계획 {home.counts.plan}
          </span>
        </SecHead>
        <ol className="home-cells">
          {home.slots.map((sl) => (
            <li key={sl.idx} className={`home-cell ${sl.state}${sl.idx === home.todayIdx ? ' today' : ''}`} title={`${sl.idx + 1}번 · ${slotTitle(sl)} · ${STATE_LABEL[sl.state]}`}>
              <span className="home-cell-img">{thumbs[sl.idx] ? <img src={thumbs[sl.idx]!} alt="" loading="lazy" /> : null}</span>
              <span className="home-cell-n">{sl.idx + 1}</span>
              <span className="home-cell-d">{sl.idx === home.todayIdx ? '오늘' : day(sl.due).replace(/\s*\(.*\)/, '')}</span>
            </li>
          ))}
        </ol>
      </div>

      <details className="home-all">
        <summary>칸마다 표시 · 되돌리기</summary>
        <ol className="home-slots">
          {home.slots.map((s) => (
            <li key={s.idx} className={`home-slot ${s.state}${s.idx === home.todayIdx ? ' today' : ''}`}>
              <span className="home-due small">
                {s.idx === home.todayIdx && <b className="home-today-tag">오늘 · </b>}
                {day(s.due)}
              </span>
              <span className="home-slot-title">
                {s.pillarName && <span className="qid">{s.pillarName}</span>}
                {slotTitle(s)}
              </span>
              <span className={`home-state ${s.state} small`}>{STATE_LABEL[s.state]}</span>
              <span className="home-slot-actions">
                {s.state === 'posted' ? (
                  <button type="button" className="small" disabled={busy} onClick={() => run('DELETE', `/api/home/slots/${s.idx}/posted`)}>
                    되돌리기
                  </button>
                ) : (
                  <>
                    <button type="button" className="small" disabled={busy} onClick={() => run('POST', `/api/home/slots/${s.idx}/posted`, {})}>
                      올렸어요
                    </button>
                    <button type="button" className="small" disabled={busy} onClick={() => run('POST', `/api/home/slots/${s.idx}/delay`)}>
                      하루 미루기
                    </button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ol>
        <p className="muted small">「올렸어요」는 내가 표시하는 것 — 인스타에 실제로 올라갔는지는 확인하지 않아요.</p>
      </details>
      {error && <p className="status error">{error}</p>}
    </section>
  );
}
