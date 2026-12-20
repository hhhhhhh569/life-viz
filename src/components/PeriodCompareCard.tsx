import { useMemo } from 'react';
import { formatNumber } from '../lib/format';
import {
  COMPARE_WINDOW_DAYS,
  getPeriodComparison,
  type ComparisonMetric,
  type PeriodComparison,
} from '../lib/insights';
import type { DayLog, ISODate } from '../lib/types';
import { ChartEmpty } from './ChartEmpty';
import { ArrowRightIcon } from './icons';
import { formatDateDot } from './insightFormat';

interface PeriodCompareCardProps {
  logs: Record<ISODate, DayLog>;
  today: Date;
  onGoRecord?: () => void;
}

type DeltaDirection = 'up' | 'down' | 'same' | 'none';

interface DeltaDisplay {
  visual: string;
  spoken: string;
  direction: DeltaDirection;
}

interface CompareItemView {
  id: string;
  label: string;
  current: string;
  currentMissing: boolean;
  previous: string;
  previousMissing: boolean;
  delta: DeltaDisplay;
  note: string;
}

function stripTrailingZero(value: number): string {
  return String(Number(value.toFixed(1)));
}

function formatDelta(
  delta: number | null,
  unit: string,
  precision: 'integer' | 'decimal',
): DeltaDisplay {
  if (delta === null) {
    return {
      visual: '—',
      spoken: '—，任一边缺少有效样本',
      direction: 'none',
    };
  }
  if (delta === 0) {
    return {
      visual: `→ 0${unit}`,
      spoken: `持平，0${unit}`,
      direction: 'same',
    };
  }
  const absolute = Math.abs(delta);
  const numberText =
    precision === 'integer' ? formatNumber(absolute) : stripTrailingZero(absolute);
  const isUp = delta > 0;
  return {
    visual: `${isUp ? '↑' : '↓'} ${numberText}${unit}`,
    spoken: `${isUp ? '增加' : '减少'} ${numberText}${unit}`,
    direction: isUp ? 'up' : 'down',
  };
}

function sampleNote(metric: ComparisonMetric, label: string): string {
  if (metric.currentSamples === 0 && metric.previousSamples === 0) {
    return `两边都没有${label}记录`;
  }
  return `有效样本：近 ${COMPARE_WINDOW_DAYS} 天 ${metric.currentSamples} 天 · 前 ${COMPARE_WINDOW_DAYS} 天 ${metric.previousSamples} 天`;
}

function getDecimalValue(value: number | null, unit = ''): string {
  return value === null ? '—' : `${value.toFixed(1)}${unit}`;
}

function buildItems(compare: PeriodComparison): CompareItemView[] {
  const { studyTotal, sleepAverage, moodAverage, loggedDays } = compare;
  return [
    {
      id: 'study',
      label: '总学习时长',
      current:
        studyTotal.current === null
          ? '—'
          : `${formatNumber(studyTotal.current)} 分钟`,
      currentMissing: studyTotal.current === null,
      previous:
        studyTotal.previous === null
          ? '—'
          : `${formatNumber(studyTotal.previous)} 分钟`,
      previousMissing: studyTotal.previous === null,
      delta: formatDelta(studyTotal.delta, ' 分钟', 'integer'),
      note: sampleNote(studyTotal, '学习时长'),
    },
    {
      id: 'sleep',
      label: '平均睡眠',
      current: getDecimalValue(sleepAverage.current, ' 小时'),
      currentMissing: sleepAverage.current === null,
      previous: getDecimalValue(sleepAverage.previous, ' 小时'),
      previousMissing: sleepAverage.previous === null,
      delta: formatDelta(sleepAverage.delta, ' 小时', 'decimal'),
      note: sampleNote(sleepAverage, '睡眠时长'),
    },
    {
      id: 'mood',
      label: '平均心情',
      current: getDecimalValue(moodAverage.current),
      currentMissing: moodAverage.current === null,
      previous: getDecimalValue(moodAverage.previous),
      previousMissing: moodAverage.previous === null,
      delta: formatDelta(moodAverage.delta, '', 'decimal'),
      note: sampleNote(moodAverage, '心情'),
    },
    {
      id: 'logged',
      label: '记录天数',
      current: `${formatNumber(loggedDays.current ?? 0)} 天`,
      currentMissing: false,
      previous: `${formatNumber(loggedDays.previous ?? 0)} 天`,
      previousMissing: false,
      delta: formatDelta(loggedDays.delta, ' 天', 'integer'),
      note: '当天有任意一条记录就计入一天',
    },
  ];
}

/** 近 7 天对比前 7 天：总学习、平均睡眠、平均心情与记录天数四项及差值。 */
export function PeriodCompareCard({
  logs,
  today,
  onGoRecord,
}: PeriodCompareCardProps) {
  const compare = useMemo(() => getPeriodComparison(logs, today), [logs, today]);
  const bothWindowsEmpty =
    compare.loggedDays.current === 0 && compare.loggedDays.previous === 0;
  const items = buildItems(compare);

  return (
    <section
      className="insights-card compare-card"
      aria-labelledby="compare-title"
    >
      <header className="insights-card__header compare-card__header">
        <div className="insights-card__heading">
          <p className="insights-card__kicker">TWO WEEKS IN REVIEW</p>
          <h2 id="compare-title" className="insights-card__title">
            最近 7 天，对比前 7 天
          </h2>
          <p className="insights-card__subtitle">
            把最近两周并排放在一起，只看看变化，不急着下结论
          </p>
        </div>
        <div className="compare-ranges" aria-label="对比日期区间">
          <span className="compare-range compare-range--current">
            <i aria-hidden="true" />
            近 7 天 {formatDateDot(compare.currentStart)} –{' '}
            {formatDateDot(compare.currentEnd)}
          </span>
          <span className="compare-range compare-range--previous">
            <i aria-hidden="true" />
            前 7 天 {formatDateDot(compare.previousStart)} –{' '}
            {formatDateDot(compare.previousEnd)}
          </span>
        </div>
      </header>

      {bothWindowsEmpty ? (
        <ChartEmpty
          variant="compare"
          title="最近两周还没有记录"
          note="先记下今天，下一次回来就能看见这一周和前一周的变化。没有记录时不编造 0 来比较。"
          action={
            onGoRecord ? (
              <button type="button" className="text-link" onClick={onGoRecord}>
                去记录今天
                <ArrowRightIcon size={14} />
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="compare-grid">
            {items.map((item) => (
              <article
                key={item.id}
                className="compare-item"
                aria-labelledby={`compare-item-${item.id}`}
              >
                <div className="compare-item__head">
                  <h3
                    id={`compare-item-${item.id}`}
                    className="compare-item__label"
                  >
                    {item.label}
                  </h3>
                  <span
                    className={`compare-delta compare-delta--${item.delta.direction}`}
                    aria-label={`${item.label}较前 7 天：${item.delta.spoken}`}
                  >
                    {item.delta.visual}
                  </span>
                </div>
                <div className="compare-item__figures">
                  <div className="compare-figure">
                    <span className="compare-figure__period">近 7 天</span>
                    <strong
                      className={`compare-figure__value${
                        item.currentMissing ? ' is-empty' : ''
                      }`}
                    >
                      {item.current}
                    </strong>
                  </div>
                  <span className="compare-item__vs" aria-hidden="true">
                    对比
                  </span>
                  <div className="compare-figure compare-figure--previous">
                    <span className="compare-figure__period">前 7 天</span>
                    <strong
                      className={`compare-figure__value${
                        item.previousMissing ? ' is-empty' : ''
                      }`}
                    >
                      {item.previous}
                    </strong>
                  </div>
                </div>
                <p className="compare-item__note">{item.note}</p>
              </article>
            ))}
          </div>
          <p className="insights-footnote compare-footnote">
            “有效样本”指当天确实填了该项数值，且落在对应 7 天窗口内。总学习、平均睡眠、平均心情任一边没有有效样本时，差值显示“—”，不会拿 0 补算；记录天数是计数，窗口没有记录时 0 天也是真实结果，两边相减为 0。
          </p>
        </>
      )}
    </section>
  );
}
