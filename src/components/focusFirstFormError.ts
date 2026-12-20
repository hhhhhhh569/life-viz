import type { RefObject } from 'react';
import type { DayLogDraftErrors } from '../lib/logs';

/**
 * 提交失败后把焦点移到第一个出错控件；若只有表单级错误（至少记一项、存储失败等），
 * 则聚焦错误提示本身。放到 requestAnimationFrame 里等错误 DOM 与 aria-invalid 渲染完成。
 */
export function focusFirstFormError(
  errors: DayLogDraftErrors,
  idPrefix: string,
  formErrorRef: RefObject<HTMLElement | null>,
): void {
  window.requestAnimationFrame(() => {
    const firstField: keyof DayLogDraftErrors | null = errors.mood
      ? 'mood'
      : errors.energy
        ? 'energy'
        : errors.sleepHours
          ? 'sleepHours'
          : errors.studyMinutes
            ? 'studyMinutes'
            : errors.habits
              ? 'habits'
              : errors.note
                ? 'note'
                : null;
    if (firstField === 'mood' || firstField === 'energy') {
      document
        .querySelector<HTMLElement>(
          `#${idPrefix}-${firstField} [role="radio"][tabindex="0"]`,
        )
        ?.focus();
    } else if (firstField === 'habits') {
      document.getElementById(`${idPrefix}-habit-0`)?.focus();
    } else if (firstField) {
      const targetId =
        firstField === 'sleepHours'
          ? `${idPrefix}-sleep`
          : firstField === 'studyMinutes'
            ? `${idPrefix}-study`
            : `${idPrefix}-${firstField}`;
      document.getElementById(targetId)?.focus();
    } else {
      formErrorRef.current?.focus();
    }
  });
}
