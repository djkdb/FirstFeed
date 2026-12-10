// 대외활동 · 협찬 (FR-OP-1·2·4·5 · 사용자 결정 2026-11-30). 활동을 등록하고 공지를 붙여넣으면 AI 가 할 일을 뽑는다 —
// 인용은 코드가 원문과 대조하고, 마감 날짜는 코드가 인용에서 읽는다(AI 가 계산하지 않음). 뽑은 할 일은 「확인 전」으로 올라와
// 사람이 원문 인용을 보고 「확인했어요」를 누르거나 고쳐야 확인된다. 마감순으로 묶어 보이고 D-3 · 몰린 주를 알린다
import { Icon } from '../ui/Icon.tsx';
import { PageHead } from '../ui/kit.tsx';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.ts';
import { blogCall } from '../blog/useBlogJob.tsx';
import { QuickPaste, type QuickSeed } from './QuickPaste.tsx';
import { loadError } from '../loadError.ts';
import { StageLine } from '../StageLine.tsx';
import { useJob } from '../useJob.ts';
import { ActivityForm, activityBody, draftFromActivity, emptyActivity, type ActivityDraft } from './ActivityForm.tsx';
import { BUCKET_LABEL, BUCKET_ORDER, day, Dot, type Colors, type View } from './activitiesShared.tsx';
import { NoticeConfirm } from './NoticeConfirm.tsx';
import { TaskForm, TaskRow } from './TaskRow.tsx';

export function ActivitiesPage() {
  const [view, setView] = useState<View | null>(null);
  const [colors, setColors] = useState<Colors>({});
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  /** 활동 폼: null 닫힘 · 'new' 새로 · 숫자 그 활동 고치기 */
  const [form, setForm] = useState<'new' | number | null>(null);
  // 「공고 붙여넣어 시작」 — quick: 위 단추로 연 붙여넣기 칸, seed: 채운 초안과 그 원문(저장 뒤 할 일 뽑기에 같은 글을 쓴다)
  const [quick, setQuick] = useState(false);
  const [seed, setSeed] = useState<QuickSeed | null>(null);
  const [extractToo, setExtractToo] = useState(true);
  /** 공지 넣기 · 직접 할 일 넣기를 연 활동 */
  const [noticeFor, setNoticeFor] = useState<number | null>(null);
  const [taskFor, setTaskFor] = useState<number | null>(null);
  const [notice, setNotice] = useState({ body: '', writtenOn: '' });
  const [filter, setFilter] = useState<number | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);

  const load = useCallback(
    () =>
      blogCall<View>('GET', '/api/activities')
        .then((v) => {
          if (!v.ok) throw new Error(v.data.error ?? '');
          setView(v.data);
        })
        .catch((e: unknown) => setError(loadError(e))),
    [],
  );
  useEffect(() => {
    void load();
    api.api.brand
      .$get()
      .then((r) => r.json())
      .then((b) => setColors(b.selection.palette?.colors ?? {}))
      .catch(() => setColors({}));
  }, [load]);

  const { job, cancel } = useJob(
    jobId,
    (j) => {
      setJobId(null);
      const r = j.result as { status?: string; count?: number; dropped?: number; errors?: string[]; empty?: boolean } | null;
      if (j.phase === 'failed') setError(`${j.error?.message ?? '실패했어요.'} ${j.error?.hint ?? ''}`);
      else if (j.phase === 'cancelled') setError('멈췄어요. 공지는 남아 있어요 — 다시 하려면 「다시 뽑기」를 누르세요.');
      else if (r?.status === 'failed' && j.task === 'notice_read') setError(`캡처를 읽지 못해 올린 그림을 지웠어요. 공지 글을 붙여넣어 주세요. ${r.errors?.slice(0, 1).join('') ?? ''}`);
      else if (r?.status === 'read') setInfo(r.empty ? '캡처에서 글을 찾지 못했어요. 아래에서 직접 옮겨 적거나 캡처를 지우세요.' : '캡처를 읽었어요. 아래에서 캡처와 대조해 고친 뒤 「맞아요」를 누르세요.');
      else if (r?.status === 'failed') setError(`재작성 한도 안에 규칙을 통과한 할 일이 나오지 않아 저장하지 않았어요. ${r.errors?.slice(0, 2).join(' / ') ?? ''}`);
      else if (r?.status === 'saved')
        setInfo(
          r.count
            ? `할 일 ${r.count}개를 뽑았어요 — 「확인 전」이에요. 원문 인용을 보고 「확인했어요」를 누르거나 고쳐 주세요.${r.dropped ? ` 원문에서 찾지 못한 칸 ${r.dropped}개는 비워 뒀어요.` : ''}`
            : '공지에서 내가 낼 할 일을 찾지 못했어요. 필요하면 「할 일 직접 넣기」로 넣으세요.',
        );
      void load();
    },
    () => setJobId(null),
  );

  const act = async (method: string, url: string, body?: unknown, done?: string) => {
    setError(null);
    setInfo(null);
    const r = await blogCall<View>(method, url, body);
    if (!r.ok) return void setError(r.data.error ?? '하지 못했어요. 다시 시도하세요.');
    if ('tasks' in r.data) setView(r.data);
    if (done) setInfo(done);
    return true as const;
  };

  const openSeed = (sd: QuickSeed) => {
    setSeed(sd);
    setQuick(false);
    setExtractToo(true);
    setForm('new');
    setInfo(`공고 원문에서 칸을 채웠어요 — 「확인 전」 칸을 원문과 대조한 뒤 저장하세요.${sd.draft.dropped ? ` 원문에서 찾지 못한 칸 ${sd.draft.dropped}개는 비워 뒀어요.` : ''}`);
  };

  /** 활동 저장 — 붙여넣기로 시작했으면 같은 글을 그 활동의 공지로 넣고 할 일 뽑기까지(한 번 붙인 글로 끝나게) */
  const createActivity = async (d: ActivityDraft) => {
    setError(null);
    setInfo(null);
    const before = new Set(view?.activities.map((a) => a.id) ?? []);
    const r = await blogCall<View>('POST', '/api/activities', activityBody(d));
    if (!r.ok) return setError(r.data.error ?? '하지 못했어요. 다시 시도하세요.');
    setView(r.data);
    setForm(null);
    const created = r.data.activities.find((a) => !before.has(a.id));
    const used = seed;
    setSeed(null);
    if (!used || !extractToo || !created) return setInfo('활동을 넣었어요.');
    const n = await blogCall<{ jobId: string; noticeId: number }>('POST', `/api/activities/${created.id}/notices`, { body: used.text, writtenOn: used.writtenOn || null });
    if (!n.ok) return setError(`활동은 넣었어요. 할 일 뽑기는 시작하지 못했어요 — ${n.data.error ?? '활동의 「공지 붙여넣기」로 다시 해 주세요.'}`);
    setInfo('활동을 넣었어요. 같은 공고에서 할 일 · 마감을 뽑는 중이에요.');
    setJobId(n.data.jobId);
  };

  const startExtract = async (activityId: number) => {
    setError(null);
    setInfo(null);
    const r = await blogCall<{ jobId: string; noticeId: number }>('POST', `/api/activities/${activityId}/notices`, { body: notice.body, writtenOn: notice.writtenOn || null });
    if (!r.ok) return setError(r.data.error ?? '시작하지 못했어요.');
    setJobId(r.data.jobId);
    setNotice({ body: '', writtenOn: '' });
    setNoticeFor(null);
    void load();
  };
  const reExtract = async (noticeId: number) => {
    setError(null);
    setInfo(null);
    const r = await blogCall<{ jobId: string }>('POST', `/api/activities/notices/${noticeId}/extract`);
    if (!r.ok) return setError(r.data.error ?? '시작하지 못했어요.');
    setJobId(r.data.jobId);
  };

  /** 캡처 올리기 — 파일 그대로 보낸다(서버가 그림인지 매직 바이트로 확인하고 이름을 정한다) */
  const upload = async (activityId: number, file: File) => {
    setError(null);
    setInfo(null);
    const r = await fetch(`/api/activities/${activityId}/captures`, { method: 'POST', body: file });
    const b = (await r.json().catch(() => ({ error: '서버가 응답하지 않아요. npm run dev 가 켜져 있는지 확인하세요.' }))) as { jobId?: string; error?: string };
    if (!r.ok || !b.jobId) return setError(b.error ?? '올리지 못했어요.');
    setJobId(b.jobId);
  };
  const confirmCapture = async (noticeId: number, body: string, writtenOn: string | null) => {
    setError(null);
    setInfo(null);
    const r = await blogCall<{ jobId: string }>('PUT', `/api/activities/notices/${noticeId}/confirm`, { body, writtenOn });
    if (!r.ok) return setError(r.data.error ?? '시작하지 못했어요.');
    setJobId(r.data.jobId);
    void load();
  };

  if (!view) return <section className="card">{error ?? '불러오는 중…'}</section>;

  const byId = new Map(view.activities.map((a) => [a.id, a]));
  const tasks = view.tasks.filter((t) => filter === null || t.activityId === filter);
  const unchecked = view.tasks.filter((t) => t.checkedAt === null && t.doneAt === null).length;
  const empty = view.activities.length === 0 && view.tasks.length === 0 && form === null;

  return (
    <div className="activities">
      <section className="card">
        <PageHead
          area="activities"
          title="대외활동"
          sub="서포터즈 · 기자단 마감과 미션"
          actions={
            // 비어 있을 땐 같은 단추가 아래 안내 안에 있다 — 주 단추를 두 번 보이지 않게
            form === null &&
            !empty && (
              <button type="button" className="primary" onClick={() => setQuick(true)}>
                <Icon name="plus" size={16} /> 활동 추가
              </button>
            )
          }
        />
        {/* 인스타 도구에 대외활동이 왜 있는지 — 미션도 결국 내 계정에 올릴 콘텐츠. 글 대신 세 칸 흐름(사용자 「너무 글만 많아」 2026-12-09) */}
        <p className="muted act-sub">서포터즈 · 기자단 · 협찬 미션도 내 계정 게시물로.</p>
        <ol className="act-steps" aria-label="대외활동 흐름">
          <li>
            <img className="act-step-ico" src="/emoji/clipboard_flat.svg" alt="" width="28" height="28" />
            <b>공지 붙여넣기</b>
            <span>할 일 · 마감 정리</span>
          </li>
          <li>
            <img className="act-step-ico" src="/emoji/card_index_dividers_flat.svg" alt="" width="28" height="28" />
            <b>카드 만들기</b>
            <span>내 브랜드 틀로</span>
          </li>
          <li>
            <img className="act-step-ico" src="/emoji/check_mark_button_flat.svg" alt="" width="28" height="28" />
            <b>표기 확인 · 올리기</b>
            <span>필수 해시태그 · 협찬 표시</span>
          </li>
        </ol>
        <details className="small muted">
          <summary>마감 날짜는 어떻게 읽나요?</summary>
          AI 가 계산하지 않고 앱이 공지 원문에서 읽어요. 「내일」 같은 말은 공지 작성일이 있을 때만 풀어요. 뽑은 할 일은 「확인 전」으로 올라오니 원문 인용을 보고 확인해 주세요. 다가오는 마감은 홈에도 떠요.
        </details>
        {jobId && (
          <div className="actions">
            <StageLine stage={job?.stage} startedAt={job?.startedAt} />
            <button type="button" onClick={() => void cancel()}>
              멈추기
            </button>
          </div>
        )}
        {error && <p className="status error">{error}</p>}
        {info && <p className="status ok small">{info}</p>}
        {quick && form === null && !empty && <QuickPaste today={view.today} onSeed={openSeed} onManual={() => (setQuick(false), setSeed(null), setForm('new'))} onClose={() => setQuick(false)} />}
        {form === 'new' && (
          <>
            {seed && (
              <label className="act-seed-opt small">
                <input type="checkbox" checked={extractToo} onChange={(e) => setExtractToo(e.target.checked)} /> 저장하면 같은 공고 글에서 할 일 · 마감도 뽑기
              </label>
            )}
            <ActivityForm initial={emptyActivity()} seed={seed?.draft} colors={colors} onCancel={() => (setForm(null), setSeed(null))} onSave={(d) => void createActivity(d)} />
          </>
        )}

        {empty ? (
          // 빈 상태 — 무엇을 넣으면 되는지 + 할 일 하나(성과 화면과 같은 틀, 조사 2026-12-10 NN/g 빈 상태)
          <div className="act-empty">
            <QuickPaste today={view.today} onSeed={openSeed} onManual={() => (setSeed(null), setForm('new'))} />
          </div>
        ) : view.activities.length === 0 ? null : (
          <ul className="act-list">
            {view.activities.map((a) =>
              form === a.id ? (
                <li key={a.id}>
                  <ActivityForm initial={draftFromActivity(a)} colors={colors} onCancel={() => setForm(null)} onSave={(d) => void act('PUT', `/api/activities/${a.id}`, activityBody(d), '고쳤어요.').then((ok) => ok && setForm(null))} />
                </li>
              ) : (
                <li key={a.id} className="act-item">
                  <div className="act-item-head">
                    <b className="act-tag">
                      <Dot role={a.color} colors={colors} />
                      {a.name}
                    </b>
                    <span className="muted small">
                      {[a.org, a.startsOn || a.endsOn ? `${a.startsOn ? day(a.startsOn) : '?'} ~ ${a.endsOn ? day(a.endsOn) : '?'}` : null, a.contact].filter(Boolean).join(' · ') || '기관 · 기간 · 연락처 비어 있음'}
                    </span>
                  </div>
                  {a.marks.length > 0 && (
                    <div className="ins-chips">
                      {a.marks.map((m) => (
                        <span key={m} className="ins-chip">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="set-actions" style={{ justifyContent: 'flex-start' }}>
                    <button type="button" className="small primary" disabled={jobId !== null} onClick={() => (setNoticeFor(noticeFor === a.id ? null : a.id), setNotice({ body: '', writtenOn: view.today }))}>
                      공지 붙여넣기
                    </button>
                    <label className={`act-file${jobId !== null ? ' disabled' : ''}`}>
                      캡처 올리기
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="act-file-input"
                        disabled={jobId !== null}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void upload(a.id, f);
                        }}
                      />
                    </label>
                    <button type="button" className="small" onClick={() => setTaskFor(taskFor === a.id ? null : a.id)}>
                      할 일 직접 넣기
                    </button>
                    <button type="button" className="small ghost" onClick={() => setForm(a.id)}>
                      고치기
                    </button>
                    <button type="button" className="small ghost" onClick={() => window.confirm(`「${a.name}」을(를) 지울까요? 공지와 할 일도 같이 지워져요.`) && void act('DELETE', `/api/activities/${a.id}`, undefined, '지웠어요.')}>
                      지우기
                    </button>
                  </div>
                  {noticeFor === a.id && (
                    <form
                      className="ins-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void startExtract(a.id);
                      }}
                    >
                      <label>
                        공지 글(그대로 붙여넣기)
                        <textarea required rows={8} value={notice.body} onChange={(e) => setNotice({ ...notice, body: e.target.value })} />
                      </label>
                      <label>
                        공지 작성일 — 「내일까지」 같은 마감을 이 날짜로 풀어요. 모르면 비우세요
                        <input type="date" value={notice.writtenOn} onChange={(e) => setNotice({ ...notice, writtenOn: e.target.value })} />
                      </label>
                      <div className="actions">
                        <button type="submit" className="primary" disabled={!notice.body.trim()}>
                          할 일 뽑기
                        </button>
                        <button type="button" className="ghost" onClick={() => setNoticeFor(null)}>
                          닫기
                        </button>
                      </div>
                    </form>
                  )}
                  {taskFor === a.id && <TaskForm task={null} onCancel={() => setTaskFor(null)} onSave={(b) => void act('POST', `/api/activities/${a.id}/tasks`, b, '할 일을 넣었어요.').then((ok) => ok && setTaskFor(null))} />}
                  {view.notices
                    .filter((n) => n.activityId === a.id && !n.confirmedAt)
                    .map((n) => (
                      <NoticeConfirm
                        key={n.id}
                        n={n}
                        today={view.today}
                        busy={jobId !== null}
                        onConfirm={(body, writtenOn) => void confirmCapture(n.id, body, writtenOn)}
                        onDelete={() => window.confirm('이 캡처와 읽은 글을 지울까요?') && void act('DELETE', `/api/activities/notices/${n.id}`, undefined, '캡처를 지웠어요.')}
                      />
                    ))}
                  {view.notices.some((n) => n.activityId === a.id && n.confirmedAt) && (
                    <details className="act-notices small">
                      <summary>넣은 공지 {view.notices.filter((n) => n.activityId === a.id && n.confirmedAt).length}개</summary>
                      {view.notices
                        .filter((n) => n.activityId === a.id && n.confirmedAt)
                        .map((n) => (
                          <div key={n.id} className="act-notice">
                            <span className="muted">
                              {n.writtenOn ? `작성일 ${day(n.writtenOn)}` : '작성일 모름'} · {n.source === 'paste' ? '붙여넣기' : '캡처'}
                            </span>
                            <pre>{n.body}</pre>
                            <button type="button" className="small" disabled={jobId !== null || !n.confirmedAt} onClick={() => void reExtract(n.id)}>
                              다시 뽑기
                            </button>
                          </div>
                        ))}
                    </details>
                  )}
                </li>
              ),
            )}
          </ul>
        )}
      </section>

      {/* 활동이 없으면 할 일도 없다 — 빈 제목 · 「아직 없어요」 칸을 늘어놓지 않는다 */}
      {!empty && (
        <section className="card">
          <div className="card-head">
            <h2>마감순 할 일</h2>
            {unchecked > 0 && <span className="badge badge-warn">확인 전 {unchecked}개</span>}
          </div>
          {view.crowdedWeeks.map((w) => (
            <p key={w.weekStart} className="note small">
              {day(w.weekStart)}부터 한 주에 마감이 {w.count}개 몰려 있어요. 미리 할 것을 앞당겨 두세요.
            </p>
          ))}
          {view.activities.length > 1 && (
            <div className="ins-chips act-filter" role="group" aria-label="활동 거르기">
              <button type="button" className={`chip${filter === null ? ' on' : ''}`} onClick={() => setFilter(null)}>
                전체
              </button>
              {view.activities.map((a) => (
                <button key={a.id} type="button" className={`chip${filter === a.id ? ' on' : ''}`} onClick={() => setFilter(a.id)}>
                  <Dot role={a.color} colors={colors} /> {a.name}
                </button>
              ))}
            </div>
          )}
          {tasks.length === 0 ? (
            <p className="muted">아직 할 일이 없어요.</p>
          ) : (
            BUCKET_ORDER.filter((b) => tasks.some((t) => t.bucket === b)).map((b) => (
              <div key={b} className={`act-bucket ${b}`}>
                <h3>
                  {BUCKET_LABEL[b]} <span className="muted small">{tasks.filter((t) => t.bucket === b).length}</span>
                </h3>
                <ul className="act-tasks">
                  {tasks
                    .filter((t) => t.bucket === b)
                    .map((t) => (
                      <TaskRow key={t.id} t={t} activity={byId.get(t.activityId)} colors={colors} act={act} />
                    ))}
                </ul>
              </div>
            ))
          )}
          <p className="muted small">D-{view.dueSoonDays} 안의 마감은 강조하고 홈 「오늘 올릴 것」 위에도 보여요. 한 주에 마감이 {view.crowdedWeek}개 이상이면 알려요.</p>
        </section>
      )}
    </div>
  );
}
