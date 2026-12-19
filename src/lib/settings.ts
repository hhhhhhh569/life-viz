import {
  DEFAULT_HABIT_TEMPLATES,
  HABIT_SLOT_COUNT,
} from '../constants';
import type { AppDataV1, DayLog, ISODate, Settings } from './types';
import type { HabitDraft } from './validation';

/** 新习惯的稳定唯一 id；已保存的习惯不会重新生成。 */
export function createHabitId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return `habit-${cryptoApi.randomUUID()}`;
  }
  return `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 引导页的三个默认输入框，带固定 id。 */
export function createDefaultHabitDrafts(): HabitDraft[] {
  return DEFAULT_HABIT_TEMPLATES.map((habit) => ({ ...habit }));
}

/**
 * 设置里的三个习惯位置：已有习惯沿用原 id，空位分配新 id。
 * 空位没填名称时不会保存，所以新 id 只有真正启用后才留下来。
 */
export function createHabitDraftSlots(settings: Settings): HabitDraft[] {
  const drafts: HabitDraft[] = settings.habits.map((habit) => ({
    id: habit.id,
    name: habit.name,
  }));
  while (drafts.length < HABIT_SLOT_COUNT) {
    drafts.push({ id: createHabitId(), name: '' });
  }
  return drafts.slice(0, HABIT_SLOT_COUNT);
}

export function createAppData(
  settings: Settings,
  logs: Record<ISODate, DayLog> = {},
): AppDataV1 {
  return { schemaVersion: 1, settings, logs };
}

/** 只替换设置，不动 logs 引用；之后的每日记录不会因改设置而丢失。 */
export function replaceSettings(
  data: AppDataV1,
  settings: Settings,
): AppDataV1 {
  return { ...data, settings };
}
