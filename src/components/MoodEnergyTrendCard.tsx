import { parseLocalDate } from '../lib/date';
import { formatDotDate } from '../lib/format';
import {
  getLineSegments,
  type DailyMetricPoint,
} from '../lib/insights';
import { ChartEmpty } from './ChartEmpty';
import { ScoreLineChart } from './ScoreLineChart';

interface MoodEnergyTrendCardProps {
  points: DailyMetricPoint[];
}

function formatTickDate(point: DailyMetricPoint): string {
  const date = parseLocalDate(point.date);
  return date ? formatDotDate(date) : point.date;
}

/** 近 30 天心情 + 精力双系列折线：图例带形状、每日有效值有数据点、缺失处断开。 */
export function MoodEnergyTrendCard({ points }: MoodEnergyTrendCardProps) {
  const moodSegments = getLineSegments(points, 'mood');
  const energySegments = getLineSegments(points, 'energy');
  const moodCount = moodSegments.reduce((sum, segment) => sum + segment.length, 0);
  const energyCount = energySegments.reduce(
    (sum, segment) => sum + segment.length,
    0,
  );
  const hasData = moodCount + energyCount > 0;
  const startLabel = formatTickDate(points[0]);
  const endLabel = formatTickDate(points[points.length - 1]);

  return (
    <article
      className="insights-card trend-card trend-card--scores"
      aria-labelledby="scores-trend-title"
    >
      <header className="trend-card__header">
        <div className="insights-card__heading">
          <p className="insights-card__kicker">MOOD &amp; ENERGY</p>
          <h2 id="scores-trend-title" className="insights-card__title">
            心情与精力 · 近 30 天
          </h2>
          <p className="insights-card__subtitle">
            {startLabel} — {endLabel} · 两条线各自独立，缺失处断开
          </p>
        </div>
        {hasData && (
          <div className="trend-legend" aria-label="折线图图例与有效记录天数">
            <span className="trend-legend__item">
              <span
                className="trend-legend__marker trend-legend__marker--mood"
                aria-hidden="true"
              />
              心情 <strong>{moodCount} 天</strong>
            </span>
            <span className="trend-legend__item">
              <span
                className="trend-legend__marker trend-legend__marker--energy"
                aria-hidden="true"
              />
              精力 <strong>{energyCount} 天</strong>
            </span>
          </div>
        )}
      </header>

      {hasData ? (
        <>
          <ScoreLineChart points={points} />
          <p className="insights-footnote trend-footnote">
            断开的地方就是没有记录，不会用 0 代替；只有一个有效点时只画点，不强行连线。
          </p>
        </>
      ) : (
        <ChartEmpty
          variant="lines"
          title="这 30 天还没有心情或精力记录"
          note="在记录页选一档心情或精力，哪怕只记一项，这里就会亮起对应的点。没有记录的日子不会被画成 0。"
        />
      )}
    </article>
  );
}
