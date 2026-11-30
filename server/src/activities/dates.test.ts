// 마감 날짜는 인용 안의 글자에서만 — AI 가 계산한 날짜를 믿지 않는다(결정 2026-11-30)
import { describe, expect, it } from 'vitest';
import { deadlineFrom, periodFrom, weekdayMismatch } from './dates.ts';

const T = '2026-11-30';

describe('마감 날짜 읽기', () => {
  it('숫자 날짜 여러 모양', () => {
    expect(deadlineFrom('2026-12-05 23:59 까지 제출', null, T)).toEqual({ date: '2026-12-05', time: '23:59', how: 'absolute' });
    expect(deadlineFrom('2026.12.5 마감', null, T)?.date).toBe('2026-12-05');
    expect(deadlineFrom('2026년 12월 5일 오후 6시', null, T)).toEqual({ date: '2026-12-05', time: '18:00', how: 'absolute' });
    expect(deadlineFrom('12월 5일(금)까지', null, T)?.date).toBe('2026-12-05');
    expect(deadlineFrom('제출: 12/5(금) 18:00', null, T)).toEqual({ date: '2026-12-05', time: '18:00', how: 'absolute' });
    expect(deadlineFrom('１２월 ５일 자정까지', null, T)).toEqual({ date: '2026-12-05', time: '23:59', how: 'absolute' });
  });
  it('월.일 은 요일 · 「까지」가 붙을 때만 — 「1.2 버전」 은 날짜가 아니다', () => {
    expect(deadlineFrom('모아 1.2 버전을 써 보세요', null, T)).toBeNull();
    expect(deadlineFrom('12.5까지 올려 주세요', null, T)?.date).toBe('2026-12-05');
  });
  it('연도가 없으면 기준일 해 — 31일 넘게 앞이면 다음 해', () => {
    expect(deadlineFrom('1월 10일까지', '2026-12-20', T)?.date).toBe('2027-01-10');
    expect(deadlineFrom('11월 25일까지', '2026-11-30', T)?.date).toBe('2026-11-25'); // 지난 마감도 그대로(「지난 마감」으로 보인다)
  });
  it('없는 날짜는 null', () => {
    expect(deadlineFrom('2월 30일까지', null, T)).toBeNull();
  });
  it('상대 날짜는 작성일이 있을 때만 코드가 계산', () => {
    expect(deadlineFrom('내일 오후 3시까지', null, T)).toBeNull();
    expect(deadlineFrom('내일 오후 3시까지', '2026-11-30', T)).toEqual({ date: '2026-12-01', time: '15:00', how: 'relative' });
    expect(deadlineFrom('모레까지', '2026-11-30', T)?.date).toBe('2026-12-02');
    expect(deadlineFrom('공지 후 7일 뒤까지', '2026-11-30', T)?.date).toBe('2026-12-07');
    // 2026-11-30 은 월요일 — 이번 주 금요일 12-04, 다음 주 수요일 12-09
    expect(deadlineFrom('이번 주 금요일까지', '2026-11-30', T)?.date).toBe('2026-12-04');
    expect(deadlineFrom('다음 주 수요일 6시 반', '2026-11-30', T)).toEqual({ date: '2026-12-09', time: '06:30', how: 'relative' });
  });
  it('날짜가 없는 인용(「마감 전까지」 · 「추후 공지」)은 null — 마감 확인 필요', () => {
    expect(deadlineFrom('마감은 추후 공지', '2026-11-30', T)).toBeNull();
    expect(deadlineFrom(null, '2026-11-30', T)).toBeNull();
  });
});

describe('요일 대조', () => {
  it('원문 요일과 날짜 요일이 다르면 알린다 — 2026-12-05 는 토요일', () => {
    expect(weekdayMismatch('12월 5일(금) 23:59까지', '2026-12-05')).toEqual({ written: '금', actual: '토' });
    expect(weekdayMismatch('12월 4일(금)까지', '2026-12-04')).toBeNull();
    expect(weekdayMismatch('12월 5일 토요일까지', '2026-12-05')).toBeNull();
    expect(weekdayMismatch('12월 5일까지', '2026-12-05')).toBeNull();
  });
});

describe('활동 기간 읽기', () => {
  it('시작 ~ 끝, 연도 없는 끝은 다음 해로', () => {
    expect(periodFrom('활동 기간: 2026.12.01 ~ 2027.02.28', T)).toEqual({ start: '2026-12-01', end: '2027-02-28' });
    expect(periodFrom('활동기간 2026. 12. 1.(화) ~ 2027. 2. 28.(일)', T)).toEqual({ start: '2026-12-01', end: '2027-02-28' });
    expect(periodFrom('12월 1일 ~ 2월 28일', T)).toEqual({ start: '2026-12-01', end: '2027-02-28' });
    expect(periodFrom('2026.12.01 ~ 02.28', T)).toEqual({ start: '2026-12-01', end: '2027-02-28' });
    expect(periodFrom('12월 1일부터', T)).toEqual({ start: '2026-12-01', end: null });
    expect(periodFrom('활동 기간: 3개월', T)).toBeNull();
    expect(periodFrom('모아 1.5 버전 체험', T)).toBeNull();
  });
});
