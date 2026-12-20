import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useElementWidth } from '../hooks/useElementWidth';
import { formatChineseDate, formatWeekdayLong } from '../lib/format';
import { parseLocalDate } from '../lib/date';
import type { HeatmapDay, HeatmapSeries } from '../lib/insights';
import type { ISODate } from '../lib/types';
import {
  CELL_SIZE,
  CELL_STEP,
  getCellPosition,
  getMonthLabels,
  getTooltipLeft,
  getViewWidth,
  PAD_LEFT,
  PAD_TOP,
  VIEW_HEIGHT,
  WEEKDAY_LABELS,
} from './heatmapGeometry';
import {
  describeBlockReason,
  describeHeatmapValue,
  HEATMAP_META,
} from './heatmapMeta';
import { HeatmapTooltipDock } from './HeatmapTooltipDock';

interface HeatmapGridProps {
  series: HeatmapSeries;
  onEditDay: (date: ISODate) => void;
}

/**
 * 年度像素图 SVG：365 个原生 <rect>，每个都是可聚焦的按钮。
 * 使用 roving tabindex（整张图只占一个 Tab 停靠点，方向键逐日移动），
 * hover 或 focus 时在停靠栏显示日期与实际值，点击/回车打开同一天的记录表单。
 */
export function HeatmapGrid({ series, onEditDay }: HeatmapGridProps) {
  const { metric } = series;
  const meta = HEATMAP_META[metric];
  const viewWidth = getViewWidth(series.weekCount);
  const [stageRef, stageWidth] = useElementWidth<HTMLDivElement>(960);
  const [canvasRef, canvasWidth] = useElementWidth<HTMLDivElement>(960);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<Map<ISODate, SVGRectElement>>(new Map());
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hoveredDate, setHoveredDate] = useState<ISODate | null>(null);
  const [focusedDate, setFocusedDate] = useState<ISODate | null>(null);
  const [activeDate, setActiveDate] = useState<ISODate>(
    () => series.days[series.days.length - 1]?.date ?? '',
  );

  // 小屏下像素图在卡片内部横向滚动：默认停在右侧，让“今天”先出现在眼前。
  useEffect(() => {
    const viewport = scrollRef.current;
    if (!viewport) return;
    viewport.scrollLeft = viewport.scrollWidth;
    setScrollLeft(viewport.scrollLeft);
  }, []);

  const monthLabels = useMemo(() => getMonthLabels(series), [series]);
  const effectiveActiveDate = series.days.some((day) => day.date === activeDate)
    ? activeDate
    : (series.days[series.days.length - 1]?.date ?? '');
  const tooltipDate = hoveredDate ?? focusedDate;
  const tooltipIndex = tooltipDate
    ? series.days.findIndex((day) => day.date === tooltipDate)
    : -1;
  const tooltipDay = tooltipIndex >= 0 ? series.days[tooltipIndex] : null;
  const tooltipLeft =
    tooltipDay !== null
      ? getTooltipLeft(
          series,
          tooltipIndex,
          viewWidth,
          canvasWidth,
          stageWidth,
          scrollLeft,
        )
      : null;

  const focusDay = (date: ISODate) => {
    setActiveDate(date);
    cellRefs.current.get(date)?.focus();
  };

  const activateDay = (day: HeatmapDay) => {
    if (!day.editable) return;
    setHoveredDate(null);
    setActiveDate(day.date);
    // 先把焦点放到格子上，模态关闭后 useModal 才知道该还给哪一格。
    cellRefs.current.get(day.date)?.focus({ preventScroll: true });
    onEditDay(day.date);
  };

  const handleKeyDown = (
    event: KeyboardEvent<SVGRectElement>,
    day: HeatmapDay,
    index: number,
  ) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      activateDay(day);
      return;
    }

    const { row } = getCellPosition(series, index);
    let targetIndex: number | null = null;
    if (event.key === 'ArrowLeft' && index - 7 >= 0) targetIndex = index - 7;
    else if (event.key === 'ArrowRight' && index + 7 < series.days.length) {
      targetIndex = index + 7;
    } else if (event.key === 'ArrowUp' && row > 0) targetIndex = index - 1;
    else if (
      event.key === 'ArrowDown' &&
      row < 6 &&
      index + 1 < series.days.length
    ) {
      targetIndex = index + 1;
    } else if (event.key === 'Home') targetIndex = 0;
    else if (event.key === 'End') targetIndex = series.days.length - 1;

    if (targetIndex === null) return;
    event.preventDefault();
    focusDay(series.days[targetIndex].date);
  };

  return (
    <div ref={stageRef} className="heatmap-stage">
      <HeatmapTooltipDock metric={metric} day={tooltipDay} left={tooltipLeft} />

      <div
        ref={scrollRef}
        className="heatmap-scroll"
        onScroll={(event) => setScrollLeft(event.currentTarget.scrollLeft)}
      >
        <div ref={canvasRef} className="heatmap-canvas">
          <svg
            className="heatmap-svg"
            width={viewWidth}
            height={VIEW_HEIGHT}
            viewBox={`0 0 ${viewWidth} ${VIEW_HEIGHT}`}
            role="group"
            aria-label={`最近 365 天${meta.label}日历热力图，一列是一周、从上到下为周一到周日；方向键逐日移动，回车或空格编辑可记录的日期`}
            onMouseLeave={() => setHoveredDate(null)}
          >
            <g aria-hidden="true">
              {monthLabels.map((item) => (
                <text
                  key={`${item.col}-${item.label}`}
                  x={PAD_LEFT + item.col * CELL_STEP}
                  y={13}
                  className="heatmap-month-label"
                >
                  {item.label}
                </text>
              ))}
              {WEEKDAY_LABELS.map((item) => (
                <text
                  key={item.row}
                  x={PAD_LEFT - 8}
                  y={PAD_TOP + item.row * CELL_STEP + CELL_SIZE / 2 + 3.4}
                  textAnchor="end"
                  className="heatmap-weekday-label"
                >
                  {item.label}
                </text>
              ))}
            </g>

            <g>
              {series.days.map((day, index) => {
                const { col, row } = getCellPosition(series, index);
                const tone =
                  day.level === null ? 'empty' : `${metric}-${day.level}`;
                const dateObject = parseLocalDate(day.date);
                const dateLabel = dateObject
                  ? `${formatChineseDate(dateObject)} ${formatWeekdayLong(dateObject)}`
                  : day.date;
                const valueLabel = describeHeatmapValue(metric, day.value);
                const actionLabel = day.editable
                  ? day.value === null
                    ? '点击补记'
                    : '点击编辑'
                  : describeBlockReason(day.unavailableReason);
                return (
                  <rect
                    key={day.date}
                    ref={(element) => {
                      if (element) cellRefs.current.set(day.date, element);
                      else cellRefs.current.delete(day.date);
                    }}
                    x={PAD_LEFT + col * CELL_STEP}
                    y={PAD_TOP + row * CELL_STEP}
                    width={CELL_SIZE}
                    height={CELL_SIZE}
                    rx={3.2}
                    className={`heat-cell heat-cell--${tone}`}
                    role="button"
                    tabIndex={day.date === effectiveActiveDate ? 0 : -1}
                    aria-label={`${dateLabel}，${valueLabel}，${actionLabel}`}
                    aria-disabled={day.editable ? undefined : true}
                    data-heat-date={day.date}
                    data-heat-metric={metric}
                    data-heat-level={day.level === null ? 'empty' : String(day.level)}
                    data-heat-value={day.value === null ? '' : String(day.value)}
                    data-heat-logged={day.logged ? 'true' : 'false'}
                    data-heat-editable={day.editable ? 'true' : 'false'}
                    vectorEffect="non-scaling-stroke"
                    onMouseEnter={() => setHoveredDate(day.date)}
                    onFocus={() => {
                      setActiveDate(day.date);
                      setFocusedDate(day.date);
                    }}
                    onBlur={() => {
                      setFocusedDate((previous) =>
                        previous === day.date ? null : previous,
                      );
                    }}
                    onClick={() => activateDay(day)}
                    onKeyDown={(event) => handleKeyDown(event, day, index)}
                  />
                );
              })}
            </g>
          </svg>
        </div>
      </div>
      <p className="heatmap-swipe-hint">
        小屏幕可左右滑动查看整年 · 点击已到来的格子可补记或修改
      </p>
    </div>
  );
}
