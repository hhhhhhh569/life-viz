import { useCallback, useRef } from 'react';
import {
  formatChineseDate,
  formatDotDate,
  formatNumber,
  formatWeekdayLong,
} from '../lib/format';
import type { LifeStats } from '../lib/life';
import type { Settings } from '../lib/types';
import { ArrowRightIcon, LocateIcon } from './icons';
import { LifeGrid } from './LifeGrid';
import { SwitchControl } from './SwitchControl';
import { ThisWeekCard } from './ThisWeekCard';

interface CalendarPageProps {
  settings: Settings;
  stats: LifeStats;
  today: Date;
  hasLogs: boolean;
  loggedWeeks: ReadonlySet<number>;
  todayLogged: boolean;
  onOpenWeek: (weekIndex: number) => void;
  onShowFutureChange: (showFuture: boolean) => void;
  onGoRecord: () => void;
}

export function CalendarPage({
  settings,
  stats,
  today,
  hasLogs,
  loggedWeeks,
  todayLogged,
  onOpenWeek,
  onShowFutureChange,
  onGoRecord,
}: CalendarPageProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pastOnly = !settings.showFuture;
  const hasCurrentCell =
    stats.currentWeekIndex >= 0 && stats.currentWeekIndex < stats.totalWeeks;
  const futureNote = pastOnly
    ? '未来周已收起，只看着走过的每一格。'
    : `未来周用空心细边框表示，共 ${formatNumber(stats.totalWeeks)} 格、${settings.lifeExpectancyYears} 行。`;

  /**
   * 帮用户一步找到本周：手机上把横向滚动的周历滚到当前格，
   * 同时把页面滚到这一行并聚焦，之后可以直接用方向键继续翻看。
   */
  const handleLocateCurrent = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const targetIndex = hasCurrentCell ? stats.currentWeekIndex : stats.totalWeeks - 1;
    const target = scroller.querySelector<HTMLButtonElement>(
      `.week-cell[data-week-index="${targetIndex}"]`,
    );
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      block: 'center',
      inline: 'center',
      behavior: reduced ? 'auto' : 'smooth',
    });
    target.focus({ preventScroll: true });
  }, [hasCurrentCell, stats.currentWeekIndex, stats.totalWeeks]);

  return (
    <section
      id="panel-calendar"
      className="calendar-page"
      role="tabpanel"
      aria-labelledby="tab-calendar"
      tabIndex={-1}
    >
      <div className="hero">
        <div className="hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            今天是 {formatChineseDate(today)} · {formatWeekdayLong(today)}
          </p>
          <h1 className="hero__title">
            你已走过 <span className="hero__number">{formatNumber(stats.currentWeekIndex)}</span> 周，
            <br className="hero__break" />
            正在第 <span className="hero__number">{formatNumber(stats.currentWeekNumber)}</span> 周。
          </h1>
          <p className="hero__lede">
            这一周也值得好好记下。
            <span>不必追赶，按自己的节奏就好。</span>
          </p>
          <dl className="hero__meta" aria-label="按今天计算的概况">
            <div>
              <dt>年龄</dt>
              <dd>{formatNumber(stats.completedAge)} 岁</dd>
            </div>
            <div>
              <dt>已出生</dt>
              <dd>{formatNumber(stats.elapsedDays)} 天</dd>
            </div>
            <div>
              <dt>本周</dt>
              <dd>
                {formatDotDate(stats.currentWeekStart)} — {formatDotDate(stats.currentWeekEnd)}
              </dd>
            </div>
          </dl>
        </div>
        <ThisWeekCard
          weekStart={stats.currentWeekStart}
          weekNumber={stats.currentWeekNumber}
          today={today}
          todayLogged={todayLogged}
        />
      </div>

      <section
        className="calendar-frame"
        data-show-future={settings.showFuture ? 'true' : 'false'}
        aria-labelledby="life-calendar-title"
      >
        <header className="calendar-toolbar">
          <div className="calendar-toolbar__heading">
            <p className="section-kicker">LIFE IN WEEKS</p>
            <h2 id="life-calendar-title">一生周历</h2>
            <p className="calendar-toolbar__sub">
              每格一周，每行一岁。轻轻点开任意一格，看看那一周。
            </p>
          </div>
          <div className="calendar-toolbar__controls">
            <ul className="legend" aria-label="图例">
              <li>
                <span className="legend__swatch legend__swatch--past" aria-hidden="true" />
                已走过
              </li>
              <li>
                <span className="legend__swatch legend__swatch--current" aria-hidden="true" />
                本周
              </li>
              <li>
                <span className="legend__swatch legend__swatch--future" aria-hidden="true" />
                未来
              </li>
              <li>
                <span className="legend__swatch legend__swatch--logged" aria-hidden="true" />
                有记录
              </li>
            </ul>
            <SwitchControl
              checked={pastOnly}
              onChange={(checked) => onShowFutureChange(!checked)}
              label="只看已走过"
              ariaLabel="只看已走过"
              describedBy="past-only-help"
              className="calendar-switch"
            />
            <button
              type="button"
              className="locate-button"
              onClick={handleLocateCurrent}
            >
              <LocateIcon size={15} />
              <span>{hasCurrentCell ? '定位本周' : '到最后一格'}</span>
            </button>
            <span id="past-only-help" className="sr-only">
              开启后未来周会收起，只留下已经走过的周；关闭后恢复显示未来周。
            </span>
          </div>
        </header>

        {!hasLogs && (
          <div className="empty-note">
            <span className="empty-note__mark" aria-hidden="true">
              <span />
            </span>
            <p>
              <strong>这一页还留着空白。</strong>
              还没有记录也没关系，从记下今天开始就好。
            </p>
            <button type="button" className="text-link" onClick={onGoRecord}>
              去记录今天
              <ArrowRightIcon size={14} />
            </button>
          </div>
        )}

        <div
          ref={scrollerRef}
          className={`calendar-scroller${pastOnly ? ' calendar-scroller--past-only' : ''}`}
          onScroll={(event) => {
            // 只给 CSS 一个“是否横向滚动过”的标记，用于让左侧年龄栏在滚动时盖住滑过的半列；不需要触发 React 重渲染。
            const scroller = event.currentTarget;
            scroller.dataset.scrolled = scroller.scrollLeft > 0 ? 'true' : 'false';
          }}
        >
          <LifeGrid
            weekZeroStart={stats.weekZeroStart}
            totalWeeks={stats.totalWeeks}
            currentWeekIndex={stats.currentWeekIndex}
            loggedWeeks={loggedWeeks}
            onOpenWeek={onOpenWeek}
          />
        </div>

        <footer className="calendar-footer">
          <p className="calendar-footer__hint">
            <span className="keycap" aria-hidden="true">
              ↑ ↓ ← →
            </span>
            方向键移动 · Enter / 空格 打开该周
          </p>
          <p className="calendar-footer__note">{futureNote}</p>
        </footer>
      </section>
    </section>
  );
}
