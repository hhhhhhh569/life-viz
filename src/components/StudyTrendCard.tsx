import { useElementWidth } from '../hooks/useElementWidth';
import { parseLocalDate } from '../lib/date';
import { formatDotDate, formatMonthDay } from '../lib/format';
import {
  getStudyAxis,
  type DailyMetricPoint,
  type StudyAxis,
} from '../lib/insights';
import { ChartEmpty } from './ChartEmpty';

const CHART_HEIGHT = 230;
const MARGIN = { top: 22, right: 14, bottom: 34, left: 42 };

interface StudyTrendCardProps {
  points: DailyMetricPoint[];
}

function getXTicks(count: number): number[] {
  if (count <= 1) return [0];
  const candidates = [0, 7, 14, 21, count - 1];
  const ticks: number[] = [];
  for (const index of candidates) {
    if (index >= count) continue;
    if (ticks.length > 0 && index - ticks[ticks.length - 1] < 2) continue;
    ticks.push(index);
  }
  return ticks;
}

function formatTickDate(point: DailyMetricPoint): string {
  const date = parseLocalDate(point.date);
  return date ? formatDotDate(date) : point.date;
}

function StudyBars({
  points,
  axis,
}: {
  points: DailyMetricPoint[];
  axis: StudyAxis;
}) {
  const [chartRef, measuredWidth] = useElementWidth<HTMLDivElement>(520);
  const width = Math.max(measuredWidth, 250);
  const plotLeft = MARGIN.left;
  const plotRight = width - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = CHART_HEIGHT - MARGIN.bottom;
  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;
  const slotWidth = plotWidth / points.length;
  const barWidth = Math.max(3, Math.min(12, slotWidth * 0.58));
  const ticks = getXTicks(points.length);

  return (
    <div ref={chartRef} className="chart-wrap">
      <svg
        className="trend-svg"
        width={width}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`最近 ${points.length} 天学习时长柱状图，纵轴单位分钟；没有记录的日子留白，0 分钟在基线上画细条`}
      >
        <text
          x={plotLeft - 8}
          y={12}
          textAnchor="end"
          className="chart-axis__unit"
        >
          分钟
        </text>

        {axis.ticks.map((tick) => {
          const y = plotBottom - (tick / axis.max) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={plotLeft}
                x2={plotRight}
                y1={y}
                y2={y}
                className={
                  tick === 0
                    ? 'chart-grid__line chart-grid__line--base'
                    : 'chart-grid__line'
                }
              />
              <text
                x={plotLeft - 8}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="chart-axis__label"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {points.map((point, index) => {
          const value = point.studyMinutes;
          if (value === null) return null;
          const centerX = plotLeft + (index + 0.5) * slotWidth;
          const proportionalHeight = (value / axis.max) * plotHeight;
          const barHeight =
            value === 0 ? 3 : Math.max(3, Math.min(proportionalHeight, plotHeight));
          const y = plotBottom - barHeight;
          const date = parseLocalDate(point.date);
          const isToday = index === points.length - 1;
          return (
            <rect
              key={point.date}
              x={centerX - barWidth / 2}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={Math.min(3, barWidth / 2)}
              className={`study-bar${value === 0 ? ' study-bar--zero' : ''}${
                isToday ? ' study-bar--today' : ''
              }`}
              data-study-date={point.date}
              data-study-value={value}
            >
              <title>
                {date ? formatMonthDay(date) : point.date}：学习{' '}
                {value.toLocaleString('zh-CN')} 分钟
              </title>
            </rect>
          );
        })}

        {ticks.map((index) => (
          <text
            key={points[index].date}
            x={plotLeft + (index + 0.5) * slotWidth}
            y={plotBottom + 21}
            textAnchor="middle"
            className={`chart-axis__label chart-axis__label--x${
              index === points.length - 1 ? ' is-today' : ''
            }`}
          >
            {formatTickDate(points[index])}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** 近 30 天学习时长柱状图：没有记录的日子不画柱子，0 分钟保留一条基线细条。 */
export function StudyTrendCard({ points }: StudyTrendCardProps) {
  const validPoints = points.filter((point) => point.studyMinutes !== null);
  const hasData = validPoints.length > 0;
  const maxMinutes = validPoints.reduce(
    (max, point) => Math.max(max, point.studyMinutes ?? 0),
    0,
  );
  const axis = getStudyAxis(maxMinutes);
  const startLabel = formatTickDate(points[0]);
  const endLabel = formatTickDate(points[points.length - 1]);

  return (
    <article
      className="insights-card trend-card trend-card--study"
      aria-labelledby="study-trend-title"
    >
      <header className="trend-card__header">
        <div className="insights-card__heading">
          <p className="insights-card__kicker">DAILY RHYTHM</p>
          <h2 id="study-trend-title" className="insights-card__title">
            学习时长 · 近 30 天
          </h2>
          <p className="insights-card__subtitle">
            {startLabel} — {endLabel} · 每天一根柱，缺记录的日子留空
          </p>
        </div>
        {hasData && (
          <p className="trend-summary">
            <span>有学习记录</span>
            <strong>{validPoints.length}</strong>
            <span>/ {points.length} 天</span>
          </p>
        )}
      </header>

      {hasData ? (
        <>
          <StudyBars points={points} axis={axis} />
          <p className="insights-footnote trend-footnote">
            留白 = 当天未记录学习时长；基线上的细条 = 已记录 0 分钟。
          </p>
        </>
      ) : (
        <ChartEmpty
          variant="bars"
          title="这 30 天还没有学习时长"
          note="只记了心情或笔记也没关系。哪天写下学习时长，这里就会长出第一根柱子。"
        />
      )}
    </article>
  );
}
