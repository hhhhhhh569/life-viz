import { ENERGY_OPTIONS, MOOD_OPTIONS } from '../constants';
import { useElementWidth } from '../hooks/useElementWidth';
import { parseLocalDate } from '../lib/date';
import { formatDotDate, formatMonthDay } from '../lib/format';
import {
  getLineSegments,
  type DailyMetricPoint,
  type LinePoint,
} from '../lib/insights';

const CHART_HEIGHT = 238;
const MARGIN = { top: 24, right: 14, bottom: 34, left: 40 };
const SCORE_TICKS = [1, 2, 3, 4, 5] as const;

interface ScoreLineChartProps {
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

function scoreLabel(
  options: ReadonlyArray<{ value: number; label: string }>,
  value: number,
): string {
  return options.find((option) => option.value === value)?.label ?? '';
}

function buildLinePath(
  segment: LinePoint[],
  xOf: (index: number) => number,
  yOf: (value: number) => number,
): string {
  return segment
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${xOf(point.index).toFixed(2)} ${yOf(
          point.value,
        ).toFixed(2)}`,
    )
    .join(' ');
}

/**
 * 原生 SVG 双系列折线：getLineSegments 已经把缺失日切开，
 * 每个连续段单独成 path，因此缺口不会被误连；单点段只画标记点。
 */
export function ScoreLineChart({ points }: ScoreLineChartProps) {
  const [chartRef, measuredWidth] = useElementWidth<HTMLDivElement>(520);
  const width = Math.max(measuredWidth, 250);
  const plotLeft = MARGIN.left;
  const plotRight = width - MARGIN.right;
  const plotTop = MARGIN.top;
  const plotBottom = CHART_HEIGHT - MARGIN.bottom;
  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;
  const slotWidth = plotWidth / points.length;
  const xOf = (index: number) => plotLeft + (index + 0.5) * slotWidth;
  const yOf = (value: number) =>
    plotBottom - ((value - 1) / (SCORE_TICKS.length - 1)) * plotHeight;
  const ticks = getXTicks(points.length);
  const moodSegments = getLineSegments(points, 'mood');
  const energySegments = getLineSegments(points, 'energy');

  return (
    <div ref={chartRef} className="chart-wrap">
      <svg
        className="trend-svg"
        width={width}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        role="img"
        aria-label={`最近 ${points.length} 天的心情与精力折线图，纵轴为 1 到 5 档；圆点代表心情，菱形代表精力，缺失处断开`}
      >
        <text
          x={plotLeft - 8}
          y={13}
          textAnchor="end"
          className="chart-axis__unit"
        >
          档位
        </text>

        {SCORE_TICKS.map((score) => {
          const y = yOf(score);
          return (
            <g key={score}>
              <line
                x1={plotLeft}
                x2={plotRight}
                y1={y}
                y2={y}
                className={
                  score === 1
                    ? 'chart-grid__line chart-grid__line--base'
                    : 'chart-grid__line'
                }
              />
              <text
                x={plotLeft - 10}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="chart-axis__label"
              >
                {score}
              </text>
            </g>
          );
        })}

        {/* 精力线：雾青色 + 空心菱形；心情线：陶土暖橙 + 实心圆点。 */}
        {energySegments
          .filter((segment) => segment.length >= 2)
          .map((segment) => (
            <path
              key={`energy-${segment[0].index}`}
              d={buildLinePath(segment, xOf, yOf)}
              className="trend-line trend-line--energy"
              data-trend-series="energy"
            />
          ))}
        {moodSegments
          .filter((segment) => segment.length >= 2)
          .map((segment) => (
            <path
              key={`mood-${segment[0].index}`}
              d={buildLinePath(segment, xOf, yOf)}
              className="trend-line trend-line--mood"
              data-trend-series="mood"
            />
          ))}

        {energySegments.flat().map((point) => {
          const cx = xOf(point.index);
          const cy = yOf(point.value);
          const date = parseLocalDate(point.date);
          return (
            <polygon
              key={`energy-point-${point.date}`}
              points={`${cx.toFixed(2)},${(cy - 4.6).toFixed(2)} ${(
                cx + 4.6
              ).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(
                cy + 4.6
              ).toFixed(2)} ${(cx - 4.6).toFixed(2)},${cy.toFixed(2)}`}
              className="trend-point trend-point--energy"
              data-trend-series="energy"
              data-trend-date={point.date}
              data-trend-value={point.value}
            >
              <title>
                {date ? formatMonthDay(date) : point.date}：精力 {point.value}（
                {scoreLabel(ENERGY_OPTIONS, point.value)}）
              </title>
            </polygon>
          );
        })}
        {moodSegments.flat().map((point) => {
          const cx = xOf(point.index);
          const cy = yOf(point.value);
          const date = parseLocalDate(point.date);
          return (
            <circle
              key={`mood-point-${point.date}`}
              cx={cx}
              cy={cy}
              r={3.9}
              className="trend-point trend-point--mood"
              data-trend-series="mood"
              data-trend-date={point.date}
              data-trend-value={point.value}
            >
              <title>
                {date ? formatMonthDay(date) : point.date}：心情 {point.value}（
                {scoreLabel(MOOD_OPTIONS, point.value)}）
              </title>
            </circle>
          );
        })}

        {ticks.map((index) => (
          <text
            key={points[index].date}
            x={xOf(index)}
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
