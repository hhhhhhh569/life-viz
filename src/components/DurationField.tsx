interface DurationFieldProps {
  id: string;
  label: string;
  hint: string;
  unit: string;
  placeholder: string;
  value: string;
  quickValues: ReadonlyArray<number>;
  inputMode: 'decimal' | 'numeric';
  min: number;
  max: number;
  step: number;
  error?: string;
  onChange: (value: string) => void;
}

/** 睡眠 / 学习时长共用的数字输入 + 快捷值按钮；快捷值只是填入输入框，仍可手动改写。 */
export function DurationField({
  id,
  label,
  hint,
  unit,
  placeholder,
  value,
  quickValues,
  inputMode,
  min,
  max,
  step,
  error,
  onChange,
}: DurationFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <div className="field-label-row">
        <label className="field-label" htmlFor={id}>
          {label}
          <span className="field-label__optional">选填</span>
        </label>
        <span className="field-label__aside">{hint}</span>
      </div>
      <div className="duration-control">
        <div className="input-with-unit duration-control__input">
          <input
            id={id}
            className="text-input"
            type="number"
            inputMode={inputMode}
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <span className="input-with-unit__suffix">{unit}</span>
        </div>
        <div className="quick-values" role="group" aria-label={`${label}快捷值`}>
          {quickValues.map((quick) => {
            const trimmed = value.trim();
            const active = trimmed !== '' && Number(trimmed) === quick;
            return (
              <button
                key={quick}
                type="button"
                className={`quick-value${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => onChange(String(quick))}
              >
                {quick} {unit}
              </button>
            );
          })}
        </div>
      </div>
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
