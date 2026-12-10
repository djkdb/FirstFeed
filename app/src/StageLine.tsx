// 대기 중에 지금 단계를 한 줄로 (결정 2026-10-24). 서버가 단계를 아직 모르면(루프 밖 · 시작 직후) 아무것도 보이지 않는다
// startedAt 을 주면 실제로 지난 시간을 끝에 붙인다(2026-12-10) — 남은 시간은 짐작하지 않는다. 몇 번째 호출인지는 「작업 기록」에만
import { stageText, type Stage } from './jobStage.ts';
import { elapsedText, useNow } from './ui/JobProgress.tsx';

export function StageLine({ stage, startedAt }: { stage: Stage | null | undefined; startedAt?: string | null }) {
  const now = useNow(!!stage && !!startedAt);
  const t = stageText(stage);
  if (!t) return null;
  const elapsed = elapsedText(startedAt, now);
  return (
    <div className="stage" role="status" aria-live="polite">
      <span className="stage-dot" aria-hidden="true" />
      <span>{t.text.replace(/ \(\d+번째 AI 호출\)/, '')}</span>
      {elapsed && elapsed !== '0초' && <span className="stage-time">{elapsed}째</span>}
      {t.reasons.length > 0 && (
        <ul className="stage-reasons">
          {t.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
