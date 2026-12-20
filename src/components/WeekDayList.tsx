import { ENERGY_OPTIONS, MOOD_OPTIONS } from '../constants';
import { compareDays, formatLocalDate } from '../lib/date';
import {
  formatMonthDay,
  formatWeekdayShort,
} from '../lib/format';
import { summarizeNote } from '../lib/logs';
import type { DayLog, HabitDef, ISODate } from '../lib/types';

interface WeekDayListProps {
  days: Date[];
  birthDate: Date;
  today: Date;
  habits: ReadonlyArray<HabitDef>;
  logs: Record<ISODate, DayLog>;
  onEditDay: (date: ISODate) => void;
}

type DayState = 'before' | 'future' | 'today' | 'arrived';

function getDayState(date: Date, birthDate: Date, today: Date): DayState {
  if (compareDays(date, birthDate) < 0) return 'before';
  if (compareDays(today, date) < 0) return 'future';
  if (formatLocalDate(date) === formatLocalDate(today)) return 'today';
  return 'arrived';
}

/** 周抽屉里的 7 天列表：已到来的日子可点开补记/修改，未来与出生前不可记录。 */
export function WeekDayList({
  days,
  birthDate,
  today,
  habits,
  logs,
  onEditDay,
}: WeekDayListProps) {
  return (
    <ol className="day-list">
      {days.map((date) => {
        const iso = formatLocalDate(date);
        const state = getDayState(date, birthDate, today);
        const log = logs[iso];

        const dateBlock = (
          <div className="day-row__date">
            <span className="day-row__weekday">{formatWeekdayShort(date)}</span>
            <span className="day-row__md">{formatMonthDay(date)}</span>
          </div>
        );

        if (state === 'before' || state === 'future') {
          const label =
            state === 'before' ? '出生前的日子' : '这一天还没到来';
          return (
            <li key={iso} className={`day-row day-row--${state}`}>
              {dateBlock}
              <div className="day-row__content">
                <span className="day-row__placeholder">{label}</span>
                {state === 'future' && (
                  <span className="day-row__hint">等它到来再记，不着急。</span>
                )}
              </div>
            </li>
          );
        }

        const mood = MOOD_OPTIONS.find((option) => option.value === log?.mood);
        const energy = ENERGY_OPTIONS.find(
          (option) => option.value === log?.energy,
        );
        const checkedHabits = log
          ? habits.filter((habit) => log.habits?.[habit.id] === true)
          : [];
        const hasMetrics = Boolean(
          mood ||
            energy ||
            log?.sleepHours !== undefined ||
            log?.studyMinutes !== undefined,
        );
        const hasDetails =
          hasMetrics || checkedHabits.length > 0 || Boolean(log?.note);
        return (
          <li key={iso} className={`day-row-item day-row-item--${state}`}>
            <button
              type="button"
              className={`day-row day-row--action day-row--${state}${
                log ? ' day-row--recorded' : ''
              }`}
              data-day={iso}
              onClick={() => onEditDay(iso)}
            >
              {dateBlock}
              {log ? (
                <div className="day-entry">
                  {hasMetrics && (
                    <div className="day-entry__metrics">
                      {mood && (
                        <span className="day-entry__metric">
                          <span className="day-entry__metric-label">心情</span>
                          <span aria-hidden="true">{mood.emoji}</span>
                          {mood.label}
                        </span>
                      )}
                      {energy && (
                        <span className="day-entry__metric">
                          <span className="day-entry__metric-label">精力</span>
                          {energy.label}
                        </span>
                      )}
                      {log.sleepHours !== undefined && (
                        <span className="day-entry__metric">
                          <span className="day-entry__metric-label">睡眠</span>
                          {log.sleepHours} 小时
                        </span>
                      )}
                      {log.studyMinutes !== undefined && (
                        <span className="day-entry__metric">
                          <span className="day-entry__metric-label">学习</span>
                          {log.studyMinutes} 分钟
                        </span>
                      )}
                    </div>
                  )}
                  {checkedHabits.length > 0 && (
                    <div className="day-entry__habits">
                      {checkedHabits.map((habit) => (
                        <span key={habit.id} className="habit-tag">
                          <span aria-hidden="true">✓</span>
                          {habit.name}
                        </span>
                      ))}
                    </div>
                  )}
                  {log.note && (
                    <p className="day-entry__note">“{summarizeNote(log.note)}”</p>
                  )}
                  {!hasDetails && (
                    <p className="day-entry__empty-details">这一天已有记录</p>
                  )}
                </div>
              ) : (
                <div className="day-row__content">
                  <span className="day-row__placeholder day-row__placeholder--makeup">
                    补记
                  </span>
                  <span className="day-row__hint">这一天还没有记录，点这里补上</span>
                </div>
              )}
              {(state === 'today' || log) && (
                <span className="day-row__side">
                  {state === 'today' && <span className="today-badge">今天</span>}
                  {log && <span className="edit-hint">修改</span>}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
