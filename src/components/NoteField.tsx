import { NOTE_MAX_LENGTH } from '../constants';

interface NoteFieldProps {
  id: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

/** 一句话笔记：展示 140 字计数，超限时计数与边框同步提醒，保存时仍会被校验拦截。 */
export function NoteField({ id, value, error, onChange }: NoteFieldProps) {
  const countId = `${id}-count`;
  const errorId = `${id}-error`;
  const overLimit = value.length > NOTE_MAX_LENGTH;
  return (
    <div className="field">
      <div className="field-label-row">
        <label className="field-label" htmlFor={id}>
          一句话笔记
          <span className="field-label__optional">选填</span>
        </label>
        <span
          id={countId}
          className={`note-count${overLimit ? ' is-over' : ''}`}
        >
          {value.length} / {NOTE_MAX_LENGTH} 字
        </span>
      </div>
      <textarea
        id={id}
        className="text-input note-input"
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="今天有什么想留下的一句话？"
        aria-invalid={error || overLimit ? true : undefined}
        aria-describedby={error ? `${countId} ${errorId}` : countId}
      />
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
