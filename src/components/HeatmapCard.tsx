import { useMemo, useState } from 'react';
import { getHeatmapSeries, type HeatmapMetric } from '../lib/insights';
import type { DayLog, ISODate } from '../lib/types';
import { HeatmapGrid } from './HeatmapGrid';
import {
  HEATMAP_META,
  HEATMAP_METRIC_IDS,
} from './heatmapMeta';
import { formatDateDotRange } from './insightFormat';

interface HeatmapCardProps {
  logs: Record<ISODate, DayLog>;
  birthDate: ISODate;
  today: Date;
  onEditDay: (date: ISODate) => void;
}

/** 年度像素图模块：指标分段切换 + 原生 SVG 热力图 + 色阶图例。 */
export function HeatmapCard({
  logs,
  birthDate,
  today,
  onEditDay,
}: HeatmapCardProps) {
  const [metric, setMetric] = useState<HeatmapMetric>('mood');
  const series = useMemo(
    () => getHeatmapSeries(logs, { today, birthDate, metric }),
    [logs, today, birthDate, metric],
  );
  const meta = HEATMAP_META[metric];
  const rangeLabel = formatDateDotRange(series.rangeStart, series.rangeEnd);

  return (
    <section className="insights-card heatmap-card" aria-labelledby="heatmap-title">
      <header className="insights-card__header heatmap-card__header">
        <div className="insights-card__heading">
          <p className="insights-card__kicker">YEAR IN PIXELS</p>
          <h2 id="heatmap-title" className="insights-card__title">
            年度像素图
          </h2>
          <p className="insights-card__subtitle">
            最近 365 天（含今天）· {rangeLabel} · 每一列是一周，周一在上
          </p>
        </div>
        <div
          className="metric-switch"
          role="group"
          aria-label="切换年度像素图指标"
        >
          {HEATMAP_METRIC_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`metric-switch__button${
                metric === id ? ' is-active' : ''
              }`}
              aria-pressed={metric === id}
              onClick={() => setMetric(id)}
            >
              {HEATMAP_META[id].label}
            </button>
          ))}
        </div>
      </header>

      {series.valuedDays === 0 && (
        <p className="insights-empty-note heatmap-empty-note">
          <span className="insights-empty-note__dot" aria-hidden="true" />
          {series.loggedDays === 0
            ? '最近一年还没有记录。先从今天开始，哪怕只记一项，这里就会亮起第一格。'
            : meta.emptyText}
        </p>
      )}

      <HeatmapGrid series={series} onEditDay={onEditDay} />

      <div className="heatmap-legend" aria-label={`${meta.label}颜色图例`}>
        <span className="heatmap-legend__title">颜色</span>
        <div className="heatmap-legend__items">
          {meta.legend.map((label, index) => {
            const tone =
              index === 0 ? 'empty' : `${metric}-${index - 1}`;
            return (
              <span key={label} className="heatmap-legend__item">
                <span
                  className={`heat-swatch heat-swatch--${tone}`}
                  aria-hidden="true"
                />
                {label}
              </span>
            );
          })}
        </div>
      </div>
      <p className="insights-footnote heatmap-footnote">
        悬停或聚焦小格看日期与实际值；点击可编辑或补记。早于出生日的日期保留显示，但不能编辑；缺失的指标保持浅色，不会当成 0。
      </p>
    </section>
  );
}
