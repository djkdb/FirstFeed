// 긴 AI 작업 대기 표시 — 끝난 단계 목록 · 지금 단계 · 실제로 지난 시간 · 멈추기 (2026-12-10 UI 조사: Cloudscape · Perplexity · NN/g)
// 남은 시간 · 퍼센트는 짐작하지 않는다(결정 2026-10-24). 보이는 것은 서버가 알려 준 실제 호출(ai_runs)과 지금 단계뿐이고,
// 모델 이름 · 형식 오류 같은 만드는 사람 말은 화면에 두지 않는다 — 자세한 기록은 「작업 기록」에 있다
import { useEffect, useState } from 'react';
import type { JobView } from '../useJob.ts';
import { stageText } from '../jobStage.ts';
import { Icon } from './Icon.tsx';

/** 끝난 호출 한 줄의 이름 — 사람 말로 */
const RUN_NAME: Record<string, string> = { generate: '초안 쓰기', rewrite: '고쳐 쓰기', json_retry: '답을 다시 받기', review: '다른 눈으로 다시 읽기' };

/** 통과하지 못한 호출 — 왜 한 번 더 했는지(server/src/ai/loop.ts RunStatus) */
const NOT_OK: Record<string, string> = { rule_error: '규칙에 걸려 고쳐 써요', invalid_json: '답 모양이 맞지 않아 다시', schema_error: '답 모양이 맞지 않아 다시', timeout: '너무 오래 걸려 멈춤', failed: '실패', blocked: '막힘' };

/** 「38초째」 · 「1분 12초째」 — 1초마다 다시 센다 */
export function elapsedText(fromIso: string | null | undefined, now: number): string | null {
  if (!fromIso) return null;
  const s = Math.max(0, Math.floor((now - Date.parse(fromIso)) / 1000));
  if (!Number.isFinite(s)) return null;
  return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분 ${s % 60}초`;
}

export function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

const secs = (ms: number | null) => (ms == null ? null : ms < 1000 ? '1초 안' : `${Math.round(ms / 1000)}초`);

export function JobProgress({ job, title, onCancel }: { job: JobView | null; title: string; onCancel?: () => void }) {
  const running = !job || job.phase === 'running';
  const now = useNow(running);
  const elapsed = elapsedText(job?.startedAt, now);
  const stage = stageText(job?.stage);
  const runs = (job?.runs ?? []).filter((r) => r.status !== 'cancelled');
  return (
    <div className="jobp" role="status" aria-live="polite">
      <div className="jobp-head">
        <span className="jobp-spin" aria-hidden="true" />
        <b>{title}</b>
        {/* 1초 안 끝나는 작업에 숫자가 깜빡이지 않게 1초부터 */}
        {elapsed && elapsed !== '0초' && (
          <span className="jobp-time" title="이 작업을 시작한 뒤 지난 시간(남은 시간은 짐작하지 않아요)">
            {elapsed}째
          </span>
        )}
        {onCancel && (
          <button type="button" className="small" onClick={onCancel} title="멈추면 만들던 건 저장하지 않아요">
            멈추기
          </button>
        )}
      </div>
      {(runs.length > 0 || stage) && (
        <ol className="jobp-steps">
          {runs.map((r) => (
            <li key={r.attempt} className={r.status === 'ok' ? 'done' : 'redo'}>
              <Icon name={r.status === 'ok' ? 'check' : 'rotate-ccw'} size={14} />
              <span>{RUN_NAME[r.kind] ?? '한 번 더 부르기'}</span>
              {r.status !== 'ok' && <span className="jobp-why">{NOT_OK[r.status] ?? '한 번 더'}</span>}
              <span className="jobp-t">{secs(r.duration_ms)}</span>
            </li>
          ))}
          {stage && (
            <li className="now">
              <span className="jobp-dot" aria-hidden="true" />
              <span>{stage.text.replace(/ \(\d+번째 AI 호출\)/, '')}</span>
              {stage.reasons.length > 0 && (
                <ul className="jobp-reasons">
                  {stage.reasons.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              )}
            </li>
          )}
        </ol>
      )}
    </div>
  );
}
