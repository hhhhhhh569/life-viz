import { useState, type FormEvent } from 'react';
import {
  APP_NAME,
  APP_TAGLINE,
  DEFAULT_LIFE_EXPECTANCY,
  MAX_LIFE_EXPECTANCY,
  MIN_LIFE_EXPECTANCY,
} from '../constants';
import { formatLocalDate } from '../lib/date';
import {
  createDefaultHabitDrafts,
  createHabitDraftSlots,
} from '../lib/settings';
import type { SaveResult } from '../lib/storage';
import type { Settings } from '../lib/types';
import {
  validateSettingsInput,
  type HabitDraft,
  type SettingsErrors,
} from '../lib/validation';
import { HabitFields } from './HabitFields';
import { ArrowRightIcon, BrandMark, LockIcon } from './icons';
import { WelcomeMosaic } from './WelcomeMosaic';

interface OnboardingProps {
  today: Date;
  initialWarning: string | null;
  /** 若 localStorage 里已有合法但尚未完成引导的数据，用它预填。 */
  initialSettings: Settings | null;
  onSubmit: (settings: Settings) => SaveResult;
}

export function Onboarding({
  today,
  initialWarning,
  initialSettings,
  onSubmit,
}: OnboardingProps) {
  const [birthDate, setBirthDate] = useState(initialSettings?.birthDate ?? '');
  const [lifeExpectancyYears, setLifeExpectancyYears] = useState(
    String(initialSettings?.lifeExpectancyYears ?? DEFAULT_LIFE_EXPECTANCY),
  );
  const [habits, setHabits] = useState<HabitDraft[]>(() =>
    initialSettings ? createHabitDraftSlots(initialSettings) : createDefaultHabitDrafts(),
  );
  const [showFuture] = useState(initialSettings?.showFuture ?? true);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const todayISO = formatLocalDate(today);
  const birthErrorId = 'onboarding-birth-error';
  const yearsErrorId = 'onboarding-years-error';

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
        onboarded: true,
      },
      today,
    );
    setErrors(result.errors);
    setFormError(null);

    if (!result.settings) {
      const firstInvalidId = result.errors.birthDate
        ? 'onboarding-birth-date'
        : result.errors.lifeExpectancyYears
          ? 'onboarding-life-years'
          : 'onboarding-habit-0';
      window.requestAnimationFrame(() => {
        document.getElementById(firstInvalidId)?.focus();
      });
      return;
    }

    const saveResult = onSubmit(result.settings);
    if (!saveResult.ok) {
      setFormError(saveResult.error);
    }
  };

  return (
    <main id="main-content" className="onboarding" tabIndex={-1}>
      <div className="onboarding__frame">
        <section className="onboarding__story" aria-labelledby="onboarding-title">
          <div className="onboarding__brand">
            <BrandMark size={30} />
            <span>{APP_NAME}</span>
          </div>
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            A GENTLE CALENDAR FOR YOUR LIFE
          </p>
          <h1 id="onboarding-title" className="onboarding__title">
            把一生，
            <br />
            画成一张<span className="onboarding__title-accent">周历</span>。
          </h1>
          <p className="onboarding__lede">{APP_TAGLINE}</p>
          <WelcomeMosaic />
          <div className="privacy-note privacy-note--story">
            <span className="privacy-note__icon">
              <LockIcon size={18} />
            </span>
            <div>
              <p>数据只保存在这台设备的浏览器里，不上传。</p>
              <p className="privacy-note__sub">无需账号 · 没有云端 · 不加载追踪脚本</p>
            </div>
          </div>
        </section>

        <section className="onboarding__form-panel" aria-labelledby="onboarding-form-title">
          <header className="onboarding__form-head">
            <p className="section-kicker">START HERE</p>
            <h2 id="onboarding-form-title">先认识一下你</h2>
            <p>只需要几项信息，之后都可以在设置里修改。</p>
          </header>

          {initialWarning && (
            <div className="form-banner form-banner--warning" role="alert">
              <strong>没有读到之前的本机数据。</strong>
              <span>{initialWarning} 继续开始会重新写入本机记录。</span>
            </div>
          )}

          <form className="onboarding__form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="form-banner form-banner--error" role="alert">
                {formError}
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="onboarding-birth-date">
                出生日期
                <span className="field-label__optional">必填</span>
              </label>
              <input
                id="onboarding-birth-date"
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
                aria-describedby={errors.birthDate ? birthErrorId : 'onboarding-birth-hint'}
              />
              <p className="field-hint" id="onboarding-birth-hint">
                按你所在时区的日历日填写，不能晚于今天。
              </p>
              {errors.birthDate && (
                <p className="field-error" id={birthErrorId} role="alert">
                  {errors.birthDate}
                </p>
              )}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="onboarding-life-years">
                预期寿命
              </label>
              <div className="input-with-unit">
                <input
                  id="onboarding-life-years"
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
                    errors.lifeExpectancyYears ? yearsErrorId : 'onboarding-years-hint'
                  }
                />
                <span className="input-with-unit__suffix" aria-hidden="true">
                  岁
                </span>
              </div>
              <p className="field-hint" id="onboarding-years-hint">
                50–120 的整数，默认 85。它只是周历的行数，不是寿命或健康预测。
              </p>
              {errors.lifeExpectancyYears && (
                <p className="field-error" id={yearsErrorId} role="alert">
                  {errors.lifeExpectancyYears}
                </p>
              )}
            </div>

            <HabitFields
              drafts={habits}
              onNameChange={handleHabitNameChange}
              error={errors.habits}
              idPrefix="onboarding"
              caption="最多 3 个，可改名或留空，至少保留一个；以后改名不会丢历史记录。"
            />

            <button type="submit" className="button button--primary button--large onboarding__submit">
              <span>开始记录</span>
              <ArrowRightIcon size={18} />
            </button>
          </form>

          <p className="onboarding__footnote">
            慢慢来，日子是一周一周展开的。
          </p>
        </section>
      </div>
      <p className="onboarding__smallprint">
        {APP_NAME} · 不联网的本地手账，数据始终由你保管
      </p>
    </main>
  );
}
