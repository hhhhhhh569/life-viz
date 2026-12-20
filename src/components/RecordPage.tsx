import { formatLocalDate } from '../lib/date';
import {
  formatChineseDate,
  formatWeekdayLong,
} from '../lib/format';
import type {
  DayLogDraft,
  DayLogSubmitResult,
} from '../lib/logs';
import type { DayLog, ISODate, Settings } from '../lib/types';
import { DayLogForm } from './DayLogForm';
import { ArrowRightIcon, LockIcon } from './icons';

interface RecordPageProps {
  settings: Settings;
  today: Date;
  todayLog?: DayLog;
  onSaveDayLog: (date: ISODate, draft: DayLogDraft) => DayLogSubmitResult;
  onGoCalendar: () => void;
}

/** 记录页：固定编辑“今天”，与周抽屉共用同一个 DayLogForm。 */
export function RecordPage({
  settings,
  today,
  todayLog,
  onSaveDayLog,
  onGoCalendar,
}: RecordPageProps) {
  const todayISO = formatLocalDate(today);
  const recorded = Boolean(todayLog);

  return (
    <section
      id="panel-record"
      className="record-page"
      role="tabpanel"
      aria-labelledby="tab-record"
      tabIndex={-1}
    >
      <header className="record-page__intro">
        <div className="record-page__heading">
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            今日记录 · DAILY NOTE
          </p>
          <h1 className="page-title">把今天，轻轻记上一笔。</h1>
          <p className="page-lede">不用填满每一栏，只记一项也足够。</p>
        </div>
        <div
          className={`record-status${recorded ? ' is-recorded' : ''}`}
          role="status"
        >
          <span className="record-status__mark" aria-hidden="true" />
          <span className="record-status__text">
            {recorded ? '今天已记录 · 可随时修改' : '今天还没记录 · 填一项就可以'}
          </span>
          <span className="record-status__date">
            {formatChineseDate(today)} · {formatWeekdayLong(today)}
          </span>
        </div>
      </header>

      <div className="record-layout">
        <div className="record-card">
          <DayLogForm
            date={todayISO}
            settings={settings}
            log={todayLog}
            variant="today"
            onSubmit={onSaveDayLog}
          />
        </div>

        <aside className="record-aside" aria-label="记录小提示">
          <p className="record-aside__kicker">A GENTLE NOTE</p>
          <h2 className="record-aside__title">记录不是考试，慢慢来。</h2>
          <ul className="record-aside__list">
            <li>六栏全部选填，至少记下一项就能保存。</li>
            <li>点亮的心情或精力，再点一次就可以取消。</li>
            <li>已保存的记录会自动回填，清空某栏再保存就会去掉它。</li>
            <li>想补记过去：到周历里点开那一周，再点某一天。</li>
          </ul>
          <button
            type="button"
            className="text-link record-aside__link"
            onClick={onGoCalendar}
          >
            去周历补记过去
            <ArrowRightIcon size={14} />
          </button>
          <p className="record-aside__privacy">
            <LockIcon size={15} />
            只保存在这台设备的浏览器里，不会上传。
          </p>
        </aside>
      </div>
    </section>
  );
}
