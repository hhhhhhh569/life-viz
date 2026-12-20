import type { ReactNode } from 'react';

interface ChartEmptyProps {
  variant: 'bars' | 'lines' | 'compare';
  title: string;
  note: string;
  action?: ReactNode;
}

function EmptyArt({ variant }: { variant: ChartEmptyProps['variant'] }) {
  if (variant === 'compare') {
    return (
      <svg viewBox="0 0 120 60" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => {
          const row = Math.floor(index / 7);
          const col = index % 7;
          return (
            <rect
              key={index}
              x={13 + col * 14}
              y={12 + row * 21}
              width="9"
              height="9"
              rx="2.6"
              className="chart-empty__outline"
            />
          );
        })}
      </svg>
    );
  }

  if (variant === 'lines') {
    return (
      <svg viewBox="0 0 120 60" aria-hidden="true">
        <path d="M14 12v38h92" className="chart-empty__axis" />
        <path d="M24 40h78M24 28h78M24 16h78" className="chart-empty__grid" />
        <path
          d="M28 38c9-10 15-15 23-11M64 29c8-5 13-13 24-9"
          className="chart-empty__stroke"
        />
        <circle cx="28" cy="38" r="3.4" className="chart-empty__dot" />
        <circle cx="51" cy="27" r="3.4" className="chart-empty__dot" />
        <circle cx="64" cy="29" r="3.4" className="chart-empty__dot chart-empty__dot--hollow" />
        <circle cx="88" cy="20" r="3.4" className="chart-empty__dot chart-empty__dot--hollow" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 60" aria-hidden="true">
      <path d="M14 12v38h92" className="chart-empty__axis" />
      {[32, 50, 68, 86].map((x, index) => (
        <rect
          key={x}
          x={x}
          y={38 - index * 5}
          width="9"
          height={12 + index * 5}
          rx="2.6"
          className="chart-empty__outline"
        />
      ))}
    </svg>
  );
}

/** 各图表模块共用的友好空状态：不画假柱子，也不显示 0 或 NaN。 */
export function ChartEmpty({ variant, title, note, action }: ChartEmptyProps) {
  return (
    <div className={`chart-empty chart-empty--${variant}`} role="note">
      <div className="chart-empty__art">
        <EmptyArt variant={variant} />
      </div>
      <div className="chart-empty__copy">
        <p className="chart-empty__title">{title}</p>
        <p className="chart-empty__note">{note}</p>
        {action && <div className="chart-empty__action">{action}</div>}
      </div>
    </div>
  );
}
