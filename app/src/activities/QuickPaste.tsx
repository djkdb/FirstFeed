// 공고 붙여넣기 한 번으로 활동 시작 — 사용자 2026-12-10 「붙여넣기 한 번으로 활동 만들기」.
// 전에는 「활동 추가」 → 폼 안 「공고 글 붙여넣어 채우기」 → 저장 → 활동의 「공지 붙여넣기」로 같은 글을 두 번 붙여야 할 일이 나왔다.
// 여기서 붙인 글로 칸을 채우고(activity_fill, 저장 안 하는 초안), 사람이 확인해 저장하면 같은 글로 할 일도 뽑는다(task_extract).
// 사이트를 앱이 열지 않는다 — 링커리어 · 캠퍼스픽 등은 약관이 자동 접속을 막아서, 사용자가 연 페이지의 글을 복사해 붙인다(결정 2026-12-10)
import { useState } from 'react';
import { blogCall } from '../blog/useBlogJob.tsx';
import { JobProgress } from '../ui/JobProgress.tsx';
import { useJob } from '../useJob.ts';
import type { FillDraft } from './LookupPanel.tsx';

export interface QuickSeed {
  draft: FillDraft;
  text: string;
  writtenOn: string;
}

export function QuickPaste({ today, onSeed, onManual, onClose }: { today: string; onSeed: (s: QuickSeed) => void; onManual: () => void; onClose?: () => void }) {
  const [text, setText] = useState('');
  const [writtenOn, setWrittenOn] = useState(today);
  const [jobId, setJobId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { job, cancel } = useJob(
    jobId,
    (j) => {
      setJobId(null);
      const r = j.result as { status?: string; draft?: FillDraft; errors?: string[] } | null;
      if (j.phase === 'failed') return setError(`${j.error?.message ?? '실패했어요.'} ${j.error?.hint ?? ''}`);
      if (j.phase === 'cancelled') return setError('멈췄어요.');
      if (r?.status === 'failed' || !r?.draft) return setError(`공고에서 활동 칸을 채우지 못했어요. 「직접 입력」으로 넣어 주세요. ${r?.errors?.slice(0, 1).join('') ?? ''}`);
      onSeed({ draft: r.draft, text, writtenOn });
    },
    () => setJobId(null),
  );

  const start = async () => {
    setError(null);
    const r = await blogCall<{ jobId: string }>('POST', '/api/activities/lookup/fill', { sourceUrl: null, text });
    if (!r.ok) return setError(r.data.error ?? '시작하지 못했어요.');
    setJobId(r.data.jobId);
  };

  return (
    <div className="act-quick">
      <label className="act-quick-label">
        <b>공고 글을 붙여 넣으세요</b>
        <span className="muted small">링커리어 · 학교 공지 · 메일 등에서 공고를 열어 전체 선택 → 복사 → 여기에 붙여 넣기. 앱은 사이트를 직접 열지 않아요.</span>
        <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} disabled={jobId !== null} placeholder={'예) ○○ 서포터즈 3기 모집\n활동 기간: 2027.01.05 ~ 2027.03.31\n주최: ○○재단 …'} />
      </label>
      <label className="act-quick-date small">
        공고 작성일 — 「내일까지」 같은 마감을 이 날짜로 풀어요. 모르면 비우세요
        <input type="date" value={writtenOn} onChange={(e) => setWrittenOn(e.target.value)} disabled={jobId !== null} />
      </label>
      {jobId && <JobProgress job={job} title="공고에서 활동 칸 채우는 중" onCancel={() => void cancel()} />}
      {error && <p className="status error small">{error}</p>}
      <div className="actions">
        <button type="button" className="primary" disabled={jobId !== null || text.trim().length < 20} onClick={() => void start()} title="AI 1번 — 칸마다 원문 조각을 코드가 대조하고, 날짜는 코드가 원문에서 읽어요">
          이 공고로 시작
        </button>
        <button type="button" className="ghost" disabled={jobId !== null} onClick={onManual}>
          직접 입력
        </button>
        {onClose && (
          <button type="button" className="ghost" disabled={jobId !== null} onClick={onClose}>
            닫기
          </button>
        )}
      </div>
      <p className="muted small">채운 칸은 저장 전에 원문과 대조해 확인하고, 저장하면 같은 글에서 할 일 · 마감도 뽑아요(「확인 전」으로 올라와요).</p>
    </div>
  );
}
