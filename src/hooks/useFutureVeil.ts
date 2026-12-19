import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';
import { WEEKS_PER_YEAR } from '../constants';

export interface VeilRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * 量出未来区域的 L 形遮罩：本周行从下一格到行尾 + 其余所有完整行。
 * 遮罩只负责“盖住”未来周，不参与网格自动排布，所以不会挤动 4,420 个格子。
 */
export function useFutureVeil(
  gridRef: RefObject<HTMLDivElement | null>,
  currentWeekIndex: number,
  totalWeeks: number,
): VeilRect[] {
  const [veilRects, setVeilRects] = useState<VeilRect[]>([]);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const measure = () => {
      const firstFutureIndex = currentWeekIndex + 1;
      if (currentWeekIndex < 0 || firstFutureIndex >= totalWeeks) {
        setVeilRects([]);
        return;
      }
      const gridBox = grid.getBoundingClientRect();
      const rectForRange = (startIndex: number, endIndex: number): VeilRect | null => {
        const firstCell = grid.querySelector<HTMLElement>(
          `.week-cell[data-week-index="${startIndex}"]`,
        );
        const lastCell = grid.querySelector<HTMLElement>(
          `.week-cell[data-week-index="${endIndex}"]`,
        );
        if (!firstCell || !lastCell) return null;
        const firstBox = firstCell.getBoundingClientRect();
        const lastBox = lastCell.getBoundingClientRect();
        return {
          left: firstBox.left - gridBox.left,
          top: firstBox.top - gridBox.top,
          width: lastBox.right - firstBox.left,
          height: lastBox.bottom - firstBox.top,
        };
      };

      const firstRow = Math.floor(firstFutureIndex / WEEKS_PER_YEAR);
      const rowEnd = Math.min((firstRow + 1) * WEEKS_PER_YEAR - 1, totalWeeks - 1);
      const nextRects: VeilRect[] = [];
      const rowRect = rectForRange(firstFutureIndex, rowEnd);
      if (rowRect) nextRects.push(rowRect);
      if (rowEnd + 1 < totalWeeks) {
        const belowRect = rectForRange(rowEnd + 1, totalWeeks - 1);
        if (belowRect) nextRects.push(belowRect);
      }

      setVeilRects((previous) => {
        if (previous.length !== nextRects.length) return nextRects;
        const unchanged = previous.every(
          (rect, index) =>
            Math.abs(rect.left - nextRects[index].left) < 0.25 &&
            Math.abs(rect.top - nextRects[index].top) < 0.25 &&
            Math.abs(rect.width - nextRects[index].width) < 0.25 &&
            Math.abs(rect.height - nextRects[index].height) < 0.25,
        );
        return unchanged ? previous : nextRects;
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [gridRef, currentWeekIndex, totalWeeks]);

  return veilRects;
}
