import { useModal } from '../hooks/useModal';
import { addDays, compareDays, formatLocalDate } from '../lib/date';
import {
  formatChineseRange,
  formatMonthDay,
  formatNumber,
  formatWeekdayShort,
} from '../lib/format';
import {
  getWeekRange,
  getWeekStatus,
  type LifeStats,
} from '../lib/life';
import { CloseIcon } from './icons';

interface WeekDrawerProps {
  weekIndex: number;
  stats: LifeStats;
  today: Date;
  onClose: () => void;
}

type DayState = 'before' | 'upcoming' | 'today' | 'arrived';

function getDayState(date: Date, stats: LifeStats, today: Date): DayState {
  if (compareDays(date, stats.birthDate) < 0) return 'before';
  if (compareDays(today, date) < 0) return 'upcoming';
  if (formatLocalDate(date) === formatLocalDate(today)) return 'today';
  return 'arrived';
}

const DAY_PLACEHOLDER: Record<DayState, { main: string; hint?: string }> = {
  before: { main: '出生前的日子' },
  upcoming: { main: '这一天还没到来' },
  today: { main: '今天，正等着被你记下', hint: '记录功能即将开放' },
  arrived: { main: '这一天的记录，下一步可以写在这里', hint: '记录功能即将开放' },
};

export function WeekDrawer({ weekIndex, stats, today, onClose }: WeekDrawerProps) {
  const drawerRef = useModal<HTMLDivElement>(onClose);
  const range = getWeekRange(stats.weekZeroStart, weekIndex);
  const status = getWeekStatus(weekIndex, stats.currentWeekIndex);
  const isFuture = status === 'future';
  const statusLabel = status === 'past' ? '已走过' : status === 'current' ? '本周' : '未来';
  const days = Array.from({ length: 7 }, (_, offset) => addDays(range.start, offset));

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          // 阻止遮罩抢走焦点：关闭后 useModal 才能把焦点稳稳还给触发的那一格。
          event.preventDefault();
          onClose();
        }
      }}
    >
      <aside
        ref={drawerRef}
        className="week-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="week-drawer-title"
        aria-describedby="week-drawer-range"
        tabIndex={-1}
      >
        <span className="week-drawer__handle" aria-hidden="true" />
        <header className="week-drawer__header">
          <div className="week-drawer__top">
            <span className={`status-pill status-pill--${status}`}>
              <span className="status-pill__mark" aria-hidden="true" />
              {statusLabel}
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label="关闭周详情"
            >
              <CloseIcon size={20} />
            </button>
          </div>
          <p className="week-drawer__ordinal">第 {formatNumber(weekIndex + 1)} 周</p>
          <h2 id="week-drawer-title" className="week-drawer__title">
            {formatMonthDay(range.start)} — {formatMonthDay(range.end)}
          </h2>
          <p id="week-drawer-range" className="week-drawer__range">
            {formatChineseRange(range.start, range.end)}
          </p>
          {!isFuture && (
            <p className="week-drawer__lead">
              {status === 'current'
                ? '这一周还在进行中，慢慢来。'
                : '这一周已经好好走过。'}
            </p>
          )}
        </header>

        {isFuture ? (
          <div className="future-state">
            <div className="future-state__art" aria-hidden="true">
              {Array.from({ length: 7 }, (_, index) => (
                <span key={index} />
              ))}
            </div>
            <h3>这一周还没到来</h3>
            <p className="future-state__range">{formatChineseRange(range.start, range.end)}</p>
            <p className="future-state__note">先把这一页留白，日子会慢慢走到这里。</p>
          </div>
        ) : (
          <div className="week-drawer__body">
            <div className="day-list__heading">
              <h3>这一周的七天</h3>
              <span>周一至周日 · 7 天</span>
            </div>
            <ol className="day-list">
              {days.map((date) => {
                const state = getDayState(date, stats, today);
                const placeholder = DAY_PLACEHOLDER[state];
                return (
                  <li key={formatLocalDate(date)} className={`day-row day-row--${state}`}>
                    <div className="day-row__date">
                      <span className="day-row__weekday">{formatWeekdayShort(date)}</span>
                      <span className="day-row__md">{formatMonthDay(date)}</span>
                    </div>
                    <div className="day-row__content">
                      <span className="day-row__placeholder">{placeholder.main}</span>
                      {placeholder.hint && (
                        <span className="day-row__hint">{placeholder.hint}</span>
                      )}
                    </div>
                    {state === 'today' && <span className="today-badge">今天</span>}
                  </li>
                );
              })}
            </ol>
            <p className="week-drawer__footnote">
              现在先翻看走过的每一周；下一步，就能把每天的心情和足迹写在这里。
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
