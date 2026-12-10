// 활동 등록 · 고치기(FR-OP-1). 모르는 칸은 비워 둔다(null) — 필수 표기는 한 줄에 하나.
// 「공고 찾아 채우기」로 채운 칸은 원문 조각과 「확인 전」을 같이 보이고, 저장하면 사람이 확인한 것으로 본다(결정 2026-11-30)
import { useState } from 'react';
import { ROLES, type Activity, type Colors } from './activitiesShared.tsx';
import { LookupPanel, type FillDraft } from './LookupPanel.tsx';

export interface ActivityDraft {
  name: string;
  org: string;
  startsOn: string;
  endsOn: string;
  contact: string;
  marks: string;
  color: Activity['color'];
  sourceUrl: string;
}
export const emptyActivity = (): ActivityDraft => ({ name: '', org: '', startsOn: '', endsOn: '', contact: '', marks: '', color: null, sourceUrl: '' });
export const draftFromActivity = (a: Activity): ActivityDraft => ({
  name: a.name,
  org: a.org ?? '',
  startsOn: a.startsOn ?? '',
  endsOn: a.endsOn ?? '',
  contact: a.contact ?? '',
  marks: a.marks.join('\n'),
  color: a.color,
  sourceUrl: a.sourceUrl ?? '',
});
export const activityBody = (d: ActivityDraft) => ({
  name: d.name,
  org: d.org || null,
  startsOn: d.startsOn || null,
  endsOn: d.endsOn || null,
  contact: d.contact || null,
  marks: d.marks.split('\n'),
  color: d.color,
  sourceUrl: d.sourceUrl || null,
});

type Quotes = FillDraft['quotes'];
/** 채운 칸 아래 원문 조각 — 사람이 대조해 보라고 그대로. label 밖에 둔다(안에 두면 입력 칸의 이름이 원문까지 길어져 화면 읽기 프로그램이 그대로 읽는다) */
const Src = ({ q }: { q: string | null | undefined }) =>
  q ? (
    <span className="act-quote">
      <span className="badge badge-warn">확인 전</span> 원문 「{q}」
    </span>
  ) : null;

/** 초안을 폼에 — 원문에서 찾은 칸만 덮어쓴다(못 찾은 칸은 사용자가 쓴 그대로) */
const withFill = (x: ActivityDraft, f: FillDraft): ActivityDraft => ({
  ...x,
  name: f.name ?? x.name,
  org: f.org ?? x.org,
  startsOn: f.startsOn ?? x.startsOn,
  endsOn: f.endsOn ?? x.endsOn,
  contact: f.contact ?? x.contact,
  marks: f.marks.length ? f.marks.join('\n') : x.marks,
  sourceUrl: f.sourceUrl ?? x.sourceUrl,
});

/** seed: 「공고 붙여넣어 시작」(QuickPaste)으로 채운 초안 — 폼을 열 때부터 칸과 원문 조각이 들어 있다 */
export function ActivityForm({ initial, seed, colors, onSave, onCancel }: { initial: ActivityDraft; seed?: FillDraft | null; colors: Colors; onSave: (d: ActivityDraft) => void; onCancel: () => void }) {
  const [d, setD] = useState(() => (seed ? withFill(initial, seed) : initial));
  const [quotes, setQuotes] = useState<Quotes | null>(seed?.quotes ?? null);
  const set = (patch: Partial<ActivityDraft>) => setD((x) => ({ ...x, ...patch }));
  const hasPalette = ROLES.some((r) => colors[r.id]);
  const apply = (f: FillDraft) => {
    setD((x) => withFill(x, f));
    setQuotes(f.quotes);
  };
  const src = d.sourceUrl && /^https?:\/\//i.test(d.sourceUrl) ? d.sourceUrl : null;
  return (
    <form
      className="ins-form act-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <div className="ins-form-row">
        <div className="act-field">
          <label>
            활동 이름
            <input required maxLength={80} value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="예: ○○ 서포터즈 3기" />
          </label>
          <Src q={quotes?.name} />
        </div>
        <div className="act-field">
          <label>
            기관 · 브랜드
            <input maxLength={80} value={d.org} onChange={(e) => set({ org: e.target.value })} />
          </label>
          <Src q={quotes?.org} />
        </div>
      </div>
      {!seed && <LookupPanel name={d.name} org={d.org} onDraft={apply} />}
      <div className="ins-form-row">
        <label>
          시작
          <input type="date" value={d.startsOn} onChange={(e) => set({ startsOn: e.target.value })} />
        </label>
        <label>
          끝
          <input type="date" value={d.endsOn} onChange={(e) => set({ endsOn: e.target.value })} />
        </label>
        <div className="act-field">
          <label>
            담당 연락처
            <input maxLength={200} value={d.contact} onChange={(e) => set({ contact: e.target.value })} placeholder="이름 · 이메일 · 단톡방" />
          </label>
          <Src q={quotes?.contact} />
        </div>
      </div>
      {quotes?.period && <Src q={quotes.period} />}
      {quotes && !quotes.period && <p className="muted small">공고에서 활동 기간(모집 기간 말고)을 찾지 못했어요 — 알면 직접 넣어 주세요.</p>}
      <div className="act-field">
        <label>
          필수 표기(한 줄에 하나 — 해시태그 · 협찬 문구 · 계정 태그)
          <textarea rows={3} value={d.marks} onChange={(e) => set({ marks: e.target.value })} placeholder={'#○○서포터즈\n#광고'} />
        </label>
        <Src q={quotes?.marks.length ? [...new Set(quotes.marks)].join(' / ') : null} />
      </div>
      {src && (
        <p className="small">
          출처:{' '}
          <a href={src} target="_blank" rel="noreferrer noopener" className="act-link">
            {src}
          </a>
        </p>
      )}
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
      {quotes && <p className="muted small">「확인 전」 칸을 원문과 대조하고, 고칠 것은 고친 뒤 저장하세요 — 저장하면 확인한 것으로 봐요.</p>}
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
