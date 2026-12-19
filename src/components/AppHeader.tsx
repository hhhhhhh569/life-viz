import { useRef, type KeyboardEvent } from 'react';
import { APP_NAME, APP_TAGLINE } from '../constants';
import {
  BrandMark,
  CalendarIcon,
  ChartIcon,
  PencilIcon,
  SettingsIcon,
} from './icons';

export type TabId = 'calendar' | 'record' | 'insights';

interface TabDefinition {
  id: TabId;
  label: string;
  Icon: typeof CalendarIcon;
}

export const TABS: TabDefinition[] = [
  { id: 'calendar', label: '周历', Icon: CalendarIcon },
  { id: 'record', label: '记录', Icon: PencilIcon },
  { id: 'insights', label: '面板', Icon: ChartIcon },
];

interface AppHeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onOpenSettings: () => void;
}

export function AppHeader({ activeTab, onTabChange, onOpenSettings }: AppHeaderProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    onTabChange(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <button
          type="button"
          className="brand-button"
          onClick={() => onTabChange('calendar')}
          aria-label={`${APP_NAME}，回到周历`}
        >
          <BrandMark size={30} className="brand-button__mark" />
          <span className="brand-button__text">
            <span className="brand-button__name">{APP_NAME}</span>
            <span className="brand-button__tagline">{APP_TAGLINE}</span>
          </span>
        </button>

        <nav className="tabs" role="tablist" aria-label="主要页面">
          {TABS.map((tab, index) => {
            const selected = tab.id === activeTab;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                className={`tab${selected ? ' is-active' : ''}`}
                onClick={() => onTabChange(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <Icon size={17} className="tab__icon" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          className="settings-button"
          onClick={onOpenSettings}
          aria-label="打开设置"
        >
          <SettingsIcon size={19} />
          <span>设置</span>
        </button>
      </div>
    </header>
  );
}
