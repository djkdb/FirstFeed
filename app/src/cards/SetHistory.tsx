// 만든 세트 목록 — 「보기」를 누르면 그 세트를 연다
import type { InferResponseType } from 'hono/client';
import type { api } from '../api.ts';
import { localTime } from '../time.ts';
import { PremadeBadge } from '../premade.tsx';
import { SecHead, Tag } from '../ui/kit.tsx';

type Sets = InferResponseType<typeof api.api.cards.$get>['sets'];

export function SetHistory({ sets, onView }: { sets: Sets; onView: (id: number) => void }) {
  return (
    <section className="card history">
      <SecHead icon="gallery-vertical-end" title="만든 세트">
        <Tag tone="accent">{sets.length}세트</Tag>
      </SecHead>
      {/* 글 줄 대신 표지 그림으로 — 어떤 세트인지 그림으로 알아본다(사용자 「세트도 표지로 표시」 2026-12-09) */}
      <ul className="set-grid">
        {sets.map((s) => (
          <li key={s.id}>
            <button type="button" className="set-tile" onClick={() => onView(s.id)} title={`#${s.id} 열기`}>
              <img src={`/api/cards/sets/${s.id}/png/01-cover.png`} alt="" loading="lazy" />
              <span className="set-tile-title">{s.cover.replace(/\*\*/g, '').replace(/\n/g, ' ')}</span>
              <span className="tags">
                {/* 「3장」만 쓰면 표지 · 마무리를 더한 올릴 장수(5장)와 헷갈려서 본문이라고 밝힌다 */}
                <Tag icon="file-text" hint="표지 · 마무리는 빼고 센 본문 카드 수">본문 {s.bodyCount}장</Tag>
                <Tag icon="clock" hint={localTime(s.createdAt)}>
                  {localTime(s.createdAt).slice(5, 10).replace('-', '.')}
                </Tag>
                <PremadeBadge createdAt={s.createdAt} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
