import { useEffect, useRef, useState } from 'react';
import { useModal } from '../hooks/useModal';
import { addDays } from '../lib/date';
import {
  formatChineseRange,
  formatMonthDay,
  formatNumber,
} from '../lib/format';
import {
  getWeekRange,
  getWeekStatus,
  type LifeStats,
} from '../lib/life';
import type {
  DayLogDraft,
  DayLogSubmitResult,
} from '../lib/logs';
import type { DayLog, ISODate, Settings } from '../lib/types';
import { DayLogForm } from './DayLogForm';
import { CloseIcon } from './icons';
import { WeekDayList } from './WeekDayList';

interface WeekDrawerProps {
  weekIndex: number;
  stats: LifeStats;
  today: Date;
  settings: Settings;
  logs: Record<ISODate, DayLog>;
  onSaveDayLog: (date: ISODate, draft: DayLogDraft) => DayLogSubmitResult;
  onClose: () => void;
}

export function WeekDrawer({
  weekIndex,
  stats,
  today,
  settings,
  logs,
  onSaveDayLog,
  onClose,
}: WeekDrawerProps) {
  const drawerRef = useModal<HTMLDivElement>(onClose);
  const listRef = useRef<HTMLDivElement>(null);
  const lastEditingDateRef = useRef<ISODate | null>(null);
  const [editingDate, setEditingDate] = useState<ISODate | null>(null);

  const range = getWeekRange(stats.weekZeroStart, weekIndex);
  const status = getWeekStatus(weekIndex, stats.currentWeekIndex);
  const isFuture = status === 'future';
  const statusLabel =
    status === 'past' ? '已走过' : status === 'current' ? '本周' : '未来';
  const days = Array.from({ length: 7 }, (_, offset) =>
    addDays(range.start, offset),
  );

  const openEditor = (date: ISODate) => {
    lastEditingDateRef.current = date;
    setEditingDate(date);
  };

  const closeEditor = () => setEditingDate(null);

  // 保存或取消补记后回到 7 天列表，把焦点还给刚刚编辑的那一天。
  useEffect(() => {
    if (editingDate !== null) return;
    const lastDate = lastEditingDateRef.current;
    if (!lastDate) return;
    lastEditingDateRef.current = null;
    listRef.current
      ?.querySelector<HTMLButtonElement>(`[data-day="${lastDate}"]`)
      ?.focus({ preventScroll: true });
  }, [editingDate]);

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
            <p className="future-state__range">
              {formatChineseRange(range.start, range.end)}
            </p>
            <p className="future-state__note">先把这一页留白，日子会慢慢走到这里。</p>
          </div>
        ) : editingDate !== null ? (
          <div className="week-drawer__body week-drawer__body--editing">
            <DayLogForm
              key={editingDate}
              date={editingDate}
              settings={settings}
              log={logs[editingDate]}
              variant="drawer"
              autoFocus
              onSubmit={onSaveDayLog}
              onSaved={closeEditor}
              onCancel={closeEditor}
              cancelLabel="返回这一周"
            />
          </div>
        ) : (
          <div className="week-drawer__body">
            <div className="day-list__heading">
              <h3>这一周的七天</h3>
              <span>周一至周日 · 7 天</span>
            </div>
            <div ref={listRef}>
              <WeekDayList
                days={days}
                birthDate={stats.birthDate}
                today={today}
                habits={settings.habits}
                logs={logs}
                onEditDay={openEditor}
              />
            </div>
            <p className="week-drawer__footnote">
              点任意已到来的日子，可以补记或修改。一切只保存在这台设备里。
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
