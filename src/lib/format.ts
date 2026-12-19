const WEEKDAY_SHORT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const WEEKDAY_LONG = [
  '星期日',
  '星期一',
  '星期二',
  '星期三',
  '星期四',
  '星期五',
  '星期六',
];

const numberFormatter = new Intl.NumberFormat('zh-CN');

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatWeekdayShort(date: Date): string {
  return WEEKDAY_SHORT[date.getDay()];
}

export function formatWeekdayLong(date: Date): string {
  return WEEKDAY_LONG[date.getDay()];
}

/** 例：2026 年 12 月 19 日 */
export function formatChineseDate(date: Date): string {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

/** 例：12 月 19 日 */
export function formatMonthDay(date: Date): string {
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

/** 例：12.14 —— 用于本周小卡的紧凑排版 */
export function formatDotDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}.${day}`;
}

/** 例：2026 年 12 月 14 日 — 2026 年 12 月 20 日 */
export function formatChineseRange(start: Date, end: Date): string {
  return `${formatChineseDate(start)} — ${formatChineseDate(end)}`;
}
