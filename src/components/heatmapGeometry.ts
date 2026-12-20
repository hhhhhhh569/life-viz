import { parseLocalDate } from '../lib/date';
import type { HeatmapDay, HeatmapSeries } from '../lib/insights';

/** 年度像素图的几何常量：viewBox 使用逻辑像素，渲染时再按宽度等比缩放。 */
export const CELL_SIZE = 12;
export const CELL_GAP = 3;
export const CELL_STEP = CELL_SIZE + CELL_GAP;
export const PAD_LEFT = 34;
export const PAD_TOP = 24;
export const PAD_RIGHT = 10;
export const PAD_BOTTOM = 8;
export const VIEW_HEIGHT = PAD_TOP + 7 * CELL_STEP - CELL_GAP + PAD_BOTTOM;
const TOOLTIP_HALF_WIDTH = 112;

export const WEEKDAY_LABELS = [
  { row: 0, label: '周一' },
  { row: 2, label: '周三' },
  { row: 4, label: '周五' },
  { row: 6, label: '周日' },
] as const;

export interface MonthLabel {
  col: number;
  label: string;
}

export function getViewWidth(weekCount: number): number {
  return PAD_LEFT + weekCount * CELL_STEP - CELL_GAP + PAD_RIGHT;
}

/** 第 index 天（从最早一天 0 开始）在“周一=第 0 行”的网格里的列与行。 */
export function getCellPosition(series: HeatmapSeries, index: number) {
  const slot = series.leadingBlankDays + index;
  return { col: Math.floor(slot / 7), row: slot % 7 };
}

/** 在每列（一周）第一次跨入新月份时标上“X月”，避开最左边只有一个月的残周。 */
export function getMonthLabels(series: HeatmapSeries): MonthLabel[] {
  const firstDayByColumn = new Map<number, HeatmapDay>();
  series.days.forEach((day, index) => {
    const { col } = getCellPosition(series, index);
    if (!firstDayByColumn.has(col)) firstDayByColumn.set(col, day);
  });

  const labels: MonthLabel[] = [];
  let previousMonth = -1;
  for (let col = 0; col < series.weekCount; col += 1) {
    const day = firstDayByColumn.get(col);
    if (!day) continue;
    const date = parseLocalDate(day.date);
    if (!date) continue;
    const month = date.getMonth();
    if (month !== previousMonth) {
      labels.push({ col, label: `${month + 1}月` });
      previousMonth = month;
    }
  }
  if (labels.length > 1 && labels[1].col - labels[0].col < 3) {
    labels.shift();
  }
  return labels;
}

/**
 * 计算 tooltip 在可视区域里的横向位置：
 * viewBox 等比缩放到实际画布宽度，再减去小屏内部横向滚动量，最后夹在安全边距内。
 */
export function getTooltipLeft(
  series: HeatmapSeries,
  index: number,
  viewWidth: number,
  canvasWidth: number,
  stageWidth: number,
  scrollLeft: number,
): number {
  const { col } = getCellPosition(series, index);
  const cellCenter = PAD_LEFT + col * CELL_STEP + CELL_SIZE / 2;
  const centerInStage = (cellCenter / viewWidth) * canvasWidth - scrollLeft;
  const half = Math.min(TOOLTIP_HALF_WIDTH, stageWidth / 2);
  return Math.min(Math.max(centerInStage, half), Math.max(half, stageWidth - half));
}
