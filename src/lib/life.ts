import { WEEKS_PER_YEAR } from '../constants';
import {
  addDays,
  daysBetween,
  getCompletedAge,
  parseLocalDate,
  startOfWeek,
} from './date';
import type { Settings } from './types';

export type WeekStatus = 'past' | 'current' | 'future';

export interface WeekRange {
  /** 周一 */
  start: Date;
  /** 周日 */
  end: Date;
}

export interface LifeStats {
  birthDate: Date;
  weekZeroStart: Date;
  totalWeeks: number;
  /** 从 0 开始：已经完整走完的周数，也是本周格子的索引。 */
  currentWeekIndex: number;
  /** 从 1 开始的人话序号：currentWeekIndex + 1。 */
  currentWeekNumber: number;
  /** 已活满的周岁。 */
  completedAge: number;
  /** 今天 − 出生日期的日历天数差；出生当天为 0。 */
  elapsedDays: number;
  currentWeekStart: Date;
  currentWeekEnd: Date;
}

/** 第 0 周的周一 = 出生日期所在周的周一。 */
export function getWeekZeroStart(birthDate: Date): Date {
  return startOfWeek(birthDate);
}

/** 某一周的周一。weekZeroStart 必须是第 0 周的周一。 */
export function getWeekStart(weekZeroStart: Date, weekIndex: number): Date {
  return addDays(weekZeroStart, weekIndex * 7);
}

/** 某一周的周一到周日。 */
export function getWeekRange(weekZeroStart: Date, weekIndex: number): WeekRange {
  const start = getWeekStart(weekZeroStart, weekIndex);
  return { start, end: addDays(start, 6) };
}

/**
 * 当前周索引 = (本周周一 − 第 0 周周一) 的日历天数 ÷ 7。
 * 两个日期都是周一，所以差值一定是 7 的整数倍。
 */
export function getCurrentWeekIndex(birthDate: Date, today: Date): number {
  const weekZeroMonday = getWeekZeroStart(birthDate);
  const currentMonday = startOfWeek(today);
  return Math.round(daysBetween(weekZeroMonday, currentMonday) / 7);
}

export function getWeekStatus(
  weekIndex: number,
  currentWeekIndex: number,
): WeekStatus {
  if (weekIndex < currentWeekIndex) return 'past';
  if (weekIndex === currentWeekIndex) return 'current';
  return 'future';
}

export function getLifeStats(
  settings: Pick<Settings, 'birthDate' | 'lifeExpectancyYears'>,
  today: Date,
): LifeStats {
  const birthDate = parseLocalDate(settings.birthDate);
  if (!birthDate) {
    throw new RangeError(`出生日期不合法：${settings.birthDate}`);
  }

  const weekZeroStart = getWeekZeroStart(birthDate);
  const currentWeekIndex = getCurrentWeekIndex(birthDate, today);
  const totalWeeks = settings.lifeExpectancyYears * WEEKS_PER_YEAR;
  const currentWeek = getWeekRange(weekZeroStart, currentWeekIndex);

  return {
    birthDate,
    weekZeroStart,
    totalWeeks,
    currentWeekIndex,
    currentWeekNumber: currentWeekIndex + 1,
    completedAge: getCompletedAge(birthDate, today),
    elapsedDays: daysBetween(birthDate, today),
    currentWeekStart: currentWeek.start,
    currentWeekEnd: currentWeek.end,
  };
}
