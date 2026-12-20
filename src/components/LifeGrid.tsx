import {
  Fragment,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
} from 'react';
import { WEEKS_PER_YEAR } from '../constants';
import { addDays } from '../lib/date';
import {
  formatChineseDate,
  formatNumber,
} from '../lib/format';
import { useFutureVeil } from '../hooks/useFutureVeil';
import {
  getWeekStart,
  getWeekStatus,
  type WeekStatus,
} from '../lib/life';

interface LifeGridProps {
  weekZeroStart: Date;
  totalWeeks: number;
  currentWeekIndex: number;
  /** 含有真实记录的周索引；只有这些小格子会重渲染并显示“有记录”标记。 */
  loggedWeeks?: ReadonlySet<number>;
  onOpenWeek: (weekIndex: number) => void;
}

interface GridCell {
  index: number;
  row: number;
  col: number;
  status: WeekStatus;
  ariaLabel: string;
}

const STATUS_TEXT: Record<WeekStatus, string> = {
  past: '已走过',
  current: '本周',
  future: '未来',
};

interface WeekCellProps {
  index: number;
  status: WeekStatus;
  baseLabel: string;
  logged: boolean;
  tabbable: boolean;
}

/**
 * 单个周格单独 memo：保存一条记录时，只有“有记录”标记发生变化的那几格重渲染，
 * 其余 4,000 多格保持不动；点击与键盘仍由网格容器统一委托。
 */
const WeekCell = memo(function WeekCell({
  index,
  status,
  baseLabel,
  logged,
  tabbable,
}: WeekCellProps) {
  return (
    <button
      type="button"
      className={`week-cell week-cell--${status}${
        logged ? ' week-cell--logged' : ''
      }`}
      data-week-index={index}
      data-logged={logged ? 'true' : undefined}
      aria-label={logged ? `${baseLabel}，已有记录` : baseLabel}
      tabIndex={tabbable ? 0 : -1}
    >
      {logged && <span className="week-cell__log-mark" aria-hidden="true" />}
    </button>
  );
});

function LifeGridComponent({
  weekZeroStart,
  totalWeeks,
  currentWeekIndex,
  loggedWeeks,
  onOpenWeek,
}: LifeGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const veilRects = useFutureVeil(gridRef, currentWeekIndex, totalWeeks);

  /** 整张网格只构建一次数据；切换「只看已走过」不会触发这里重算。 */
  const cells = useMemo<GridCell[]>(() => {
    const list: GridCell[] = [];
    for (let index = 0; index < totalWeeks; index += 1) {
      const row = Math.floor(index / WEEKS_PER_YEAR);
      const col = index % WEEKS_PER_YEAR;
      const status = getWeekStatus(index, currentWeekIndex);
      const start = getWeekStart(weekZeroStart, index);
      const end = addDays(start, 6);
      list.push({
        index,
        row,
        col,
        status,
        ariaLabel: `第 ${formatNumber(index + 1)} 周，${formatNumber(row)} 岁，${formatChineseDate(start)}至${formatChineseDate(end)}，${STATUS_TEXT[status]}`,
      });
    }
    return list;
  }, [weekZeroStart, totalWeeks, currentWeekIndex]);

  const initialTabStop = Math.min(
    Math.max(currentWeekIndex, 0),
    Math.max(totalWeeks - 1, 0),
  );
  // 用状态记录唯一的 Tab 停靠格，方向键移动时只让新旧两格重渲染，不触碰整张网格。
  const [tabStop, setTabStop] = useState(initialTabStop);
  useEffect(() => {
    setTabStop(initialTabStop);
  }, [initialTabStop]);

  // 点击事件委托在容器上：4,420 个格子共享一个处理器，不给每格单独挂监听。
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      '[data-week-index]',
    );
    if (!button || !gridRef.current?.contains(button)) return;
    const index = Number(button.dataset.weekIndex);
    if (Number.isInteger(index)) onOpenWeek(index);
  };

  // roving tabindex：整张网格只占一个 Tab 停靠点，方向键在格子间移动。
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>(
      '[data-week-index]',
    );
    if (!target) return;
    const index = Number(target.dataset.weekIndex);
    if (Number.isInteger(index)) {
      setTabStop((previous) => (previous === index ? previous : index));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>(
      '[data-week-index]',
    );
    if (!target || !gridRef.current?.contains(target)) return;

    const index = Number(target.dataset.weekIndex);
    const col = index % WEEKS_PER_YEAR;
    const rowStart = index - col;
    // 通过 DOM 读取开关状态，避免为了一个导航上限把 4,420 个格子全部重渲染。
    const frame = gridRef.current.closest<HTMLElement>('[data-show-future]');
    const showFuture = frame?.dataset.showFuture !== 'false';
    const lastAllowed = Math.max(
      0,
      Math.min(
        totalWeeks - 1,
        showFuture ? totalWeeks - 1 : Math.min(currentWeekIndex, totalWeeks - 1),
      ),
    );

    let next = index;
    switch (event.key) {
      case 'ArrowRight':
        next = col < WEEKS_PER_YEAR - 1 ? Math.min(index + 1, lastAllowed) : index;
        break;
      case 'ArrowLeft':
        next = col > 0 ? Math.max(index - 1, 0) : index;
        break;
      case 'ArrowDown':
        next = Math.min(index + WEEKS_PER_YEAR, lastAllowed);
        break;
      case 'ArrowUp':
        next = Math.max(index - WEEKS_PER_YEAR, 0);
        break;
      case 'PageDown':
        next = Math.min(index + WEEKS_PER_YEAR * 5, lastAllowed);
        break;
      case 'PageUp':
        next = Math.max(index - WEEKS_PER_YEAR * 5, 0);
        break;
      case 'Home':
        next = Math.min(rowStart, lastAllowed);
        break;
      case 'End':
        next = Math.min(rowStart + WEEKS_PER_YEAR - 1, lastAllowed);
        break;
      default:
        return;
    }

    event.preventDefault();
    if (next === index) return;
    gridRef.current
      .querySelector<HTMLButtonElement>(`[data-week-index="${next}"]`)
      ?.focus();
  };

  return (
    <div
      ref={gridRef}
      className="life-grid"
      role="group"
      aria-label={`人生周历，每格代表一周，每行代表一岁，共 ${formatNumber(totalWeeks)} 格。使用方向键移动，按回车或空格打开所选周。`}
      onClick={handleClick}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
    >
      {cells.map((cell) => (
        <Fragment key={cell.index}>
          {cell.col === 0 && (
            <span
              className={`age-label${cell.row % 10 === 0 ? ' age-label--decade' : ''}`}
              aria-hidden="true"
            >
              {formatNumber(cell.row)}
              <span className="age-label__unit">岁</span>
            </span>
          )}
          <WeekCell
            index={cell.index}
            status={cell.status}
            baseLabel={cell.ariaLabel}
            logged={loggedWeeks?.has(cell.index) ?? false}
            tabbable={cell.index === tabStop}
          />
        </Fragment>
      ))}
      {/*
        开启“只看已走过”时，用一张与纸面同色的“幕布”盖住未来区域。
        它只改一个元素的透明度，不会让 3,000 多个未来格逐一重算样式或重绘。
      */}
      {veilRects.map((rect, index) => (
        <span
          key={index}
          className="future-veil"
          aria-hidden="true"
          style={{
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }}
        />
      ))}
    </div>
  );
}

export const LifeGrid = memo(LifeGridComponent);
