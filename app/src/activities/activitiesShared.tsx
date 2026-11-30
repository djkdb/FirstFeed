// 대외활동 화면이 같이 쓰는 응답 모양 · 표시 도우미 — ActivitiesPage · TaskRow · ActivityForm 이 쓴다
import type { InferResponseType } from 'hono/client';
import type { api } from '../api.ts';

export type View = InferResponseType<typeof api.api.activities.$get, 200>;
export type Activity = View['activities'][number];
export type DashTask = View['tasks'][number];
export type Bucket = DashTask['bucket'];
export type Role = NonNullable<Activity['color']>;
export type Colors = Partial<Record<Role, string>>;
export type Act = (method: string, url: string, body?: unknown, done?: string) => Promise<true | undefined>;

export const BUCKET_LABEL: Record<Bucket, string> = {
  overdue: '지난 마감',
  today: '오늘',
  thisWeek: '이번 주',
  nextWeek: '다음 주',
  later: '나중',
  unknown: '마감 확인 필요',
  done: '완료',
};
export const BUCKET_ORDER: Bucket[] = ['overdue', 'today', 'thisWeek', 'nextWeek', 'later', 'unknown', 'done'];

export const ROLES: Array<{ id: Role; label: string }> = [
  { id: 'primary', label: '주색' },
  { id: 'secondary', label: '보조색' },
  { id: 'accent', label: '강조색' },
  { id: 'text', label: '글자색' },
  { id: 'background', label: '바탕색' },
];

/** 'YYYY-MM-DD' → 「12월 5일 (금)」 */
export const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
export const dLabel = (n: number) => (n === 0 ? 'D-day' : n > 0 ? `D-${n}` : `${-n}일 지남`);

/** 활동 색 점 — 팔레트 칸 색(브랜드 색만 쓴다, 결정 2026-11-30). 색을 안 골랐거나 팔레트가 없으면 빈 점. 이름표를 늘 같이 쓴다 */
export function Dot({ role, colors }: { role: Role | null; colors: Colors }) {
  const c = role ? colors[role] : undefined;
  return <span className={`act-dot${c ? '' : ' empty'}`} style={c ? { background: c } : undefined} aria-hidden="true" />;
}
