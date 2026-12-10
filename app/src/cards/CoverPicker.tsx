// 표지 고르기 — 표지 제목 후보(고정 틀로 그린 PNG)를 누르면 그 표지로 본문 카드를 만든다.
// 하나를 고른 뒤에는 고른 것만 작게 남기고 나머지는 접는다(후보 고르기 = 고른 것으로 접기 · 결정 2026-12-09) — 결과가 화면 아래로 밀리지 않게
import { useState } from 'react';
import { Icon } from '../ui/Icon.tsx';
import { SecHead, Tag, TimeTag } from '../ui/kit.tsx';
import { plain, type CoversResult } from './makeTypes.ts';

export function CoverPicker({ covers, bodyRunning, chosen, onChoose }: { covers: CoversResult; bodyRunning: boolean; chosen: number | null; onChoose: (index: number) => void }) {
  const [open, setOpen] = useState(false);
  const pick = chosen === null ? null : covers.candidates.find((c) => c.index === chosen);
  if (pick && !open) {
    const others = covers.candidates.length - 1;
    return (
      <section className="card">
        <div className="cover-chosen">
          <img src={pick.png} alt="" />
          <div>
            <span className="eyebrow">고른 표지</span>
            <b>{plain(pick.headline)}</b>
          </div>
          {others > 0 && (
            <button type="button" className="small ghost" disabled={bodyRunning} onClick={() => setOpen(true)}>
              다른 표지 {others}개 보기 <Icon name="chevron-down" size={14} />
            </button>
          )}
        </div>
      </section>
    );
  }
  return (
    <section className="card">
      <SecHead icon="image" title="표지 고르기">
        <TimeTag time="1~2분" hint="다시 쓰기가 겹치면 5분 넘게 걸리기도 해요" />
        <Tag icon="sparkles" hint={`AI ${covers.calls}번 · 다시 쓴 것 ${covers.rewrites}번`}>AI {covers.calls}번</Tag>
        {covers.dropped.length > 0 && <Tag tone="warn" hint="규칙에 걸려 뺀 후보">뺀 후보 {covers.dropped.length}</Tag>}
      </SecHead>
      <p className="muted small">{pick ? '다른 표지를 누르면 그 표지로 본문 카드를 다시 만들어요 — 지금 세트는 「만든 세트」에 남아요' : '표지를 누르면 그 표지로 본문 카드를 만들어요'}</p>
      <div className="frames">
        {covers.candidates.map((c) => (
          <figure key={c.index} className="frame">
            {/* 단추 이름이 비어 화면 읽기 · 자동화가 표지를 고르지 못했고, 그림 설명에 강조 표시(**)가 그대로 보였다(사용자 시뮬레이션 2026-11-09) */}
            <button type="button" className={`pick-cover${c.index === chosen ? ' on' : ''}`} disabled={bodyRunning} aria-label={`표지 「${plain(c.headline)}」로 본문 만들기`} onClick={() => (setOpen(false), onChoose(c.index))}>
              <img src={c.png} alt="" />
            </button>
            <figcaption className="small">{plain(c.headline)}</figcaption>
          </figure>
        ))}
      </div>
      {covers.dropped.length > 0 && (
        <details className="small muted">
          <summary>뺀 후보 {covers.dropped.length}개</summary>
          <ul>
            {covers.dropped.map((d, i) => (
              <li key={i}>
                <strong>{d.headline}</strong>
                {d.sub && <span className="muted"> / 부제: {d.sub}</span>} — {d.reasons.join(' / ')}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
