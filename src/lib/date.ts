import type { ISODate } from './types';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/** monthIndex 从 0 开始（0 = 一月）。 */
export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * 把 "YYYY-MM-DD" 解析成本地时区当天零点的 Date；非法日期返回 null。
 * 不用 new Date("YYYY-MM-DD")：它按 UTC 解析，在东八区会变成前一天早上。
 */
export function parseLocalDate(value: string): Date | null {
  if (typeof value !== 'string') return null;

  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || year > 9999) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month - 1)) return null;

  const date = new Date(year, month - 1, day);
  // 某些时区在午夜切换夏令时，回读一次可确认没有进位到别的日期。
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidISODate(value: string): boolean {
  return parseLocalDate(value) !== null;
}

/** 取本地年月日拼成 ISODate；绝不用 toISOString()，那是 UTC 日期。 */
export function formatLocalDate(date: Date): ISODate {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('formatLocalDate 收到了无效的 Date。');
  }
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(now: Date = new Date()): ISODate {
  return formatLocalDate(now);
}

/**
 * 加减自然日。用本地年月日进位，跨月、跨年、闰年都交给 Date 的日期归一化，
 * 不靠“加 86400000 毫秒”，因此不会在夏令时切换日差一小时。
 */
export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function addWeeks(date: Date, amount: number): Date {
  return addDays(date, amount * 7);
}

/** 周一是一周的第一天；周日返回六天前的周一。返回值是本地零点。 */
export function startOfWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return addDays(date, -daysSinceMonday);
}

/**
 * 把本地年月日映射到 UTC 零点，只用来数“过了几个日历日”。
 * 这样两个日期之间永远按日历天计算，不受夏令时 23/25 小时影响。
 */
function calendarDayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY;
}

/** to − from 的日历天数差；to 早于 from 时为负数。 */
export function daysBetween(from: Date, to: Date): number {
  return calendarDayNumber(to) - calendarDayNumber(from);
}

/** 负数是 a 更早，正数是 a 更晚，0 是同一天。 */
export function compareDays(a: Date, b: Date): number {
  return calendarDayNumber(a) - calendarDayNumber(b);
}

/**
 * 已活满的周岁：生日当天加一岁。
 * 2 月 29 日出生者在非闰年从 3 月 1 日起算满周岁。
 */
export function getCompletedAge(birthDate: Date, today: Date): number {
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  const beforeBirthdayThisMonth =
    monthDiff === 0 && today.getDate() < birthDate.getDate();
  if (monthDiff < 0 || beforeBirthdayThisMonth) {
    age -= 1;
  }
  return age;
}
