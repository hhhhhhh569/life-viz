import { useModal } from '../hooks/useModal';
import { parseLocalDate } from '../lib/date';
import { formatChineseDate, formatWeekdayLong } from '../lib/format';
import type { DayLogDraft, DayLogSubmitResult } from '../lib/logs';
import type { DayLog, ISODate, Settings } from '../lib/types';
import { DayLogForm } from './DayLogForm';
import { CloseIcon } from './icons';

interface DayEditorDialogProps {
  date: ISODate;
  settings: Settings;
  log?: DayLog;
  onSaveDayLog: (date: ISODate, draft: DayLogDraft) => DayLogSubmitResult;
  onClose: () => void;
}

/**
 * 从数据面板的像素图点开某一天时使用的编辑抽屉。
 * 它只负责模态外壳；真正的表单仍是记录页与周抽屉共用的 DayLogForm。
 */
export function DayEditorDialog({
  date,
  settings,
  log,
  onSaveDayLog,
  onClose,
}: DayEditorDialogProps) {
  const dialogRef = useModal<HTMLDivElement>(onClose, {
    initialFocusSelector: '.day-editor .drawer-form__title',
  });
  const dateObject = parseLocalDate(date);
  const dateLabel = dateObject
    ? `${formatChineseDate(dateObject)} ${formatWeekdayLong(dateObject)}`
    : date;

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <aside
        ref={dialogRef}
        className="week-drawer day-editor"
        role="dialog"
        aria-modal="true"
        aria-label={`编辑记录：${dateLabel}`}
        tabIndex={-1}
      >
        <span className="week-drawer__handle" aria-hidden="true" />
        <header className="day-editor__top">
          <span className="day-editor__kicker">数据面板 · 编辑一天</span>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="关闭记录编辑"
          >
            <CloseIcon size={20} />
          </button>
        </header>
        <div className="day-editor__body">
          <DayLogForm
            key={date}
            date={date}
            settings={settings}
            log={log}
            variant="drawer"
            autoFocus
            onSubmit={onSaveDayLog}
            onSaved={onClose}
            onCancel={onClose}
            cancelLabel="返回面板"
          />
        </div>
      </aside>
    </div>
  );
}
