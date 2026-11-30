// 대외활동 대시보드 값(FR-OP-5 · 결정 2026-11-30). 묶음 · D-3 강조 · 마감 몰린 주는 코드가 날짜로 센다(AI 없음)
import { getSetting } from '../config.ts';
import type { Db } from '../db/index.ts';
import { daysBetween, mondayOf, weekdayMismatch } from './dates.ts';
import { listActivities, listNotices, listTasks, type Activity, type Notice, type Task } from './store.ts';

/** 지난 마감(완료 안 함) · 오늘 · 이번 주(월~일, 오늘 뒤) · 다음 주 · 나중 · 마감 확인 필요 · 완료 */
export type Bucket = 'overdue' | 'today' | 'thisWeek' | 'nextWeek' | 'later' | 'unknown' | 'done';
export const BUCKETS: Bucket[] = ['overdue', 'today', 'thisWeek', 'nextWeek', 'later', 'unknown', 'done'];

export interface DashTask extends Task {
  bucket: Bucket;
  /** 오늘부터 마감까지 날 수(지났으면 음수) — 마감을 모르면 null */
  daysLeft: number | null;
  /** D-N 안(오늘 포함) 이고 완료 안 함 */
  dueSoon: boolean;
  /** 원문에 적힌 요일과 읽은 날짜의 요일이 다름(코드가 읽은 날짜만 — 사용자가 넣은 날짜는 보지 않는다) */
  weekdayMismatch: { written: string; actual: string } | null;
}

export interface ActivitiesView {
  today: string;
  dueSoonDays: number;
  crowdedWeek: number;
  activities: Activity[];
  notices: Notice[];
  tasks: DashTask[];
  /** 완료 안 한 할 일의 마감이 crowdedWeek 개 이상 몰린 주(월요일 날짜) */
  crowdedWeeks: Array<{ weekStart: string; count: number }>;
}

export function bucketOf(t: Task, today: string): { bucket: Bucket; daysLeft: number | null } {
  const daysLeft = t.deadlineOn ? daysBetween(today, t.deadlineOn) : null;
  if (t.doneAt) return { bucket: 'done', daysLeft };
  if (daysLeft === null) return { bucket: 'unknown', daysLeft };
  if (daysLeft < 0) return { bucket: 'overdue', daysLeft };
  if (daysLeft === 0) return { bucket: 'today', daysLeft };
  const weeks = daysBetween(mondayOf(today), mondayOf(t.deadlineOn!)) / 7;
  return { bucket: weeks === 0 ? 'thisWeek' : weeks === 1 ? 'nextWeek' : 'later', daysLeft };
}

/** 마감순(모르는 마감은 뒤, 같은 날은 시각 · 넣은 순서) */
function byDeadline(a: Task, b: Task): number {
  if (a.deadlineOn !== b.deadlineOn) return a.deadlineOn === null ? 1 : b.deadlineOn === null ? -1 : a.deadlineOn < b.deadlineOn ? -1 : 1;
  if (a.deadlineTime !== b.deadlineTime) return a.deadlineTime === null ? 1 : b.deadlineTime === null ? -1 : a.deadlineTime < b.deadlineTime ? -1 : 1;
  return a.id - b.id;
}

export function activitiesView(db: Db, brandId: number, today: string): ActivitiesView {
  const dueSoonDays = getSetting(db, 'activities.dueSoonDays');
  const crowdedWeek = getSetting(db, 'activities.crowdedWeek');
  const tasks = listTasks(db, brandId)
    .sort(byDeadline)
    .map((t): DashTask => {
      const b = bucketOf(t, today);
      return {
        ...t,
        ...b,
        dueSoon: b.bucket !== 'done' && b.daysLeft !== null && b.daysLeft >= 0 && b.daysLeft <= dueSoonDays,
        weekdayMismatch: t.deadlineHow === 'absolute' ? weekdayMismatch(t.deadlineQuote, t.deadlineOn) : null,
      };
    });
  const perWeek = new Map<string, number>();
  for (const t of tasks) if (t.bucket !== 'done' && t.bucket !== 'overdue' && t.deadlineOn) perWeek.set(mondayOf(t.deadlineOn), (perWeek.get(mondayOf(t.deadlineOn)) ?? 0) + 1);
  const crowdedWeeks = [...perWeek].filter(([, n]) => n >= crowdedWeek).map(([weekStart, count]) => ({ weekStart, count })).sort((a, b) => (a.weekStart < b.weekStart ? -1 : 1));
  return { today, dueSoonDays, crowdedWeek, activities: listActivities(db, brandId), notices: listNotices(db, brandId), tasks, crowdedWeeks };
}

/** 홈 「다가오는 마감」 한 줄 — 지난 마감(완료 안 함) + D-N 안. 마감순 */
export function upcomingDeadlines(db: Db, brandId: number, today: string): Array<{ id: number; title: string; activity: string; deadlineOn: string; deadlineTime: string | null; daysLeft: number; checked: boolean }> {
  const names = new Map(listActivities(db, brandId).map((a) => [a.id, a.name]));
  return activitiesView(db, brandId, today)
    .tasks.filter((t) => t.bucket === 'overdue' || t.dueSoon)
    .map((t) => ({ id: t.id, title: t.title, activity: names.get(t.activityId) ?? '', deadlineOn: t.deadlineOn!, deadlineTime: t.deadlineTime, daysLeft: t.daysLeft!, checked: t.checkedAt !== null }));
}
