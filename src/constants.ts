import type { EnergyScore, HabitDef, MoodScore } from './lib/types';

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
/** 一句话笔记的最大长度，表单计数与持久化校验共用。 */
export const NOTE_MAX_LENGTH = 140;

export interface MoodOption {
  value: MoodScore;
  label: string;
  emoji: string;
}

/** 心情 5 档：表情只是辅助，文字标签与 radio 语义才是主要区分方式。 */
export const MOOD_OPTIONS: ReadonlyArray<MoodOption> = [
  { value: 1, label: '很低落', emoji: '😞' },
  { value: 2, label: '有点低', emoji: '😕' },
  { value: 3, label: '一般', emoji: '😐' },
  { value: 4, label: '不错', emoji: '🙂' },
  { value: 5, label: '很好', emoji: '😊' },
];

export interface EnergyOption {
  value: EnergyScore;
  label: string;
}

/** 精力 5 档：从耗尽到充沛，每档都有文字标签。 */
export const ENERGY_OPTIONS: ReadonlyArray<EnergyOption> = [
  { value: 1, label: '耗尽' },
  { value: 2, label: '有点累' },
  { value: 3, label: '一般' },
  { value: 4, label: '还不错' },
  { value: 5, label: '充沛' },
];

/** 睡眠/学习时长的快捷值，点一下只是填入输入框，仍可手动改写。 */
export const SLEEP_QUICK_HOURS: ReadonlyArray<number> = [6, 7, 8, 9];
export const STUDY_QUICK_MINUTES: ReadonlyArray<number> = [30, 60, 90, 120];

/** 默认习惯带固定 id：以后只改名字，历史记录仍能按 id 对上。 */
export const DEFAULT_HABIT_TEMPLATES: ReadonlyArray<HabitDef> = [
  { id: 'habit-morning', name: '早起' },
  { id: 'habit-exercise', name: '运动' },
  { id: 'habit-reading', name: '阅读' },
];
