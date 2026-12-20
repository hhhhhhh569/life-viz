import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ENERGY_OPTIONS,
  MOOD_OPTIONS,
  SLEEP_QUICK_HOURS,
  STUDY_QUICK_MINUTES,
} from '../constants';
import {
  dayLogToDraft,
  isDayLogDraftEmpty,
  type DayLogDraft,
  type DayLogDraftErrors,
  type DayLogSubmitResult,
} from '../lib/logs';
import type {
  DayLog,
  EnergyScore,
  ISODate,
  MoodScore,
  Settings,
} from '../lib/types';
import { DrawerFormHeader } from './DrawerFormHeader';
import { DurationField } from './DurationField';
import { focusFirstFormError } from './focusFirstFormError';
import { HabitCheckField } from './HabitCheckField';
import { NoteField } from './NoteField';
import { ScorePicker } from './ScorePicker';

interface DayLogFormProps {
  date: ISODate;
  settings: Settings;
  log?: DayLog;
  variant: 'today' | 'drawer';
  /** 抽屉里打开表单时把焦点移到标题，让读屏先听到“补记哪一天”。 */
  autoFocus?: boolean;
  onSubmit: (date: ISODate, draft: DayLogDraft) => DayLogSubmitResult;
  onSaved?: (result: {
    ok: true;
    action: 'created' | 'updated' | 'deleted';
  }) => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

/**
 * 记录页与周抽屉共用的同一个每日记录表单：所有字段选填，至少填一项才能保存；
 * 已有记录时自动回填，清空所有字段后保存会由纯逻辑层删除该日记录。
 * 表单只负责收集草稿与展示错误，校验、删除与落盘都由上层纯函数处理。
 */
export function DayLogForm({
  date,
  settings,
  log,
  variant,
  autoFocus = false,
  onSubmit,
  onSaved,
  onCancel,
  cancelLabel,
}: DayLogFormProps) {
  const idPrefix = `daylog-${variant}-${date}`;
  const [draft, setDraft] = useState<DayLogDraft>(() =>
    dayLogToDraft(log, settings.habits),
  );
  const [errors, setErrors] = useState<DayLogDraftErrors>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);

  // 外部记录变了（首次保存、修改、删除或跨午夜换了一天）时重新回填，清掉旧错误。
  // 保存失败时上层不改 data，log 引用不变，因此用户已经填的内容会原样保留。
  useEffect(() => {
    setDraft(dayLogToDraft(log, settings.habits));
    setErrors({});
  }, [date, log, settings.habits]);

  useEffect(() => {
    if (autoFocus) headingRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const hasExisting = Boolean(log);
  const draftEmpty = isDayLogDraftEmpty(draft);

  const clearError = (field?: keyof DayLogDraftErrors) => {
    setErrors((previous) => {
      if (Object.keys(previous).length === 0) return previous;
      const next = { ...previous };
      if (field) delete next[field];
      delete next.form;
      return next;
    });
  };

  const updateField = <K extends keyof DayLogDraft>(
    field: K,
    value: DayLogDraft[K],
    errorField?: keyof DayLogDraftErrors,
  ) => {
    setDraft((previous) => ({ ...previous, [field]: value }));
    clearError(errorField);
  };

  const handleHabitChange = (habitId: string, checked: boolean) => {
    setDraft((previous) => ({
      ...previous,
      habits: { ...previous.habits, [habitId]: checked },
    }));
    clearError('habits');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onSubmit(date, draft);
    if (result.ok) {
      setErrors({});
      onSaved?.(result);
      return;
    }
    setErrors(result.errors);
    focusFirstFormError(result.errors, idPrefix, formErrorRef);
  };

  const submitLabel =
    variant === 'today'
      ? '保存今天的记录'
      : hasExisting
        ? '保存修改'
        : '保存补记';

  return (
    <form
      className={`record-form record-form--${variant}`}
      onSubmit={handleSubmit}
      noValidate
    >
      {variant === 'drawer' && (
        <DrawerFormHeader
          date={date}
          hasExisting={hasExisting}
          headingRef={headingRef}
        />
      )}

      {errors.form && (
        <div
          ref={formErrorRef}
          id={`${idPrefix}-form-error`}
          className="form-banner form-banner--error record-form__error"
          role="alert"
          tabIndex={-1}
        >
          {errors.form}
        </div>
      )}

      <div className="record-form__fields">
        <ScorePicker<MoodScore>
          id={`${idPrefix}-mood`}
          name={`${idPrefix}-mood`}
          legend="心情"
          hint="选一档 · 再点一次可取消"
          options={MOOD_OPTIONS}
          value={draft.mood}
          onChange={(value) => updateField('mood', value, 'mood')}
          variant="mood"
          error={errors.mood}
        />
        <ScorePicker<EnergyScore>
          id={`${idPrefix}-energy`}
          name={`${idPrefix}-energy`}
          legend="精力"
          hint="5 档 · 再点一次可取消"
          options={ENERGY_OPTIONS}
          value={draft.energy}
          onChange={(value) => updateField('energy', value, 'energy')}
          variant="energy"
          error={errors.energy}
        />

        <div className="record-form__grid">
          <DurationField
            id={`${idPrefix}-sleep`}
            label="睡眠时长"
            hint="0–24 小时 · 步长 0.5"
            unit="小时"
            placeholder="例如 7.5"
            value={draft.sleepHours}
            quickValues={SLEEP_QUICK_HOURS}
            inputMode="decimal"
            min={0}
            max={24}
            step={0.5}
            error={errors.sleepHours}
            onChange={(value) => updateField('sleepHours', value, 'sleepHours')}
          />
          <DurationField
            id={`${idPrefix}-study`}
            label="学习时长"
            hint="0–1440 分钟 · 整数"
            unit="分钟"
            placeholder="例如 60"
            value={draft.studyMinutes}
            quickValues={STUDY_QUICK_MINUTES}
            inputMode="numeric"
            min={0}
            max={1440}
            step={1}
            error={errors.studyMinutes}
            onChange={(value) =>
              updateField('studyMinutes', value, 'studyMinutes')
            }
          />
        </div>

        <HabitCheckField
          idPrefix={idPrefix}
          habits={settings.habits}
          values={draft.habits}
          error={errors.habits}
          onChange={handleHabitChange}
        />

        <NoteField
          id={`${idPrefix}-note`}
          value={draft.note}
          error={errors.note}
          onChange={(value) => updateField('note', value, 'note')}
        />
      </div>

      <div className="record-form__actions">
        <button
          type="submit"
          className="button button--primary button--large record-form__submit"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            className="button button--ghost button--large record-form__cancel"
            onClick={onCancel}
          >
            {cancelLabel ?? '取消'}
          </button>
        )}
      </div>
      <p className="record-form__footnote">
        {hasExisting && draftEmpty
          ? '所有栏目都空着，保存后会删除这一天的记录。'
          : '全部选填，至少记下一项就能保存。'}
      </p>
    </form>
  );
}
