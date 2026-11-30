// 활동 등록 · 고치기(FR-OP-1). 모르는 칸은 비워 둔다(null) — 필수 표기는 한 줄에 하나
import { useState } from 'react';
import { ROLES, type Activity, type Colors } from './activitiesShared.tsx';

export interface ActivityDraft {
  name: string;
  org: string;
  startsOn: string;
  endsOn: string;
  contact: string;
  marks: string;
  color: Activity['color'];
}
export const emptyActivity = (): ActivityDraft => ({ name: '', org: '', startsOn: '', endsOn: '', contact: '', marks: '', color: null });
export const draftFromActivity = (a: Activity): ActivityDraft => ({
  name: a.name,
  org: a.org ?? '',
  startsOn: a.startsOn ?? '',
  endsOn: a.endsOn ?? '',
  contact: a.contact ?? '',
  marks: a.marks.join('\n'),
  color: a.color,
});
export const activityBody = (d: ActivityDraft) => ({
  name: d.name,
  org: d.org || null,
  startsOn: d.startsOn || null,
  endsOn: d.endsOn || null,
  contact: d.contact || null,
  marks: d.marks.split('\n'),
  color: d.color,
});

export function ActivityForm({ initial, colors, onSave, onCancel }: { initial: ActivityDraft; colors: Colors; onSave: (d: ActivityDraft) => void; onCancel: () => void }) {
  const [d, setD] = useState(initial);
  const set = (patch: Partial<ActivityDraft>) => setD((x) => ({ ...x, ...patch }));
  const hasPalette = ROLES.some((r) => colors[r.id]);
  return (
    <form
      className="ins-form act-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <div className="ins-form-row">
        <label>
          활동 이름
          <input required maxLength={80} value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="예: ○○ 서포터즈 3기" />
        </label>
        <label>
          기관 · 브랜드
          <input maxLength={80} value={d.org} onChange={(e) => set({ org: e.target.value })} />
        </label>
      </div>
      <div className="ins-form-row">
        <label>
          시작
          <input type="date" value={d.startsOn} onChange={(e) => set({ startsOn: e.target.value })} />
        </label>
        <label>
          끝
          <input type="date" value={d.endsOn} onChange={(e) => set({ endsOn: e.target.value })} />
        </label>
        <label>
          담당 연락처
          <input maxLength={200} value={d.contact} onChange={(e) => set({ contact: e.target.value })} placeholder="이름 · 이메일 · 단톡방" />
        </label>
      </div>
      <label>
        필수 표기(한 줄에 하나 — 해시태그 · 협찬 문구 · 계정 태그)
        <textarea rows={3} value={d.marks} onChange={(e) => set({ marks: e.target.value })} placeholder={'#○○서포터즈\n#광고'} />
      </label>
      <fieldset className="act-colors">
        <legend className="small">색 표시(브랜드 팔레트에서)</legend>
        <button type="button" className={`chip${d.color === null ? ' on' : ''}`} onClick={() => set({ color: null })}>
          없음
        </button>
        {ROLES.filter((r) => colors[r.id]).map((r) => (
          <button key={r.id} type="button" className={`chip${d.color === r.id ? ' on' : ''}`} onClick={() => set({ color: r.id })}>
            <span className="act-dot" style={{ background: colors[r.id] }} aria-hidden="true" /> {r.label}
          </button>
        ))}
        {!hasPalette && <span className="muted small">「브랜드」에서 팔레트를 고르면 활동마다 색을 붙일 수 있어요.</span>}
      </fieldset>
      <div className="actions">
        <button type="submit" className="primary">
          저장
        </button>
        <button type="button" className="ghost" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  );
}
