import { describe, expect, it } from 'vitest';
import {
  addDays,
  addWeeks,
  compareDays,
  daysBetween,
  daysInMonth,
  formatLocalDate,
  getCompletedAge,
  getTodayISO,
  isLeapYear,
  parseLocalDate,
  startOfWeek,
} from './date';

/** 测试小工具：month 从 1 开始，返回本地零点。 */
function local(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

describe('parseLocalDate / formatLocalDate', () => {
  it('把 ISO 日历日解析为本地零点，不经过 UTC 字符串解析', () => {
    const date = parseLocalDate('2026-12-19');
    expect(date).not.toBeNull();
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(11);
    expect(date?.getDate()).toBe(19);
    expect(date?.getHours()).toBe(0);
    expect(formatLocalDate(date!)).toBe('2026-12-19');
  });

  it('格式化为本地日期，即使时间接近月底深夜也不被 UTC 改日', () => {
    expect(formatLocalDate(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31');
    expect(formatLocalDate(new Date(2024, 1, 29, 0, 0, 0))).toBe('2024-02-29');
    expect(formatLocalDate(new Date(2026, 0, 5, 8, 30))).toBe('2026-01-05');
  });

  it('getTodayISO 允许注入“今天”', () => {
    expect(getTodayISO(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(getTodayISO(new Date(2025, 0, 1, 0, 0))).toBe('2025-01-01');
  });

  it('闰年 2 月 29 日只有真实存在时才合法', () => {
    expect(parseLocalDate('2024-02-29')).not.toBeNull();
    expect(parseLocalDate('2000-02-29')).not.toBeNull();
    expect(parseLocalDate('2023-02-29')).toBeNull();
    expect(parseLocalDate('1900-02-29')).toBeNull();
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2023)).toBe(false);
    expect(daysInMonth(2024, 1)).toBe(29);
    expect(daysInMonth(2023, 1)).toBe(28);
    expect(daysInMonth(2026, 11)).toBe(31);
  });

  it.each([
    '',
    '2024-2-9',
    '2024/02/09',
    '2024-13-01',
    '2024-00-10',
    '2024-04-31',
    '2024-01-00',
    '2024-02-30',
    '0000-01-01',
    '0999-12-31',
    '2024-02-29x',
    ' 2024-02-29',
    '2024-02-29T00:00:00Z',
  ])('拒绝非法日期字符串：%j', (bad) => {
    expect(parseLocalDate(bad)).toBeNull();
  });

  it('formatLocalDate 收到无效 Date 时抛出 RangeError', () => {
    expect(() => formatLocalDate(new Date('not-a-date'))).toThrow(RangeError);
  });
});

describe('addDays / addWeeks', () => {
  it('跨月：1 月 31 日加一天到 2 月 1 日', () => {
    expect(formatLocalDate(addDays(local(2024, 1, 31), 1))).toBe('2024-02-01');
    expect(formatLocalDate(addDays(local(2026, 3, 1), -1))).toBe('2026-02-28');
  });

  it('闰年 2 月 28 日加一天是 2 月 29 日，再加一天是 3 月 1 日', () => {
    expect(formatLocalDate(addDays(local(2024, 2, 28), 1))).toBe('2024-02-29');
    expect(formatLocalDate(addDays(local(2024, 2, 28), 2))).toBe('2024-03-01');
    expect(formatLocalDate(addDays(local(2024, 2, 29), 1))).toBe('2024-03-01');
    expect(formatLocalDate(addDays(local(2023, 2, 28), 1))).toBe('2023-03-01');
  });

  it('跨年：12 月 31 日加一天到下一年 1 月 1 日，反向也正确', () => {
    expect(formatLocalDate(addDays(local(2024, 12, 31), 1))).toBe('2025-01-01');
    expect(formatLocalDate(addDays(local(2025, 1, 1), -1))).toBe('2024-12-31');
    expect(formatLocalDate(addDays(local(2024, 12, 31), 366))).toBe('2026-01-01');
  });

  it('不修改传入的 Date（纯函数）', () => {
    const base = local(2024, 2, 28);
    const result = addDays(base, 3);
    expect(formatLocalDate(base)).toBe('2024-02-28');
    expect(formatLocalDate(result)).toBe('2024-03-02');
    expect(result).not.toBe(base);
  });

  it('addWeeks 以 7 个日历日进位', () => {
    expect(formatLocalDate(addWeeks(local(2024, 2, 26), 1))).toBe('2024-03-04');
    expect(formatLocalDate(addWeeks(local(2024, 2, 26), 52))).toBe('2025-02-24');
  });
});

describe('startOfWeek：周一是一周的开始', () => {
  it('周一到周日都属于同一个周一开始的周', () => {
    const monday = local(2024, 1, 1);
    for (let offset = 0; offset < 7; offset += 1) {
      const date = addDays(monday, offset);
      expect(formatLocalDate(startOfWeek(date))).toBe('2024-01-01');
    }
  });

  it('周一返回自己，周日返回六天前', () => {
    expect(formatLocalDate(startOfWeek(local(2026, 12, 21)))).toBe('2026-12-21');
    expect(formatLocalDate(startOfWeek(local(2026, 12, 27)))).toBe('2026-12-21');
    expect(formatLocalDate(startOfWeek(local(2026, 12, 19)))).toBe('2026-12-14');
  });

  it('跨月、跨年时返回上一个月的周一', () => {
    expect(formatLocalDate(startOfWeek(local(2024, 3, 3)))).toBe('2024-02-26');
    expect(formatLocalDate(startOfWeek(local(2026, 1, 1)))).toBe('2025-12-29');
    expect(formatLocalDate(startOfWeek(local(2024, 1, 7)))).toBe('2024-01-01');
  });

  it('返回值归一化为本地零点', () => {
    const result = startOfWeek(new Date(2026, 11, 19, 23, 45, 12));
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
  });
});

describe('daysBetween / compareDays', () => {
  it('同一天为 0，方向相反符号相反', () => {
    expect(daysBetween(local(2026, 12, 19), local(2026, 12, 19))).toBe(0);
    expect(daysBetween(local(2026, 12, 19), local(2026, 12, 20))).toBe(1);
    expect(daysBetween(local(2026, 12, 20), local(2026, 12, 19))).toBe(-1);
  });

  it('跨月、跨年、闰年按日历天数计算', () => {
    expect(daysBetween(local(2024, 2, 28), local(2024, 3, 1))).toBe(2);
    expect(daysBetween(local(2023, 2, 28), local(2023, 3, 1))).toBe(1);
    expect(daysBetween(local(2024, 2, 29), local(2024, 3, 1))).toBe(1);
    expect(daysBetween(local(2024, 1, 1), local(2025, 1, 1))).toBe(366);
    expect(daysBetween(local(2025, 1, 1), local(2026, 1, 1))).toBe(365);
    expect(daysBetween(local(2000, 1, 1), local(2000, 12, 31))).toBe(365);
    expect(daysBetween(local(2023, 12, 31), local(2024, 1, 1))).toBe(1);
  });

  it('忽略当天的时分秒，只比较日历日', () => {
    const early = new Date(2024, 2, 9, 0, 5);
    const late = new Date(2024, 2, 10, 23, 55);
    expect(daysBetween(early, late)).toBe(1);
    expect(daysBetween(late, early)).toBe(-1);
  });

  it('compareDays 给出正确顺序', () => {
    expect(compareDays(local(2024, 1, 1), local(2024, 1, 2))).toBeLessThan(0);
    expect(compareDays(local(2024, 1, 2), local(2024, 1, 1))).toBeGreaterThan(0);
    expect(compareDays(local(2024, 1, 1), local(2024, 1, 1))).toBe(0);
  });
});

describe('getCompletedAge：按真实生日计算周岁', () => {
  it('出生当天为 0 岁，生日前一天还不满，生日当天加一岁', () => {
    const birth = local(2007, 9, 1);
    expect(getCompletedAge(birth, local(2007, 9, 1))).toBe(0);
    expect(getCompletedAge(birth, local(2026, 8, 31))).toBe(18);
    expect(getCompletedAge(birth, local(2026, 9, 1))).toBe(19);
    expect(getCompletedAge(birth, local(2026, 9, 2))).toBe(19);
    expect(getCompletedAge(birth, local(2027, 3, 1))).toBe(19);
    expect(getCompletedAge(birth, local(2027, 9, 1))).toBe(20);
  });

  it('2 月 29 日出生者在非闰年从 3 月 1 日满周岁', () => {
    const birth = local(2000, 2, 29);
    expect(getCompletedAge(birth, local(2000, 2, 29))).toBe(0);
    expect(getCompletedAge(birth, local(2001, 2, 28))).toBe(0);
    expect(getCompletedAge(birth, local(2001, 3, 1))).toBe(1);
    expect(getCompletedAge(birth, local(2004, 2, 29))).toBe(4);
    expect(getCompletedAge(birth, local(2005, 2, 28))).toBe(4);
    expect(getCompletedAge(birth, local(2005, 3, 1))).toBe(5);
  });
});
