import type { TabId } from './AppHeader';
import { ArrowRightIcon } from './icons';

interface PlaceholderPageProps {
  variant: Exclude<TabId, 'calendar'>;
  onGoCalendar: () => void;
}

interface PlaceholderCopy {
  eyebrow: string;
  title: string;
  lede: string;
  heading: string;
  body: string;
  items: string[];
  artLabel: string;
}

const COPY: Record<Exclude<TabId, 'calendar'>, PlaceholderCopy> = {
  record: {
    eyebrow: '记录 · COMING NEXT',
    title: '把今天，轻轻记上一笔。',
    lede: '不用填满每一栏，只记一项也足够。',
    heading: '下一步就能在这里记录今天。',
    body: '心情、精力、睡眠、学习时长和想留意的习惯，都会在这里慢慢积累。没有记录的日子会保持留白，不会被当成 0；过去的日子也可以回来补记。',
    items: ['心情', '精力', '睡眠', '学习时长', '习惯', '一句话'],
    artLabel: '记录页占位插画',
  },
  insights: {
    eyebrow: '面板 · COMING NEXT',
    title: '你的节律，会慢慢显形。',
    lede: '不评判、不排名，只是把走过的日子看得清楚一点。',
    heading: '下一步就能在这里看见你的数据。',
    body: '当记录慢慢积累，它们会汇成热力图、趋势与温和的复盘。没有记录的日子保持留白，不按 0 计算；只有一天的数据，也值得被好好看见。',
    items: ['热力图', '趋势', '温和复盘', '缺失不按 0'],
    artLabel: '面板页占位插画',
  },
};

/** 手账风格的静态装饰插画：看起来像一页还没写字的纸，不承载任何真实数据。 */
function PlaceholderArt({ variant }: { variant: Exclude<TabId, 'calendar'> }) {
  if (variant === 'record') {
    return (
      <svg className="placeholder-art" viewBox="0 0 360 220" aria-hidden="true">
        <rect x="36" y="18" width="288" height="184" rx="16" className="placeholder-art__paper" />
        <circle cx="296" cy="52" r="17" className="placeholder-art__sun" />
        <path d="M64 64h92M64 82h56" className="placeholder-art__line placeholder-art__line--strong" />
        <path d="M64 112h232M64 142h232M64 172h150" className="placeholder-art__rule" />
        <circle cx="72" cy="128" r="3.5" className="placeholder-art__dot" />
        <circle cx="72" cy="158" r="3.5" className="placeholder-art__dot placeholder-art__dot--faint" />
        <path
          d="M250 181c14-12 26-10 39-25"
          className="placeholder-art__pencil"
        />
        <path d="M289 156l9-7 4 5-8 8-7 2 2-8z" className="placeholder-art__pencil-tip" />
        <path d="M60 24c34-12 98-12 144-4" className="placeholder-art__tape" />
      </svg>
    );
  }

  return (
    <svg className="placeholder-art" viewBox="0 0 360 220" aria-hidden="true">
      <rect x="36" y="18" width="288" height="184" rx="16" className="placeholder-art__paper" />
      <path d="M64 52v128M64 180h232" className="placeholder-art__axis" />
      {[82, 114, 146, 178].map((x) => (
        <path key={x} d={`M${x} 60v120`} className="placeholder-art__grid" />
      ))}
      {[82, 114, 146, 178, 210, 242].map((y) => (
        <path key={y} d={`M64 ${y + 46}h232`} className="placeholder-art__grid" />
      ))}
      <path
        d="M76 154c22-6 32-34 56-32 26 2 29 31 55 18 22-11 30-54 58-52 30 2 36 44 70 14"
        className="placeholder-art__curve"
      />
      <circle cx="132" cy="122" r="5" className="placeholder-art__point placeholder-art__point--clay" />
      <circle cx="187" cy="140" r="5" className="placeholder-art__point placeholder-art__point--sage" />
      <circle cx="245" cy="88" r="5" className="placeholder-art__point placeholder-art__point--clay" />
      <circle cx="296" cy="98" r="5" className="placeholder-art__point placeholder-art__point--amber" />
      <path d="M70 40c28-12 68-14 94-6" className="placeholder-art__tape" />
    </svg>
  );
}

export function PlaceholderPage({ variant, onGoCalendar }: PlaceholderPageProps) {
  const copy = COPY[variant];

  return (
    <section
      id={`panel-${variant}`}
      className="placeholder-page"
      role="tabpanel"
      aria-labelledby={`tab-${variant}`}
      tabIndex={-1}
    >
      <div className="placeholder-page__intro">
        <p className="eyebrow">
          <span className="eyebrow__dot" aria-hidden="true" />
          {copy.eyebrow}
        </p>
        <h1 className="page-title">{copy.title}</h1>
        <p className="page-lede">{copy.lede}</p>
      </div>

      <div className={`placeholder-card placeholder-card--${variant}`}>
        <div className="placeholder-card__art">
          <PlaceholderArt variant={variant} />
          <span className="sr-only">{copy.artLabel}</span>
        </div>
        <div className="placeholder-card__copy">
          <p className="soon-label">
            <span className="soon-label__dot" aria-hidden="true" />
            即将开放
          </p>
          <h2>{copy.heading}</h2>
          <p className="placeholder-card__body">{copy.body}</p>
          <ul className="placeholder-card__items" aria-label="这里将包含">
            {copy.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <button type="button" className="button button--secondary" onClick={onGoCalendar}>
            先回到周历
            <ArrowRightIcon size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
