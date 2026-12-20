import { parseLocalDate } from '../lib/date';
import { formatDotDate } from '../lib/format';
import type { ISODate } from '../lib/types';

/** 把 ISODate 显示成手账里的紧凑日期，例如 2026-12-20 → 12.20。 */
export function formatDateDot(isoDate: ISODate): string {
  const date = parseLocalDate(isoDate);
  return date ? formatDotDate(date) : isoDate;
}

export function formatDateDotRange(start: ISODate, end: ISODate): string {
  return `${formatDateDot(start)} — ${formatDateDot(end)}`;
}
