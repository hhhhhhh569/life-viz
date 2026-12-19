import { describe, expect, it } from 'vitest';
import {
  formatChineseDate,
  formatChineseRange,
  formatDotDate,
  formatMonthDay,
  formatNumber,
  formatWeekdayLong,
  formatWeekdayShort,
} from './format';

describe('展示用格式化函数', () => {
  const saturday = new Date(2026, 11, 19);
  const sunday = new Date(2026, 11, 20);

  it('中文日期、月日与紧凑点分隔日期', () => {
    expect(formatChineseDate(saturday)).toBe('2026 年 12 月 19 日');
    expect(formatMonthDay(saturday)).toBe('12 月 19 日');
    expect(formatDotDate(new Date(2026, 2, 5))).toBe('03.05');
  });

  it('星期名称', () => {
    expect(formatWeekdayShort(saturday)).toBe('周六');
    expect(formatWeekdayLong(saturday)).toBe('星期六');
    expect(formatWeekdayLong(sunday)).toBe('星期日');
  });

  it('日期范围与千分位数字', () => {
    expect(formatChineseRange(saturday, sunday)).toBe(
      '2026 年 12 月 19 日 — 2026 年 12 月 20 日',
    );
    expect(formatNumber(1234)).toBe('1,234');
    expect(formatNumber(1234567)).toBe('1,234,567');
  });
});
