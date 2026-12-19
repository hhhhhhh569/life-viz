import { useCallback, useMemo, useRef, useState } from 'react';
import { APP_NAME, APP_VERSION } from './constants';
import { AppHeader, type TabId } from './components/AppHeader';
import { CalendarPage } from './components/CalendarPage';
import { BrandMark } from './components/icons';
import { Onboarding } from './components/Onboarding';
import { PlaceholderPage } from './components/PlaceholderPage';
import { SettingsDialog } from './components/SettingsDialog';
import { Toast, type ToastData } from './components/Toast';
import { WeekDrawer } from './components/WeekDrawer';
import { useToday } from './hooks/useToday';
import { getLifeStats } from './lib/life';
import { createAppData, replaceSettings } from './lib/settings';
import { loadAppData, saveAppData } from './lib/storage';
import type { SaveResult } from './lib/storage';
import type { AppDataV1, Settings } from './lib/types';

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

  const isOnboarding = data === null || !data.settings.onboarded;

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
            onOpenWeek={handleOpenWeek}
            onShowFutureChange={handleShowFutureChange}
            onGoRecord={handleGoRecord}
          />
        ) : (
          <PlaceholderPage variant={activeTab} onGoCalendar={handleGoCalendar} />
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
          onClose={closeDrawer}
        />
      )}
      {settingsOpen && (
        <SettingsDialog
          settings={data.settings}
          today={today}
          onClose={closeSettings}
          onSave={handleSaveSettings}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
