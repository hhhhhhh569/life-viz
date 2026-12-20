import { useCallback, useMemo, useState } from 'react';
import {
  formatChineseDate,
  formatWeekdayLong,
} from '../lib/format';
import {
  getDailySeries,
  getDashboardStats,
  getDayEditability,
  TREND_DAY_COUNT,
} from '../lib/insights';
import type { DayLogDraft, DayLogSubmitResult } from '../lib/logs';
import type { DayLog, ISODate, Settings } from '../lib/types';
import { DayEditorDialog } from './DayEditorDialog';
import { HeatmapCard } from './HeatmapCard';
import { ArrowRightIcon } from './icons';
import { InsightStatCards } from './InsightStatCards';
import { PeriodCompareCard } from './PeriodCompareCard';
import { ShareCardDialog } from './ShareCardDialog';
import { TrendCharts } from './TrendCharts';

interface InsightsPageProps {
  settings: Settings;
  /** 与记录页、周抽屉、周历完全同一份 App 状态里的 logs；不做任何复制或缓存副本。 */
  logs: Record<ISODate, DayLog>;
  today: Date;
  onSaveDayLog: (date: ISODate, draft: DayLogDraft) => DayLogSubmitResult;
  onGoRecord: () => void;
  /** 分享卡下载成功/失败的中文反馈（App 的 toast）。 */
  onNotify: (message: string) => void;
}

/**
 * M3 数据面板：只从传入的 logs 派生统计与图形数据，不维护第二份日志。
 * 记录页、周抽屉保存或删除后，App 更新 logs，这里随 props 重新派生并立刻反映。
 */
export function InsightsPage({
  settings,
  logs,
  today,
  onSaveDayLog,
  onGoRecord,
  onNotify,
}: InsightsPageProps) {
  const [editingDate, setEditingDate] = useState<ISODate | null>(null);
  const [shareCardOpen, setShareCardOpen] = useState(false);

  const stats = useMemo(
    () => getDashboardStats(logs, settings.birthDate, today),
    [logs, settings.birthDate, today],
  );
  const trendPoints = useMemo(
    () => getDailySeries(logs, today, TREND_DAY_COUNT),
    [logs, today],
  );
  const hasLogs = stats.loggedDays > 0;

  const handleEditDay = useCallback(
    (date: ISODate) => {
      if (getDayEditability(date, settings.birthDate, today).editable) {
        setEditingDate(date);
      }
    },
    [settings.birthDate, today],
  );
  const closeEditor = useCallback(() => setEditingDate(null), []);

  const dialogDate =
    editingDate &&
    getDayEditability(editingDate, settings.birthDate, today).editable
      ? editingDate
      : null;

  return (
    <section
      id="panel-insights"
      className="insights-page"
      role="tabpanel"
      aria-labelledby="tab-insights"
      tabIndex={-1}
    >
      <header className="insights-page__intro">
        <div className="insights-page__heading">
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            温和复盘 · GENTLE INSIGHTS
          </p>
          <h1 className="page-title">你的节律，会慢慢显形。</h1>
          <p className="page-lede">
            不评判、不排名，只是把走过的日子看得清楚一点。
          </p>
        </div>
        <div className="insights-as-of">
          <span className="insights-as-of__mark" aria-hidden="true" />
          <span className="insights-as-of__text">
            <strong>截至 {formatChineseDate(today)}</strong>
            <small>{formatWeekdayLong(today)} · 只按真实记录计算</small>
          </span>
        </div>
      </header>

      {!hasLogs && (
        <div className="insights-empty-banner">
          <div className="insights-empty-banner__art" aria-hidden="true">
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index} />
            ))}
          </div>
          <div className="insights-empty-banner__copy">
            <strong>这里还静悄悄的，第一笔随时可以开始。</strong>
            <span>
              还没有任何记录。先去记下今天，哪怕只选一档心情，面板就会亮起第一格、第一根柱子。
            </span>
          </div>
          <button
            type="button"
            className="button button--primary insights-empty-banner__cta"
            onClick={onGoRecord}
          >
            去记录今天
            <ArrowRightIcon size={16} />
          </button>
        </div>
      )}

      <InsightStatCards stats={stats} />

      <HeatmapCard
        logs={logs}
        birthDate={settings.birthDate}
        today={today}
        onEditDay={handleEditDay}
      />

      <TrendCharts points={trendPoints} />

      <PeriodCompareCard logs={logs} today={today} onGoRecord={onGoRecord} />

      <section className="share-card-section" aria-labelledby="share-card-section-title">
        <div className="share-card-section__copy">
          <h2 id="share-card-section-title" className="share-card-section__title">
            生成回顾卡片
          </h2>
          <p className="share-card-section__hint">
            一张竖版图片：已走过的周数、记录的天数与最近一年的心情颜色。不含出生日期、笔记或习惯名称。
          </p>
        </div>
        <button
          type="button"
          className="button button--secondary"
          onClick={() => setShareCardOpen(true)}
        >
          生成回顾卡片
        </button>
      </section>

      {shareCardOpen && (
        <ShareCardDialog
          logs={logs}
          birthDate={settings.birthDate}
          today={today}
          onClose={() => setShareCardOpen(false)}
          onNotify={onNotify}
        />
      )}

      {dialogDate && (
        <DayEditorDialog
          key={dialogDate}
          date={dialogDate}
          settings={settings}
          log={logs[dialogDate]}
          onSaveDayLog={onSaveDayLog}
          onClose={closeEditor}
        />
      )}
    </section>
  );
}
