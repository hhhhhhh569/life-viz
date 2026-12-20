import { addDays, daysBetween } from '../lib/date';
import {
  formatDotDate,
  formatNumber,
  formatWeekdayLong,
} from '../lib/format';

interface ThisWeekCardProps {
  weekStart: Date;
  weekNumber: number;
  today: Date;
  todayLogged: boolean;
}

/** 首屏右侧的本周纸卡：形状只示意这一周的七天，底部的文字说明今天是否已记录。 */
export function ThisWeekCard({
  weekStart,
  weekNumber,
  today,
  todayLogged,
}: ThisWeekCardProps) {
  const todayIndex = daysBetween(weekStart, today);
  const weekEnd = addDays(weekStart, 6);

  return (
    <aside className="week-card" aria-label="本周小卡">
      <div className="week-card__top">
        <span className="week-card__kicker">THIS WEEK</span>
        <span className="week-card__seal" aria-hidden="true">
          此刻
        </span>
      </div>
      <p className="week-card__label">本周</p>
      <p className="week-card__range">
        <span>{formatDotDate(weekStart)}</span>
        <span className="week-card__dash" aria-hidden="true" />
        <span>{formatDotDate(weekEnd)}</span>
      </p>
      <p className="week-card__year">
        {weekStart.getFullYear()} 年 · 第 {formatNumber(weekNumber)} 周
      </p>
      <p className={`week-card__today${todayLogged ? ' is-recorded' : ''}`}>
        <span className="week-card__today-mark" aria-hidden="true" />
        {todayLogged ? '今天已记录 · 可随时修改' : '今天还没记录 · 填一项就可以'}
      </p>
      <div className="week-card__days" aria-hidden="true">
        {Array.from({ length: 7 }, (_, dayIndex) => {
          const state =
            dayIndex < todayIndex
              ? 'is-past'
              : dayIndex === todayIndex
                ? 'is-today'
                : 'is-future';
          return (
            <span key={dayIndex} className={`week-card__day ${state}`}>
              <span className="week-card__day-mark" />
            </span>
          );
        })}
      </div>
      <div className="week-card__days-foot" aria-hidden="true">
        <span>周一</span>
        <span>周日</span>
      </div>
      <p className="sr-only">
        本周从 {formatDotDate(weekStart)} 到 {formatDotDate(weekEnd)}，今天是
        {formatWeekdayLong(today)}。
      </p>
    </aside>
  );
}
