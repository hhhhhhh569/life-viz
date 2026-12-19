import { HABIT_NAME_MAX_LENGTH } from '../constants';
import type { HabitDraft } from '../lib/validation';

interface HabitFieldsProps {
  drafts: HabitDraft[];
  onNameChange: (index: number, name: string) => void;
  error?: string;
  idPrefix: string;
  caption?: string;
}

/** 引导页与设置页共用的 3 个习惯输入位，id 随草稿走，不随输入顺序变。 */
export function HabitFields({
  drafts,
  onNameChange,
  error,
  idPrefix,
  caption,
}: HabitFieldsProps) {
  const hintId = `${idPrefix}-habits-hint`;
  const errorId = `${idPrefix}-habits-error`;
  const describedBy = error ? errorId : caption ? hintId : undefined;

  return (
    <fieldset className="habit-fields">
      <legend className="field-label">想留意的习惯</legend>
      {caption && (
        <p className="field-hint" id={hintId}>
          {caption}
        </p>
      )}
      <div className="habit-fields__grid">
        {drafts.map((draft, index) => {
          const inputId = `${idPrefix}-habit-${index}`;
          return (
            <div className="habit-slot" key={draft.id}>
              <label className="habit-slot__label" htmlFor={inputId}>
                习惯 {index + 1}
              </label>
              <input
                id={inputId}
                className="text-input"
                type="text"
                value={draft.name}
                onChange={(event) => onNameChange(index, event.target.value)}
                placeholder="可留空"
                maxLength={HABIT_NAME_MAX_LENGTH}
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
              />
            </div>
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
