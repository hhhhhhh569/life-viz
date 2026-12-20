import { parseLocalDate } from '../lib/date';
import {
  formatChineseDate,
  formatWeekdayShort,
} from '../lib/format';
import type { HeatmapDay, HeatmapMetric } from '../lib/insights';
import { describeHeatmapValue } from './heatmapMeta';

interface HeatmapTooltipDockProps {
  metric: HeatmapMetric;
  day: HeatmapDay | null;
  left: number | null;
}

/** 像素图上方的固定高度停靠栏：悬停/聚焦时显示 tooltip，否则显示操作提示。 */
export function HeatmapTooltipDock({
  metric,
  day,
  left,
}: HeatmapTooltipDockProps) {
  const date = day ? parseLocalDate(day.date) : null;
  const visible = Boolean(day && date && left !== null);

  return (
    <div className="heatmap-tooltip-dock">
      {visible && day && date && left !== null ? (
        <div className="heatmap-tooltip" role="tooltip" style={{ left: `${left}px` }}>
          <span className="heatmap-tooltip__date">
            {formatChineseDate(date)} · {formatWeekdayShort(date)}
          </span>
          <span
            className={`heatmap-tooltip__value${
              day.value === null ? ' is-empty' : ''
            }`}
          >
            {describeHeatmapValue(metric, day.value)}
          </span>
        </div>
      ) : (
        <p className="heatmap-tooltip-hint">
          悬停或聚焦小格，看看那一天的数值。
        </p>
      )}
    </div>
  );
}
