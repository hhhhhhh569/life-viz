import { describe, expect, it } from 'vitest';
import { formatLocalDate } from './date';
import {
  getCurrentWeekIndex,
  getLifeStats,
  getWeekRange,
  getWeekStatus,
  getWeekZeroStart,
} from './life';

function local(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

describe('人生周历：起点与格子数', () => {
  it('第 0 周从出生日期所在周的周一开始', () => {
    // 2024-03-03 是周日，所在周从 2024-02-26（周一）开始。
    expect(formatLocalDate(getWeekZeroStart(local(2024, 3, 3)))).toBe('2024-02-26');
    // 周一出生时，第 0 周从当天开始。
    expect(formatLocalDate(getWeekZeroStart(local(2004, 3, 15)))).toBe('2004-03-15');
    // 周三出生时，回退到本周周一。
    expect(formatLocalDate(getWeekZeroStart(local(2004, 3, 17)))).toBe('2004-03-15');
  });

  it('总格数严格等于 lifeExpectancyYears × 52', () => {
    const today = local(2026, 12, 19);
    expect(getLifeStats({ birthDate: '2004-03-15', lifeExpectancyYears: 50 }, today).totalWeeks).toBe(2600);
    expect(getLifeStats({ birthDate: '2004-03-15', lifeExpectancyYears: 85 }, today).totalWeeks).toBe(4420);
    expect(getLifeStats({ birthDate: '2004-03-15', lifeExpectancyYears: 120 }, today).totalWeeks).toBe(6240);
  });
});

describe('当前周索引与本周范围', () => {
  it('出生当天就是第 0 周（本周），已出生 0 天、0 岁', () => {
    const stats = getLifeStats(
      { birthDate: '2004-03-15', lifeExpectancyYears: 85 },
      local(2004, 3, 15),
    );
    expect(stats.currentWeekIndex).toBe(0);
    expect(stats.currentWeekNumber).toBe(1);
    expect(formatLocalDate(stats.currentWeekStart)).toBe('2004-03-15');
    expect(formatLocalDate(stats.currentWeekEnd)).toBe('2004-03-21');
    expect(stats.completedAge).toBe(0);
    expect(stats.elapsedDays).toBe(0);
  });

  it('周日出生：出生当天属于第 0 周，但周一是出生前两天', () => {
    const stats = getLifeStats(
      { birthDate: '2024-03-03', lifeExpectancyYears: 85 },
      local(2024, 3, 3),
    );
    expect(formatLocalDate(stats.weekZeroStart)).toBe('2024-02-26');
    expect(formatLocalDate(stats.currentWeekStart)).toBe('2024-02-26');
    expect(formatLocalDate(stats.currentWeekEnd)).toBe('2024-03-03');
    expect(stats.currentWeekIndex).toBe(0);
    expect(stats.elapsedDays).toBe(0);
  });

  it('周一换周：周日仍是上一周，周一零点进入下一周', () => {
    const birth = local(2024, 2, 26); // 周一出生，第 0 周 = 2024-02-26 起
    const day = (m: number, d: number) => local(2024, m, d);
    expect(getCurrentWeekIndex(birth, day(2, 26))).toBe(0);
    expect(getCurrentWeekIndex(birth, day(3, 3))).toBe(0); // 周日 23:59 仍是第 0 周
    expect(getCurrentWeekIndex(birth, day(3, 4))).toBe(1); // 周一进入第 1 周
    expect(getCurrentWeekIndex(birth, day(3, 10))).toBe(1);
    expect(getCurrentWeekIndex(birth, day(3, 11))).toBe(2);
  });

  it('周日出生：出生当天仍是第 0 周，次日起进入第 1 周', () => {
    const birth = local(2024, 3, 3);
    expect(getCurrentWeekIndex(birth, local(2024, 3, 3))).toBe(0);
    expect(getCurrentWeekIndex(birth, local(2024, 3, 4))).toBe(1);
  });

  it('周三出生：出生当周为 0，下一个周一为 1', () => {
    const birth = local(2004, 3, 17);
    expect(getCurrentWeekIndex(birth, local(2004, 3, 17))).toBe(0);
    expect(getCurrentWeekIndex(birth, local(2004, 3, 21))).toBe(0);
    expect(getCurrentWeekIndex(birth, local(2004, 3, 22))).toBe(1);
  });

  it('跨年边界：周一开始的新一周跨到下一年的 1 月', () => {
    // 2023-12-31 是周日；出生所在周从 2023-12-25 开始。
    const weekZero = getWeekZeroStart(local(2023, 12, 31));
    expect(getWeekRange(weekZero, 0).start.getFullYear()).toBe(2023);
    expect(formatLocalDate(getWeekRange(weekZero, 0).start)).toBe('2023-12-25');
    expect(formatLocalDate(getWeekRange(weekZero, 0).end)).toBe('2023-12-31');
    expect(formatLocalDate(getWeekRange(weekZero, 1).start)).toBe('2024-01-01');
    expect(formatLocalDate(getWeekRange(weekZero, 1).end)).toBe('2024-01-07');
  });

  it('闰年 2 月 29 日所在周正确，3 月 1 日仍在同一周', () => {
    const weekZero = getWeekZeroStart(local(2024, 2, 29));
    expect(formatLocalDate(weekZero)).toBe('2024-02-26');
    expect(formatLocalDate(getWeekRange(weekZero, 0).end)).toBe('2024-03-03');
    expect(formatLocalDate(getWeekRange(weekZero, 1).start)).toBe('2024-03-04');
    expect(getCurrentWeekIndex(local(2024, 2, 29), local(2024, 3, 3))).toBe(0);
    expect(getCurrentWeekIndex(local(2024, 2, 29), local(2024, 3, 4))).toBe(1);
  });

  it('参照样例：2004-03-15 出生，到 2026-12-19 的周数与天数', () => {
    // 手算参照：第 0 周周一 = 2004-03-15；2026-12-14（周一）距它 8,309 天 = 1,187 周。
    // 2026-12-19 − 2004-03-15 = 8,314 个日历日；已活满 22 岁。
    const stats = getLifeStats(
      { birthDate: '2004-03-15', lifeExpectancyYears: 85 },
      local(2026, 12, 19),
    );
    expect(stats.weekZeroStart.getDay()).toBe(1);
    expect(stats.currentWeekIndex).toBe(1187);
    expect(stats.currentWeekNumber).toBe(1188);
    expect(formatLocalDate(stats.currentWeekStart)).toBe('2026-12-14');
    expect(formatLocalDate(stats.currentWeekEnd)).toBe('2026-12-20');
    expect(stats.completedAge).toBe(22);
    expect(stats.elapsedDays).toBe(8314);
    expect(stats.totalWeeks).toBe(4420);
  });

  it('第 1,003 周的索引从 0 开始：本周一为 2023-06-05', () => {
    const weekZero = getWeekZeroStart(local(2004, 3, 15));
    const range = getWeekRange(weekZero, 1003);
    expect(formatLocalDate(range.start)).toBe('2023-06-05');
    expect(formatLocalDate(range.end)).toBe('2023-06-11');
    // 周索引 = (第 1,004 周周一 − 第 0 周周一) ÷ 7；2023-06-05 是 1003 周之后。
    expect(getCurrentWeekIndex(local(2004, 3, 15), range.start)).toBe(1003);
    expect(getCurrentWeekIndex(local(2004, 3, 15), range.end)).toBe(1003);
  });

  it('非法出生日期会抛出 RangeError，而不是悄悄算出 NaN', () => {
    expect(() =>
      getLifeStats({ birthDate: '2023-02-29', lifeExpectancyYears: 85 }, local(2026, 12, 19)),
    ).toThrow(RangeError);
  });
});

describe('周状态与预期寿命末年边界', () => {
  it('过去、本周、未来三种状态按索引严格区分', () => {
    expect(getWeekStatus(0, 0)).toBe('current');
    expect(getWeekStatus(0, 1)).toBe('past');
    expect(getWeekStatus(1, 1)).toBe('current');
    expect(getWeekStatus(2, 1)).toBe('future');
  });

  it('恰好走到最后一格：它是本周，不是未来；前面全部已走过', () => {
    // 2000-01-03 是周一；50 年共 2,600 格，最后一格索引 2,599。
    const birthDate = '2000-01-03';
    const lastMonday = local(2049, 10, 25);
    const lastSunday = local(2049, 10, 31);

    const statsMonday = getLifeStats(
      { birthDate, lifeExpectancyYears: 50 },
      lastMonday,
    );
    expect(statsMonday.totalWeeks).toBe(2600);
    expect(statsMonday.currentWeekIndex).toBe(2599);
    expect(formatLocalDate(getWeekRange(statsMonday.weekZeroStart, 2599).start)).toBe('2049-10-25');
    expect(formatLocalDate(getWeekRange(statsMonday.weekZeroStart, 2599).end)).toBe('2049-10-31');
    expect(getWeekStatus(2599, statsMonday.currentWeekIndex)).toBe('current');
    expect(getWeekStatus(2598, statsMonday.currentWeekIndex)).toBe('past');
    expect(statsMonday.currentWeekIndex).toBeLessThan(statsMonday.totalWeeks);

    // 最后一格所在周的周日 23:59 仍然属于本周。
    const statsSunday = getLifeStats(
      { birthDate, lifeExpectancyYears: 50 },
      new Date(2049, 9, 31, 23, 59),
    );
    expect(statsSunday.currentWeekIndex).toBe(2599);
    expect(formatLocalDate(statsSunday.currentWeekEnd)).toBe(formatLocalDate(lastSunday));
    expect(statsSunday.completedAge).toBe(49);
  });

  it('越过最后一格后的周一：索引为总格数，所有格子都已是已走过', () => {
    const birthDate = '2000-01-03';
    const nextMonday = local(2049, 11, 1);
    const stats = getLifeStats(
      { birthDate, lifeExpectancyYears: 50 },
      nextMonday,
    );
    expect(stats.totalWeeks).toBe(2600);
    expect(stats.currentWeekIndex).toBe(2600);
    expect(stats.currentWeekNumber).toBe(2601);
    expect(formatLocalDate(stats.currentWeekStart)).toBe('2049-11-01');
    expect(formatLocalDate(stats.currentWeekEnd)).toBe('2049-11-07');
    // 网格仍只有 0..2599 共 2600 格：全部严格小于当前索引。
    const statuses = Array.from({ length: stats.totalWeeks }, (_, index) =>
      getWeekStatus(index, stats.currentWeekIndex),
    );
    expect(statuses.every((status) => status === 'past')).toBe(true);
    expect(statuses).toHaveLength(2600);
    expect(stats.completedAge).toBe(49);
  });
});
