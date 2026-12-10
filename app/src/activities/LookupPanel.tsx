// 이름으로 공고 찾기 → 공고 글에서 활동 칸 채우기(결정 2026-11-30). 검색 결과는 「확인 안 됨」 후보일 뿐이고,
// 칸은 원문(붙여넣은 글, 또는 허용 목록 사이트를 앱이 받아 온 글)에서만 채운다. 링커리어처럼 자동 접속을 약관으로 막는 사이트는
// 「링크 열기」 → 사용자가 글을 복사해 붙여넣는다
import { useState } from 'react';
import { blogCall } from '../blog/useBlogJob.tsx';
import { StageLine } from '../StageLine.tsx';
import { useJob } from '../useJob.ts';

export interface Candidate {
  title: string;
  url: string;
  host: string;
  org: string | null;
  why: string;
  fetchable: boolean;
}
export interface FillDraft {
  name: string | null;
  org: string | null;
  startsOn: string | null;
  endsOn: string | null;
  contact: string | null;
  marks: string[];
  sourceUrl: string | null;
  quotes: { name: string | null; org: string | null; period: string | null; contact: string | null; marks: string[] };
  dropped: number;
}

/** 붙여넣기를 연 후보 — 'manual' 은 후보 없이 직접 붙여넣기 */
type Paste = { key: string; url: string | null };

export function LookupPanel({ name, org, onDraft }: { name: string; org: string; onDraft: (d: FillDraft) => void }) {
  const [jobId, setJobId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [paste, setPaste] = useState<Paste | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const { job, cancel } = useJob(
    jobId,
    (j) => {
      setJobId(null);
      const r = j.result as { status?: string; candidates?: Candidate[]; draft?: FillDraft; errors?: string[] } | null;
      if (j.phase === 'failed') return setError(`${j.error?.message ?? '실패했어요.'} ${j.error?.hint ?? ''}`);
      if (j.phase === 'cancelled') return setError('취소했어요.');
      if (r?.status === 'failed') return setError(`규칙을 통과한 결과가 나오지 않았어요. 공고 글을 직접 붙여넣어 보세요. ${r.errors?.slice(0, 1).join('') ?? ''}`);
      if (r?.candidates) {
        setCandidates(r.candidates);
        if (r.candidates.length === 0) setInfo('맞는 공고를 찾지 못했어요. 공고를 직접 열어 글을 붙여넣어 주세요.');
      }
      if (r?.draft) {
        onDraft(r.draft);
        setPaste(null);
        setText('');
        setInfo(`공고 원문에서 칸을 채웠어요 — 「확인 전」 칸을 원문과 대조한 뒤 저장하세요.${r.draft.dropped ? ` 원문에서 찾지 못한 칸 ${r.draft.dropped}개는 비워 뒀어요.` : ''}`);
      }
    },
    () => setJobId(null),
  );

  const start = async (url: string, body: unknown) => {
    setError(null);
    setInfo(null);
    const r = await blogCall<{ jobId: string }>('POST', url, body);
    if (!r.ok) return setError(r.data.error ?? '시작하지 못했어요.');
    setJobId(r.data.jobId);
  };
  const search = () => start('/api/activities/lookup/search', { name, org: org || null });
  const fill = (sourceUrl: string | null, pasted: string | null) => start('/api/activities/lookup/fill', { sourceUrl, text: pasted });

  const pasteBox = (url: string | null) => (
    <div className="act-lookup-paste">
      <label>
        공고 글(링크를 열어 전체 선택 · 복사해 붙여넣기)
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="actions">
        <button type="button" className="small primary" disabled={jobId !== null || !text.trim()} onClick={() => void fill(url, text)}>
          이 글로 채우기
        </button>
        <button type="button" className="small ghost" onClick={() => setPaste(null)}>
          닫기
        </button>
      </div>
    </div>
  );

  return (
    <div className="act-lookup">
      <div className="actions" style={{ marginTop: 0 }}>
        <button type="button" className="small" disabled={jobId !== null || !name.trim()} onClick={() => void search()}>
          공고 찾아 채우기
        </button>
        <button type="button" className="small ghost" disabled={jobId !== null} onClick={() => setPaste(paste?.key === 'manual' ? null : { key: 'manual', url: null })}>
          공고 글 붙여넣어 채우기
        </button>
        {jobId && (
          <button type="button" className="small" onClick={() => void cancel()}>
            취소
          </button>
        )}
      </div>
      {jobId && <StageLine stage={job?.stage} startedAt={job?.startedAt} />}
      {!name.trim() && !candidates && <p className="muted small">활동 이름을 넣으면 웹 검색으로 공고를 찾아요. AI 는 검색 결과만 보고 공고 페이지를 열지 않아요.</p>}
      {error && <p className="status error small">{error}</p>}
      {info && <p className="status ok small">{info}</p>}
      {paste?.key === 'manual' && pasteBox(null)}
      {candidates && candidates.length > 0 && (
        <ul className="act-cands">
          {candidates.map((c) => (
            <li key={c.url} className="act-cand">
              <div className="act-cand-head">
                <b>{c.title}</b>
                <span className="badge badge-off">검색 결과 · 확인 안 됨</span>
              </div>
              <span className="muted small">
                {c.host}
                {c.org ? ` · ${c.org}` : ''}
                {c.why ? ` — ${c.why}` : ''}
              </span>
              <div className="set-actions" style={{ justifyContent: 'flex-start' }}>
                {/^https?:\/\//i.test(c.url) && (
                  <a className="button small" href={c.url} target="_blank" rel="noreferrer noopener">
                    링크 열기
                  </a>
                )}
                {c.fetchable ? (
                  <button type="button" className="small primary" disabled={jobId !== null} onClick={() => void fill(c.url, null)}>
                    이 공고로 채우기
                  </button>
                ) : (
                  <button type="button" className="small primary" disabled={jobId !== null} onClick={() => (setPaste(paste?.key === c.url ? null : { key: c.url, url: c.url }), setText(''))}>
                    글 붙여넣어 채우기
                  </button>
                )}
              </div>
              {!c.fetchable && <p className="muted small">이 사이트는 앱이 직접 열지 않아요(자동 접속을 약관으로 막거나 아직 확인하지 않은 곳). 링크를 열어 공고 글을 복사해 붙여넣어 주세요.</p>}
              {paste?.key === c.url && pasteBox(c.url)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
