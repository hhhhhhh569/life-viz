import { describe, expect, it } from 'vitest';
import { DEFAULT_HABIT_TEMPLATES, STORAGE_KEY } from '../constants';
import {
  createAppData,
  createDefaultHabitDrafts,
  createHabitDraftSlots,
  createHabitId,
  replaceSettings,
} from './settings';
import type { AppDataV1, DayLog, Settings } from './types';
import { validateSettingsInput } from './validation';

const baseSettings: Settings = {
  birthDate: '2004-03-15',
  lifeExpectancyYears: 85,
  habits: [
    { id: 'habit-morning', name: '早起' },
    { id: 'habit-exercise', name: '运动' },
    { id: 'habit-reading', name: '阅读' },
  ],
  showFuture: true,
  onboarded: true,
};

describe('默认习惯草稿', () => {
  it('返回三个默认名称和固定 id，且是副本不会污染默认常量', () => {
    const drafts = createDefaultHabitDrafts();
    expect(drafts).toEqual([
      { id: 'habit-morning', name: '早起' },
      { id: 'habit-exercise', name: '运动' },
      { id: 'habit-reading', name: '阅读' },
    ]);
    drafts[0].name = '被改了';
    expect(DEFAULT_HABIT_TEMPLATES[0].name).toBe('早起');
    expect(createDefaultHabitDrafts()[0].id).toBe('habit-morning');
  });

  it('只改名字时，提交结果沿用原来的 id', () => {
    const drafts = createDefaultHabitDrafts().map((draft, index) =>
      index === 0 ? { ...draft, name: '不熬夜' } : draft,
    );
    const result = validateSettingsInput(
      {
        birthDate: '2004-03-15',
        lifeExpectancyYears: '85',
        habits: drafts,
        showFuture: true,
        onboarded: true,
      },
      new Date(2026, 11, 19),
    );
    expect(result.settings?.habits[0]).toEqual({
      id: 'habit-morning',
      name: '不熬夜',
    });
  });
});

describe('设置里的三个习惯位置', () => {
  it('已有习惯沿用 id 与名称，空位补上新的唯一 id 且名称为空', () => {
    const settings: Settings = {
      ...baseSettings,
      habits: [{ id: 'habit-reading', name: '读书' }],
    };
    const slots = createHabitDraftSlots(settings);
    expect(slots).toHaveLength(3);
    expect(slots[0]).toEqual({ id: 'habit-reading', name: '读书' });
    expect(slots[1].name).toBe('');
    expect(slots[2].name).toBe('');
    expect(slots[1].id).toMatch(/^habit-/);
    expect(slots[2].id).toMatch(/^habit-/);
    expect(slots[1].id).not.toBe(slots[2].id);
    expect(slots[1].id).not.toBe('habit-reading');
  });

  it('已有三个习惯时不新增空位', () => {
    expect(createHabitDraftSlots(baseSettings)).toEqual(baseSettings.habits);
  });

  it('createHabitId 每次生成不同的习惯 id', () => {
    const ids = new Set(Array.from({ length: 20 }, () => createHabitId()));
    expect(ids.size).toBe(20);
    for (const id of ids) {
      expect(id.startsWith('habit-')).toBe(true);
    }
  });
});

describe('数据构造与替换设置', () => {
  it('createAppData 固定 schemaVersion 为 1，默认 logs 为空对象', () => {
    expect(createAppData(baseSettings)).toEqual({
      schemaVersion: 1,
      settings: baseSettings,
      logs: {},
    });
  });

  it('replaceSettings 不改动 logs，也不改动原数据对象', () => {
    const log: DayLog = {
      date: '2026-12-19',
      mood: 4,
      updatedAt: '2026-12-19T08:00:00.000Z',
    };
    const data: AppDataV1 = createAppData(baseSettings, { '2026-12-19': log });
    const next = replaceSettings(data, { ...baseSettings, showFuture: false });

    expect(next).not.toBe(data);
    expect(next.logs).toBe(data.logs);
    expect(next.logs['2026-12-19']).toEqual(log);
    expect(data.settings.showFuture).toBe(true);
    expect(next.settings.showFuture).toBe(false);
    expect(STORAGE_KEY).toBe('life-viz:v1');
  });
});
