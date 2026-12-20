import type { HabitDef } from '../lib/types';

interface HabitCheckFieldProps {
  idPrefix: string;
  habits: ReadonlyArray<HabitDef>;
  values: Record<string, boolean>;
  error?: string;
  onChange: (habitId: string, checked: boolean) => void;
}

/** 记录表单里的习惯勾选：名称与稳定 id 都来自设置，只提交勾上的项。 */
export function HabitCheckField({
  idPrefix,
  habits,
  values,
  error,
  onChange,
}: HabitCheckFieldProps) {
  const errorId = `${idPrefix}-habits-error`;
  return (
    <fieldset
      className="habit-check-field"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="field-label">
        习惯
        <span className="field-label__optional">选填</span>
      </legend>
      <p className="field-hint">做到了就勾上；最多 3 个，都是选填。</p>
      <div className="habit-check-grid">
        {habits.map((habit, index) => {
          const inputId = `${idPrefix}-habit-${index}`;
          const checked = values[habit.id] === true;
          return (
            <label
              key={habit.id}
              htmlFor={inputId}
              className={`habit-check${checked ? ' is-checked' : ''}`}
            >
              <input
                id={inputId}
                className="habit-check__input"
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(habit.id, event.target.checked)}
                aria-invalid={error ? true : undefined}
              />
              <span className="habit-check__name">{habit.name}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
