// 홈 「오늘 올릴 것」 위 다가오는 대외활동 마감(사용자 결정 2026-11-30) — 지난 마감(완료 안 함) + D-3 안. 없으면 아무것도 그리지 않는다
import { useEffect, useState } from 'react';
import { blogCall } from '../blog/useBlogJob.tsx';
import { day, dLabel } from '../activities/activitiesShared.tsx';

interface Upcoming {
  today: string;
  dueSoonDays: number;
  items: Array<{ id: number; title: string; activity: string; deadlineOn: string; deadlineTime: string | null; daysLeft: number; checked: boolean }>;
}

export function DeadlineLine() {
  const [u, setU] = useState<Upcoming | null>(null);
  useEffect(() => {
    void blogCall<Upcoming>('GET', '/api/activities/upcoming').then((r) => r.ok && setU(r.data));
  }, []);
  if (!u || u.items.length === 0) return null;
  const first = u.items[0]!;
  return (
    <a className="card act-upcoming" href="#/activities">
      <span className="badge badge-warn">{dLabel(first.daysLeft)}</span>
      <span className="act-upcoming-text">
        <b>{first.title}</b>
        <span className="muted small">
          {' '}
          · {first.activity} · {day(first.deadlineOn)}
          {first.deadlineTime ? ` ${first.deadlineTime}` : ''}
          {!first.checked && ' · 확인 전'}
        </span>
      </span>
      {u.items.length > 1 && <span className="muted small">외 {u.items.length - 1}개</span>}
      <span className="small act-upcoming-go">대외활동 →</span>
    </a>
  );
}
