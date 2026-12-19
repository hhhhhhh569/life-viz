import type { HabitDef } from './lib/types';

/**
 * 产品名只在这里维护一次。
 * 页面标题、顶栏品牌、引导页与设置页都引用它，改名时不需要四处搜索。
 */
export const APP_NAME = '人生周历';
export const APP_VERSION = '0.1.0';
export const APP_TAGLINE = '把一生画成一张周历，把每一天记成温和的数据。';

/** 正式数据只存在这一个 localStorage key 里。 */
export const STORAGE_KEY = 'life-viz:v1';
/** 预留给 M4：导入新备份前，先把当前数据备份到这个 key。 */
export const IMPORT_BACKUP_KEY = 'life-viz:backup';

export const DEFAULT_LIFE_EXPECTANCY = 85;
export const MIN_LIFE_EXPECTANCY = 50;
export const MAX_LIFE_EXPECTANCY = 120;
export const WEEKS_PER_YEAR = 52;

export const HABIT_SLOT_COUNT = 3;
export const HABIT_NAME_MAX_LENGTH = 20;

/** 默认习惯带固定 id：以后只改名字，历史记录仍能按 id 对上。 */
export const DEFAULT_HABIT_TEMPLATES: ReadonlyArray<HabitDef> = [
  { id: 'habit-morning', name: '早起' },
  { id: 'habit-exercise', name: '运动' },
  { id: 'habit-reading', name: '阅读' },
];
