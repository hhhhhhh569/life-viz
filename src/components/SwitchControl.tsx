interface SwitchControlProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** 可见文字；不传时只有开关轨道，请记得传 ariaLabel。 */
  label?: string;
  ariaLabel: string;
  describedBy?: string;
  className?: string;
}

/** 原生 button + role="switch"：Enter 与空格都能切换，无需模拟点击。 */
export function SwitchControl({
  checked,
  onChange,
  label,
  ariaLabel,
  describedBy,
  className,
}: SwitchControlProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ? undefined : ariaLabel}
      aria-describedby={describedBy}
      className={`switch-control${checked ? ' is-on' : ''}${className ? ` ${className}` : ''}`}
      onClick={() => onChange(!checked)}
    >
      {label && <span className="switch-control__label">{label}</span>}
      <span className="switch-control__track" aria-hidden="true">
        <span className="switch-control__thumb" />
      </span>
    </button>
  );
}
