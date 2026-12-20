import { useRef, type KeyboardEvent } from 'react';

export interface ScoreOption<T extends number> {
  value: T;
  label: string;
  emoji?: string;
}

interface ScorePickerProps<T extends number> {
  /** 整个选择器的 DOM id，提交出错时用它在页面里定位。 */
  id: string;
  /** 决定选项按钮 id：`${name}-option-${value}`。 */
  name: string;
  legend: string;
  hint?: string;
  options: ReadonlyArray<ScoreOption<T>>;
  value: T | null;
  onChange: (value: T | null) => void;
  variant: 'mood' | 'energy';
  error?: string;
}

/**
 * 心情 / 精力共用的 5 档单选控件：
 * - 使用 role="radiogroup" + role="radio" + aria-checked，键盘方向键可移动并选择；
 * - 已选中的项再点一次（或再按空格/回车）会取消，回到未选择；
 * - 每档都有文字标签、勾选符号和边框变化，不只依赖颜色区分。
 */
export function ScorePicker<T extends number>({
  id,
  name,
  legend,
  hint,
  options,
  value,
  onChange,
  variant,
  error,
}: ScorePickerProps<T>) {
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const tabStopIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const legendId = `${id}-legend`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (index + 1) % options.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (index - 1 + options.length) % options.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = options.length - 1;
        break;
      case ' ':
      case 'Enter':
        event.preventDefault();
        onChange(selectedIndex === index ? null : options[index].value);
        return;
      default:
        return;
    }
    event.preventDefault();
    const nextOption = options[nextIndex];
    onChange(nextOption.value);
    optionRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="score-field">
      <div className="field-label-row">
        <span className="field-label" id={legendId}>
          {legend}
          <span className="field-label__optional">选填</span>
        </span>
        {hint && (
          <span className="field-label__aside" id={hintId}>
            {hint}
          </span>
        )}
      </div>
      <div
        id={id}
        className={`score-options score-options--${variant}`}
        role="radiogroup"
        aria-labelledby={legendId}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
      >
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              id={`${name}-option-${option.value}`}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={index === tabStopIndex ? 0 : -1}
              className={`score-option score-option--${variant}${
                selected ? ' is-selected' : ''
              }`}
              onClick={() => onChange(selected ? null : option.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {variant === 'mood' && (
                <span className="score-option__emoji" aria-hidden="true">
                  {option.emoji}
                </span>
              )}
              {variant === 'energy' && (
                <span className="score-option__bars" aria-hidden="true">
                  {Array.from({ length: options.length }, (_, level) => (
                    <span
                      key={level}
                      className={level <= index ? 'is-on' : undefined}
                    />
                  ))}
                </span>
              )}
              <span className="score-option__label">{option.label}</span>
              <span className="score-option__check" aria-hidden="true">
                ✓
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
