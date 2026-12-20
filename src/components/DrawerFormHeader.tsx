import type { RefObject } from 'react';
import { parseLocalDate } from '../lib/date';
import { formatChineseDate, formatWeekdayLong } from '../lib/format';

interface DrawerFormHeaderProps {
  date: string;
  hasExisting: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

/** 抽屉内补记表单的标题区：让用户一眼知道正在补记哪一天。 */
export function DrawerFormHeader({
  date,
  hasExisting,
  headingRef,
}: DrawerFormHeaderProps) {
  const dateObject = parseLocalDate(date);
  return (
    <header className="drawer-form__head">
      <p className="drawer-form__eyebrow">
        {dateObject
          ? `${formatWeekdayLong(dateObject)} · ${formatChineseDate(dateObject)}`
          : date}
      </p>
      <h3 ref={headingRef} tabIndex={-1} className="drawer-form__title">
        {hasExisting ? '编辑这一天的记录' : '补记这一天'}
      </h3>
      <p className="drawer-form__lead">
        {hasExisting
          ? '改一改，或者清空所有栏目后保存来删除。'
          : '只填一项也可以，慢慢补上。'}
      </p>
    </header>
  );
}
