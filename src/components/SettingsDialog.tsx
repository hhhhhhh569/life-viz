import { useState, type FormEvent } from 'react';
import { MAX_LIFE_EXPECTANCY, MIN_LIFE_EXPECTANCY } from '../constants';
import { useModal } from '../hooks/useModal';
import { formatLocalDate } from '../lib/date';
import { createHabitDraftSlots } from '../lib/settings';
import type { SaveResult } from '../lib/storage';
import type { Settings } from '../lib/types';
import {
  validateSettingsInput,
  type HabitDraft,
  type SettingsErrors,
} from '../lib/validation';
import { HabitFields } from './HabitFields';
import { CloseIcon } from './icons';
import { SettingsAboutData, type SettingsAboutDataProps } from './SettingsAboutData';
import { SwitchControl } from './SwitchControl';

interface SettingsDialogProps {
  settings: Settings;
  today: Date;
  onClose: () => void;
  onSave: (nextSettings: Settings) => SaveResult;
  /** 数据管理（导出/导入/清空）的回调，由 App 提供。 */
  dataActions: SettingsAboutDataProps['dataActions'];
}

export function SettingsDialog({
  settings,
  today,
  onClose,
  onSave,
  dataActions,
}: SettingsDialogProps) {
  const dialogRef = useModal<HTMLDivElement>(onClose);
  const [birthDate, setBirthDate] = useState(settings.birthDate);
  const [lifeExpectancyYears, setLifeExpectancyYears] = useState(
    String(settings.lifeExpectancyYears),
  );
  const [habits, setHabits] = useState<HabitDraft[]>(() =>
    createHabitDraftSlots(settings),
  );
  const [showFuture, setShowFuture] = useState(settings.showFuture);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const todayISO = formatLocalDate(today);

  const clearError = (field: keyof SettingsErrors) => {
    setFormError(null);
    setErrors((previous) => {
      if (!previous[field]) return previous;
      return { ...previous, [field]: undefined };
    });
  };

  const handleHabitNameChange = (index: number, name: string) => {
    setHabits((previous) =>
      previous.map((habit, habitIndex) =>
        habitIndex === index ? { ...habit, name } : habit,
      ),
    );
    clearError('habits');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateSettingsInput(
      {
        birthDate,
        lifeExpectancyYears,
        habits,
        showFuture,
        onboarded: settings.onboarded,
      },
      today,
    );
    setErrors(result.errors);
    setFormError(null);

    if (!result.settings) {
      const firstInvalidId = result.errors.birthDate
        ? 'settings-birth-date'
        : result.errors.lifeExpectancyYears
          ? 'settings-life-years'
          : 'settings-habit-0';
      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidId)?.focus();
      });
      return;
    }

    const saveResult = onSave(result.settings);
    if (!saveResult.ok) {
      setFormError(saveResult.error);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          // 阻止遮罩抢走焦点：关闭后 useModal 会把焦点还给设置按钮。
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
      >
        <header className="settings-dialog__header">
          <div>
            <p className="section-kicker">PREFERENCES</p>
            <h2 id="settings-title">设置</h2>
            <p>把周历调整成更适合你的样子，改动保存后才生效。</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭设置">
            <CloseIcon size={20} />
          </button>
        </header>

        <form className="settings-form" onSubmit={handleSubmit} noValidate>
          <div className="settings-form__body">
            <section className="settings-section" aria-labelledby="settings-life-title">
              <div className="settings-section__heading">
                <h3 id="settings-life-title">你的周历</h3>
                <p>它只决定这张纸的形状，不预测任何未来。</p>
              </div>

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="settings-birth-date">
                    出生日期
                  </label>
                  <input
                    id="settings-birth-date"
                    className="text-input"
                    type="date"
                    value={birthDate}
                    max={todayISO}
                    onChange={(event) => {
                      setBirthDate(event.target.value);
                      clearError('birthDate');
                    }}
                    aria-required="true"
                    aria-invalid={errors.birthDate ? true : undefined}
                    aria-describedby={errors.birthDate ? 'settings-birth-error' : undefined}
                  />
                  {errors.birthDate && (
                    <p className="field-error" id="settings-birth-error" role="alert">
                      {errors.birthDate}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="settings-life-years">
                    预期寿命
                  </label>
                  <div className="input-with-unit">
                    <input
                      id="settings-life-years"
                      className="text-input"
                      type="number"
                      inputMode="numeric"
                      min={MIN_LIFE_EXPECTANCY}
                      max={MAX_LIFE_EXPECTANCY}
                      step={1}
                      value={lifeExpectancyYears}
                      onChange={(event) => {
                        setLifeExpectancyYears(event.target.value);
                        clearError('lifeExpectancyYears');
                      }}
                      aria-invalid={errors.lifeExpectancyYears ? true : undefined}
                      aria-describedby={
                        errors.lifeExpectancyYears ? 'settings-years-error' : 'settings-years-hint'
                      }
                    />
                    <span className="input-with-unit__suffix" aria-hidden="true">
                      岁
                    </span>
                  </div>
                  {errors.lifeExpectancyYears ? (
                    <p className="field-error" id="settings-years-error" role="alert">
                      {errors.lifeExpectancyYears}
                    </p>
                  ) : (
                    <p className="field-hint" id="settings-years-hint">
                      50–120 的整数，需要大于已活满的年龄。
                    </p>
                  )}
                </div>
              </div>

              <HabitFields
                drafts={habits}
                onNameChange={handleHabitNameChange}
                error={errors.habits}
                idPrefix="settings"
                caption="1–3 个；只改名字不会丢历史记录，清空一项可停用它。"
              />

              <div className="setting-row">
                <div className="setting-row__copy">
                  <p className="setting-row__title" id="settings-future-label">
                    默认显示未来周
                  </p>
                  <p className="setting-row__hint" id="settings-future-hint">
                    开启时未来周为空心细框；关闭后周历只突出已经走过的周，未来周会收起。
                  </p>
                </div>
                <SwitchControl
                  checked={showFuture}
                  onChange={setShowFuture}
                  ariaLabel="默认显示未来周"
                  describedBy="settings-future-hint"
                />
              </div>
            </section>

            <SettingsAboutData dataActions={dataActions} />
          </div>

          <footer className="settings-form__footer">
            {formError ? (
              <p className="form-error" role="alert">
                {formError}
              </p>
            ) : (
              <p className="settings-form__note">改动只保存在这台设备。</p>
            )}
            <div className="settings-form__actions">
              <button type="button" className="button button--secondary" onClick={onClose}>
                取消
              </button>
              <button type="submit" className="button button--primary">
                保存设置
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
