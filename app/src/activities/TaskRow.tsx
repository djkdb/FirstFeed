// 할 일 한 줄(FR-OP-4·5) — 원문 인용을 보이고 「확인했어요」 · 고치기 · 완료. 확인 전은 완료로 못 바꾼다(결정 2026-11-30)
import { useState } from 'react';
import { day, dLabel, Dot, type Act, type Activity, type Colors, type DashTask } from './activitiesShared.tsx';

interface TaskDraft {
  title: string;
  deadlineOn: string;
  deadlineTime: string;
  deliverable: string;
  format: string;
  marks: string;
  link: string;
}
const draftOf = (t: DashTask | null): TaskDraft => ({
  title: t?.title ?? '',
  deadlineOn: t?.deadlineOn ?? '',
  deadlineTime: t?.deadlineTime ?? '',
  deliverable: t?.deliverable ?? '',
  format: t?.format ?? '',
  marks: t?.marks.map((m) => m.text).join('\n') ?? '',
  link: t?.link ?? '',
});
const bodyOf = (d: TaskDraft) => ({
  title: d.title,
  deadlineOn: d.deadlineOn || null,
  deadlineTime: d.deadlineTime || null,
  deliverable: d.deliverable || null,
  format: d.format || null,
  marks: d.marks.split('\n'),
  link: d.link || null,
});

/** 원문 조각 — 사람이 대조해 보라고 그대로 보인다 */
const Quote = ({ q }: { q: string | null }) => (q ? <span className="act-quote">원문 「{q}」</span> : null);
/** 주소는 http(s) 만 누를 수 있게 — 공지 글의 다른 모양 주소는 글로만 보인다 */
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

export function TaskForm({ task, onSave, onCancel }: { task: DashTask | null; onSave: (body: ReturnType<typeof bodyOf>) => void; onCancel: () => void }) {
  const [d, setD] = useState(() => draftOf(task));
  const set = (p: Partial<TaskDraft>) => setD((x) => ({ ...x, ...p }));
  return (
    <form
      className="ins-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(bodyOf(d));
      }}
    >
      <label>
        할 일
        <input required maxLength={60} value={d.title} onChange={(e) => set({ title: e.target.value })} />
      </label>
      <div className="ins-form-row">
        <label>
          마감 날짜
          <input type="date" value={d.deadlineOn} onChange={(e) => set({ deadlineOn: e.target.value })} />
        </label>
        <label>
          마감 시각(모르면 비움)
          <input type="time" value={d.deadlineTime} onChange={(e) => set({ deadlineTime: e.target.value })} />
        </label>
      </div>
      <div className="ins-form-row">
        <label>
          제출물
          <input maxLength={200} value={d.deliverable} onChange={(e) => set({ deliverable: e.target.value })} />
        </label>
        <label>
          형식 · 분량
          <input maxLength={200} value={d.format} onChange={(e) => set({ format: e.target.value })} />
        </label>
      </div>
      <label>
        필수 표기(한 줄에 하나)
        <textarea rows={2} value={d.marks} onChange={(e) => set({ marks: e.target.value })} />
      </label>
      <label>
        제출 링크
        <input maxLength={500} value={d.link} onChange={(e) => set({ link: e.target.value })} />
      </label>
      {task?.noticeId && <p className="muted small">고쳐 저장하면 「확인됨」이 되고, 바꾼 칸의 원문 인용은 지워져요(내가 쓴 글이 되니까요).</p>}
      <div className="actions">
        <button type="submit" className="primary">
          저장
        </button>
        <button type="button" className="ghost" onClick={onCancel}>
          닫기
        </button>
      </div>
    </form>
  );
}

export function TaskRow({ t, activity, colors, act }: { t: DashTask; activity: Activity | undefined; colors: Colors; act: Act }) {
  const [editing, setEditing] = useState(false);
  const checked = t.checkedAt !== null;
  const done = t.doneAt !== null;
  if (editing)
    return (
      <li className="act-task">
        <TaskForm task={t} onCancel={() => setEditing(false)} onSave={(b) => void act('PUT', `/api/activities/tasks/${t.id}`, b, '고쳤어요 — 확인됨으로 바뀌었어요.').then((ok) => ok && setEditing(false))} />
      </li>
    );
  const link = t.link ? safeUrl(t.link) : null;
  return (
    <li className={`act-task${done ? ' done' : ''}${t.dueSoon ? ' soon' : ''}`}>
      <div className="act-task-head">
        <span className="act-tag small">
          <Dot role={activity?.color ?? null} colors={colors} />
          {activity?.name ?? '활동'}
        </span>
        {!checked && <span className="badge badge-warn">확인 전</span>}
        {t.dueSoon && <span className="badge badge-warn">{dLabel(t.daysLeft!)}</span>}
        {t.bucket === 'overdue' && <span className="badge badge-warn">{dLabel(t.daysLeft!)}</span>}
        {t.weekdayMismatch && <span className="badge badge-warn">요일이 달라요</span>}
      </div>
      <p className="act-task-title">{t.title}</p>
      <dl className="act-facts small">
        <dt>마감</dt>
        <dd>
          {t.deadlineOn ? (
            <>
              <b>
                {day(t.deadlineOn)}
                {t.deadlineTime ? ` ${t.deadlineTime}` : ''}
              </b>
              {t.daysLeft !== null && !done && !t.dueSoon && t.bucket !== 'overdue' && <span className="muted"> · {dLabel(t.daysLeft)}</span>}
              {t.deadlineHow === 'relative' && <span className="muted"> · 공지 작성일로 계산</span>}
            </>
          ) : (
            <span>마감을 읽지 못했어요 — 원문을 보고 직접 넣어 주세요</span>
          )}
          <Quote q={t.deadlineQuote} />
          {t.weekdayMismatch && (
            <span className="act-warn">
              원문은 ({t.weekdayMismatch.written})인데 이 날짜는 {t.weekdayMismatch.actual}요일이에요. 날짜와 요일 중 무엇이 맞는지 담당자에게 확인한 뒤 「고치기」로 맞춰 주세요.
            </span>
          )}
        </dd>
        {t.deliverable && (
          <>
            <dt>제출물</dt>
            <dd>
              {t.deliverable} <Quote q={t.deliverableQuote} />
            </dd>
          </>
        )}
        {t.format && (
          <>
            <dt>형식</dt>
            <dd>
              {t.format} <Quote q={t.formatQuote} />
            </dd>
          </>
        )}
        {t.marks.length > 0 && (
          <>
            <dt>필수 표기</dt>
            <dd>
              {t.marks.map((m, i) => (
                <span key={i} className="ins-chip">
                  {m.text}
                </span>
              ))}
              <Quote q={[...new Set(t.marks.map((m) => m.quote).filter((q): q is string => q !== null))].join(' / ') || null} />
            </dd>
          </>
        )}
        {t.link && (
          <>
            <dt>제출 링크</dt>
            <dd className="act-link">
              {link ? (
                <a href={link} target="_blank" rel="noreferrer noopener">
                  {t.link}
                </a>
              ) : (
                t.link
              )}
            </dd>
          </>
        )}
      </dl>
      <div className="set-actions" style={{ justifyContent: 'flex-start' }}>
        {!checked && (
          <button type="button" className="small primary" onClick={() => void act('POST', `/api/activities/tasks/${t.id}/check`, undefined, '확인했어요.')}>
            확인했어요
          </button>
        )}
        <button type="button" className="small" disabled={!checked} title={checked ? undefined : '원문 인용을 보고 먼저 확인하세요'} onClick={() => void act('PUT', `/api/activities/tasks/${t.id}/done`, { done: !done })}>
          {done ? '완료 되돌리기' : '완료'}
        </button>
        {/* 원고로 바로(FR-OP-6): 이 할 일의 공지를 소재로 카드 만들기 — 만든 세트는 이 할 일에 이어져 업로드 준비에서 필수 표기를 확인한다 */}
        {!done && (t.setId ? (
          <a className="button small" href={`#/make?set=${t.setId}`}>
            만든 세트 보기
          </a>
        ) : (
          <a className="button small" href={`#/make?task=${t.id}`}>
            이 할 일로 카드 만들기
          </a>
        ))}
        <button type="button" className="small ghost" onClick={() => setEditing(true)}>
          고치기
        </button>
        <button type="button" className="small ghost" onClick={() => window.confirm(`「${t.title}」 할 일을 지울까요?`) && void act('DELETE', `/api/activities/tasks/${t.id}`)}>
          지우기
        </button>
      </div>
    </li>
  );
}
