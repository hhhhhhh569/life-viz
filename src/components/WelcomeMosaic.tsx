const COLS = 13;
const ROWS = 8;
const TOTAL = COLS * ROWS;
const PAST_COUNT = 47;
const CELL = 14;
const GAP = 6;
const OFFSET_X = 26;
const OFFSET_Y = 23;

interface MosaicCell {
  index: number;
  x: number;
  y: number;
  tone: 'clay' | 'clay-soft' | 'amber' | 'current' | 'future';
}

/** 静态装饰画：模拟一张已经走过一小半、其余留给未来的周历纸卡。 */
function buildCells(): MosaicCell[] {
  return Array.from({ length: TOTAL }, (_, index) => {
    const row = Math.floor(index / COLS);
    const col = index % COLS;
    let tone: MosaicCell['tone'];
    if (index < PAST_COUNT) {
      if (index < 18) tone = 'clay';
      else if (index < 34) tone = 'clay-soft';
      else tone = 'amber';
    } else if (index === PAST_COUNT) {
      tone = 'current';
    } else {
      tone = 'future';
    }
    return {
      index,
      x: OFFSET_X + col * (CELL + GAP),
      y: OFFSET_Y + row * (CELL + GAP),
      tone,
    };
  });
}

const MOSAIC_CELLS = buildCells();

export function WelcomeMosaic() {
  return (
    <div className="welcome-art" aria-hidden="true">
      <div className="welcome-art__glow" />
      <div className="welcome-art__card">
        <svg className="welcome-mosaic" viewBox="0 0 328 202" focusable="false">
          <rect className="welcome-mosaic__paper" x="1" y="1" width="326" height="200" rx="16" />
          <path className="welcome-mosaic__rule" d="M26 15h54" />
          {MOSAIC_CELLS.map((cell) => {
            if (cell.tone === 'current') {
              return (
                <g key={cell.index}>
                  <rect
                    className="mosaic-cell mosaic-cell--current"
                    x={cell.x}
                    y={cell.y}
                    width={CELL}
                    height={CELL}
                    rx="3.8"
                  />
                  <circle
                    className="mosaic-cell__dot"
                    cx={cell.x + CELL / 2}
                    cy={cell.y + CELL / 2}
                    r="2.1"
                  />
                </g>
              );
            }
            return (
              <rect
                key={cell.index}
                className={`mosaic-cell mosaic-cell--${cell.tone}`}
                x={cell.x}
                y={cell.y}
                width={CELL}
                height={CELL}
                rx="3.8"
              />
            );
          })}
        </svg>
        <p className="welcome-art__caption">
          <span className="welcome-art__line" />
          一周一格，慢慢铺开
        </p>
      </div>
    </div>
  );
}
