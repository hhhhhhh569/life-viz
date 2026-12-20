import { useCallback, useMemo, useRef, useState } from 'react';
import { APP_NAME, APP_VERSION } from './constants';
import { AppHeader, type TabId } from './components/AppHeader';
import { CalendarPage } from './components/CalendarPage';
import { BrandMark } from './components/icons';
import { InsightsPage } from './components/InsightsPage';
import { Onboarding } from './components/Onboarding';
import { RecordPage } from './components/RecordPage';
import { SettingsDialog } from './components/SettingsDialog';
import { Toast, type ToastData } from './components/Toast';
import { WeekDrawer } from './components/WeekDrawer';
import { useToday } from './hooks/useToday';
import {
  createExportEnvelope,
  getExportFileName,
  parseImportText,
  type ImportPrepareResult,
} from './lib/backup';
import { downloadBlob } from './lib/download';
import { formatLocalDate } from './lib/date';
import { formatNumber } from './lib/format';
import { getLifeStats } from './lib/life';
import {
  getLoggedWeekIndexes,
  saveDayLog,
  type DayLogDraft,
  type DayLogSubmitResult,
} from './lib/logs';
import { createAppData, replaceSettings } from './lib/settings';
import {
  clearAppData,
  loadAppData,
  saveAppData,
  writeImportBackup,
} from './lib/storage';
import type { SaveResult } from './lib/storage';
import type { AppDataV1, ISODate, Settings } from './lib/types';

const EMPTY_WEEK_SET: ReadonlySet<number> = new Set();

export default function App() {
  const today = useToday();
  const [initialLoad] = useState(() => loadAppData({ today }));
  const [data, setData] = useState<AppDataV1 | null>(() =>
    initialLoad.status === 'ok' ? initialLoad.data : null,
  );
  const [loadWarning] = useState<string | null>(() =>
    initialLoad.status === 'invalid'
      ? (initialLoad.errors[0] ?? '本机保存的数据无法读取。')
      : null,
  );
  const [activeTab, setActiveTab] = useState<TabId>('calendar');
  const [drawerWeek, setDrawerWeek] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastCounter = useRef(0);

  const showToast = useCallback((message: string) => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, message });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  /**
   * 唯一的写入入口：先落盘，成功后才更新 React 状态。
   * 这样存储失败时界面不会假装保存成功，后面所有功能也能沿用同一规则。
   */
  const persist = useCallback(
    (next: AppDataV1): SaveResult => {
      const result = saveAppData(next, { today });
      if (result.ok) setData(next);
      return result;
    },
    [today],
  );

  const handleOnboardingSubmit = useCallback(
    (settings: Settings): SaveResult => {
      const nextSettings: Settings = { ...settings, onboarded: true };
      const result = persist(createAppData(nextSettings, data?.logs ?? {}));
      if (result.ok) showToast('欢迎开始记录，慢慢来。');
      return result;
    },
    [data, persist, showToast],
  );

  const birthDate = data?.settings.birthDate;
  const lifeExpectancyYears = data?.settings.lifeExpectancyYears;
  const onboarded = data?.settings.onboarded ?? false;

  // 只有生日、预期寿命或“今天”变化时才重算周历；toast / 页签变化不会惊动 4,420 个格子。
  const stats = useMemo(() => {
    if (!birthDate || !lifeExpectancyYears || !onboarded) return null;
    return getLifeStats({ birthDate, lifeExpectancyYears }, today);
  }, [birthDate, lifeExpectancyYears, onboarded, today]);

  const handleOpenWeek = useCallback((weekIndex: number) => {
    setDrawerWeek(weekIndex);
  }, []);

  const closeDrawer = useCallback(() => setDrawerWeek(null), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const handleTabChange = useCallback((tab: TabId) => setActiveTab(tab), []);
  const handleGoRecord = useCallback(() => setActiveTab('record'), []);
  const handleGoCalendar = useCallback(() => setActiveTab('calendar'), []);

  /**
   * 所有每日记录的唯一提交入口（记录页与周抽屉共用）：
   * 纯逻辑先校验并构造下一份数据，再走 persist 落盘；任何一步失败都不改界面与旧存储。
   */
  const handleSaveDayLog = useCallback(
    (date: ISODate, draft: DayLogDraft): DayLogSubmitResult => {
      if (!data) {
        const error = '当前没有可保存的数据，请刷新页面后重试。';
        return { ok: false, errors: { form: error }, error };
      }
      const todayISO = formatLocalDate(today);
      const next = saveDayLog(data, date, draft, { today });
      if (!next.ok) {
        return { ok: false, errors: next.errors, error: next.error };
      }
      const stored = persist(next.data);
      if (!stored.ok) {
        return { ok: false, errors: { form: stored.error }, error: stored.error };
      }

      if (next.action === 'deleted') {
        showToast(
          date === todayISO ? '今天的记录已清空。' : '这一天的记录已清空。',
        );
      } else if (date === todayISO) {
        showToast('已记下，今天也算数。');
      } else {
        showToast(
          next.action === 'created' ? '已补记这一天。' : '这一天的记录已更新。',
        );
      }
      return { ok: true, action: next.action };
    },
    [data, persist, showToast, today],
  );

  const handleShowFutureChange = useCallback(
    (nextShowFuture: boolean) => {
      if (!data || data.settings.showFuture === nextShowFuture) return;
      const next = replaceSettings(data, {
        ...data.settings,
        showFuture: nextShowFuture,
      });
      const result = persist(next);
      if (!result.ok) showToast(result.error);
    },
    [data, persist, showToast],
  );

  const handleSaveSettings = useCallback(
    (nextSettings: Settings): SaveResult => {
      if (!data) {
        return { ok: false, error: '当前没有可修改的数据，请刷新页面后重试。' };
      }
      const result = persist(
        replaceSettings(data, { ...nextSettings, onboarded: true }),
      );
      if (result.ok) {
        setSettingsOpen(false);
        showToast('设置已保存。');
      }
      return result;
    },
    [data, persist, showToast],
  );

  /** 导出 JSON 备份：life-viz-backup-YYYYMMDD.json，纯本地下载。 */
  const handleExportData = useCallback(() => {
    if (!data) return;
    try {
      const envelope = createExportEnvelope(data, new Date());
      const blob = new Blob([JSON.stringify(envelope, null, 2)], {
        type: 'application/json',
      });
      downloadBlob(blob, getExportFileName(new Date()));
      showToast('备份文件已导出，请妥善保存。');
    } catch {
      showToast('导出失败：浏览器拒绝了文件下载，请重试。');
    }
  }, [data, showToast]);

  /** 读取用户选择的文件文本并校验；失败时 toast 中文原因，结果供二次确认弹窗使用。 */
  const handleImportText = useCallback(
    (text: string): ImportPrepareResult => {
      const result = parseImportText(text, today);
      if (!result.ok) {
        showToast(
          `导入失败：${result.errors[0] ?? '备份文件不合法。'}当前数据未改动。`,
        );
      }
      return result;
    },
    [showToast, today],
  );

  /** 二次确认后的真正导入：先备份当前数据到独立 key，再原子替换主 key。 */
  const handleImportConfirm = useCallback(
    (imported: AppDataV1) => {
      if (!data) return;
      const backup = writeImportBackup(data, { today });
      if (!backup.ok) {
        showToast(`导入失败：${backup.error}当前数据未改动。`);
        return;
      }
      const saved = saveAppData(imported, { today });
      if (!saved.ok) {
        showToast(
          `导入失败：${saved.error}当前数据未改动，导入前的数据仍在本机备份中。`,
        );
        return;
      }
      setData(imported);
      setSettingsOpen(false);
      showToast(
        `导入成功，共 ${formatNumber(Object.keys(imported.logs).length)} 天记录。导入前的数据已备份到本机。`,
      );
    },
    [data, showToast, today],
  );

  /** 清空所有数据：二次确认后删除主 key 与备份 key，回到首次引导。 */
  const handleClearAllData = useCallback(() => {
    const result = clearAppData({ today });
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setData(null);
    setSettingsOpen(false);
    setActiveTab('calendar');
    showToast('所有数据已清空，随时可以重新开始。');
  }, [showToast, today]);

  const isOnboarding = data === null || !data.settings.onboarded;

  const loggedWeeks = useMemo(() => {
    if (!data || !stats) return EMPTY_WEEK_SET;
    return getLoggedWeekIndexes(data.logs, stats.weekZeroStart, stats.totalWeeks);
  }, [data, stats]);

  if (isOnboarding || !data || !stats) {
    return (
      <div className="app app--onboarding">
        <a className="skip-link" href="#main-content">
          跳到主要内容
        </a>
        <Onboarding
          today={today}
          initialWarning={loadWarning}
          initialSettings={data?.settings ?? null}
          onSubmit={handleOnboardingSubmit}
        />
        <Toast toast={toast} onDismiss={dismissToast} />
      </div>
    );
  }

  const hasLogs = Object.keys(data.logs).length > 0;
  const todayISO = formatLocalDate(today);
  const todayLogged = Boolean(data.logs[todayISO]);

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>
      <AppHeader
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <main id="main-content" className="page-shell" tabIndex={-1}>
        {activeTab === 'calendar' ? (
          <CalendarPage
            settings={data.settings}
            stats={stats}
            today={today}
            hasLogs={hasLogs}
            loggedWeeks={loggedWeeks}
            todayLogged={todayLogged}
            onOpenWeek={handleOpenWeek}
            onShowFutureChange={handleShowFutureChange}
            onGoRecord={handleGoRecord}
          />
        ) : activeTab === 'record' ? (
          <RecordPage
            settings={data.settings}
            today={today}
            todayLog={data.logs[todayISO]}
            onSaveDayLog={handleSaveDayLog}
            onGoCalendar={handleGoCalendar}
          />
        ) : (
          <InsightsPage
            settings={data.settings}
            logs={data.logs}
            today={today}
            onSaveDayLog={handleSaveDayLog}
            onGoRecord={handleGoRecord}
            onNotify={showToast}
          />
        )}
      </main>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <BrandMark size={18} />
          <span>
            {APP_NAME} · v{APP_VERSION}
          </span>
          <span className="site-footer__dot" aria-hidden="true">
            ·
          </span>
          <span>数据只保存在这台设备的浏览器里</span>
        </div>
      </footer>

      {drawerWeek !== null && (
        <WeekDrawer
          weekIndex={drawerWeek}
          stats={stats}
          today={today}
          settings={data.settings}
          logs={data.logs}
          onSaveDayLog={handleSaveDayLog}
          onClose={closeDrawer}
        />
      )}
      {settingsOpen && (
        <SettingsDialog
          settings={data.settings}
          today={today}
          onClose={closeSettings}
          onSave={handleSaveSettings}
          dataActions={{
            logsCount: Object.keys(data.logs).length,
            onExport: handleExportData,
            onImportText: handleImportText,
            onImportConfirm: handleImportConfirm,
            onClearAll: handleClearAllData,
          }}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
