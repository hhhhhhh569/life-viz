import { formatNumber } from '../lib/format';
import type { DashboardStats } from '../lib/insights';

interface InsightStatCardsProps {
  stats: DashboardStats;
}

function getStreakNote(stats: DashboardStats): string {
  if (stats.streakEndsOn === 'today') {
    return '今天已记录 · 连续算到今天，遇断点停止';
  }
  if (stats.streakEndsOn === 'yesterday') {
    return '今天还没记录 · 连续先算到昨天，今天记下就接上';
  }
  return '今天和昨天还没记录 · 连续从下一次落笔开始算';
}

function getMoodNote(stats: DashboardStats): string {
  if (stats.recentMoodAverage === null) {
    return '这 7 天还没有心情记录 · 无数据显示“—”';
  }
  return `${stats.recentMoodSampleDays} 天有心情记录 · 只按有记录的天平均`;
}

/** 四张统计卡片：口径小字始终可见，无样本的均值显示“—”。 */
export function InsightStatCards({ stats }: InsightStatCardsProps) {
  const moodValue =
    stats.recentMoodAverage === null
      ? '—'
      : stats.recentMoodAverage.toFixed(1);

  return (
    <section className="stat-section" aria-labelledby="stat-section-title">
      <h2 id="stat-section-title" className="sr-only">
        统计概览
      </h2>
      <ul className="stat-grid">
        <li>
          <article className="stat-card stat-card--weeks">
            <div className="stat-card__top">
              <h3 className="stat-card__label">已走过周数</h3>
              <span className="stat-card__index" aria-hidden="true">
                01
              </span>
            </div>
            <p className="stat-card__value">
              <span className="stat-card__number">
                {formatNumber(stats.weeksWalked)}
              </span>
              <span className="stat-card__unit">周</span>
            </p>
            <p className="stat-card__note">与周历一致 · 按完整走过的周计算</p>
          </article>
        </li>
        <li>
          <article className="stat-card stat-card--logged">
            <div className="stat-card__top">
              <h3 className="stat-card__label">已记录天数</h3>
              <span className="stat-card__index" aria-hidden="true">
                02
              </span>
            </div>
            <p className="stat-card__value">
              <span className="stat-card__number">
                {formatNumber(stats.loggedDays)}
              </span>
              <span className="stat-card__unit">天</span>
            </p>
            <p className="stat-card__note">
              {stats.loggedDays === 0
                ? '从今天的第一笔开始 · 记一项也算一天'
                : '留过记录的日子都算一天，不重复计数'}
            </p>
          </article>
        </li>
        <li>
          <article className="stat-card stat-card--streak">
            <div className="stat-card__top">
              <h3 className="stat-card__label">连续记录天数</h3>
              <span className="stat-card__index" aria-hidden="true">
                03
              </span>
            </div>
            <p className="stat-card__value">
              <span className="stat-card__number">
                {formatNumber(stats.streakDays)}
              </span>
              <span className="stat-card__unit">天</span>
            </p>
            <p className="stat-card__note stat-card__note--streak">
              {getStreakNote(stats)}
            </p>
          </article>
        </li>
        <li>
          <article className="stat-card stat-card--mood">
            <div className="stat-card__top">
              <h3 className="stat-card__label">最近 7 天平均心情</h3>
              <span className="stat-card__index" aria-hidden="true">
                04
              </span>
            </div>
            <p
              className={`stat-card__value${
                stats.recentMoodAverage === null ? ' is-empty' : ''
              }`}
            >
              <span className="stat-card__number">{moodValue}</span>
              {stats.recentMoodAverage !== null && (
                <span className="stat-card__unit">/ 5</span>
              )}
            </p>
            <p className="stat-card__note">{getMoodNote(stats)}</p>
          </article>
        </li>
      </ul>
    </section>
  );
}
