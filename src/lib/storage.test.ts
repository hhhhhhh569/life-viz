import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../constants';
import { loadAppData, saveAppData } from './storage';
import type { StorageLike } from './storage';
import type { AppDataV1 } from './types';

const TODAY = new Date(2026, 11, 19);
const ISO_NOW = '2026-12-19T08:00:00.000Z';

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  failOnGet = false;
  failOnSet = false;

  getItem(key: string): string | null {
    if (this.failOnGet) throw new Error('getItem blocked');
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failOnSet) throw new Error('quota exceeded');
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

function validData(): AppDataV1 {
  return {
    schemaVersion: 1,
    settings: {
      birthDate: '2004-03-15',
      lifeExpectancyYears: 85,
      habits: [{ id: 'habit-reading', name: '阅读' }],
      showFuture: true,
      onboarded: true,
    },
    logs: {
      '2026-12-19': {
        date: '2026-12-19',
        mood: 4,
        note: '平静的一天',
        updatedAt: ISO_NOW,
      },
    },
  };
}

describe('loadAppData / saveAppData', () => {
  it('没有 key 时返回 empty', () => {
    const storage = new MemoryStorage();
    expect(loadAppData({ today: TODAY, storage })).toEqual({ status: 'empty' });
  });

  it('保存后重新读取，数据完整一致；只写 life-viz:v1 一个 key', () => {
    const storage = new MemoryStorage();
    const data = validData();
    expect(saveAppData(data, { today: TODAY, storage })).toEqual({ ok: true });

    expect([...storage.values.keys()]).toEqual([STORAGE_KEY]);
    expect(JSON.parse(storage.values.get(STORAGE_KEY)!)).toEqual(data);
    expect(loadAppData({ today: TODAY, storage })).toEqual({ status: 'ok', data });
  });

  it('再次保存会覆盖同一个 key，不会多出额外数据', () => {
    const storage = new MemoryStorage();
    const data = validData();
    saveAppData(data, { today: TODAY, storage });
    const next: AppDataV1 = {
      ...data,
      settings: { ...data.settings, showFuture: false, onboarded: true },
    };
    expect(saveAppData(next, { today: TODAY, storage })).toEqual({ ok: true });
    expect([...storage.values.keys()]).toEqual([STORAGE_KEY]);
    expect(loadAppData({ today: TODAY, storage })).toEqual({ status: 'ok', data: next });
  });

  it('写入前校验：不合法数据不写入，已有内容保持不变', () => {
    const storage = new MemoryStorage();
    const original = validData();
    saveAppData(original, { today: TODAY, storage });
    const before = storage.values.get(STORAGE_KEY);

    const broken = {
      ...original,
      schemaVersion: 2,
    } as unknown as AppDataV1;
    const result = saveAppData(broken, { today: TODAY, storage });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('数据校验未通过：schemaVersion 必须为 1。');
    }
    expect(storage.values.get(STORAGE_KEY)).toBe(before);
  });

  it('未来日期的记录不会通过保存校验', () => {
    const storage = new MemoryStorage();
    const data = validData();
    data.logs['2026-12-20'] = {
      date: '2026-12-20',
      mood: 3,
      updatedAt: ISO_NOW,
    };
    const result = saveAppData(data, { today: TODAY, storage });
    expect(result.ok).toBe(false);
    expect(storage.values.size).toBe(0);
  });

  it('setItem 抛错（配额不足等）时返回中文错误且不抛出异常', () => {
    const storage = new MemoryStorage();
    storage.failOnSet = true;
    const result = saveAppData(validData(), { today: TODAY, storage });
    expect(result).toEqual({
      ok: false,
      error: '保存到本机失败：浏览器本地存储不可用或空间不足。',
    });
    expect(storage.values.size).toBe(0);
  });

  it('损坏的 JSON 返回 invalid，并保留原内容不覆盖', () => {
    const storage = new MemoryStorage();
    storage.values.set(STORAGE_KEY, '{not valid json');
    const result = loadAppData({ today: TODAY, storage });
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors[0]).toContain('不是有效的 JSON');
    }
    expect(storage.values.get(STORAGE_KEY)).toBe('{not valid json');
  });

  it('结构或字段不合法时返回具体错误，不静默丢弃', () => {
    const storage = new MemoryStorage();
    const raw = JSON.stringify({
      ...validData(),
      schemaVersion: 2,
      settings: {
        ...validData().settings,
        birthDate: '2026-02-30',
        lifeExpectancyYears: 130,
      },
    });
    storage.values.set(STORAGE_KEY, raw);
    const result = loadAppData({ today: TODAY, storage });
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors).toEqual(
        expect.arrayContaining([
          'schemaVersion 必须为 1。',
          '出生日期不是真实存在的日期（YYYY-MM-DD）。',
          '预期寿命必须是 50–120 之间的整数。',
        ]),
      );
    }
    expect(storage.values.get(STORAGE_KEY)).toBe(raw);
  });

  it('getItem 抛错时返回可读的 invalid 结果', () => {
    const storage = new MemoryStorage();
    storage.failOnGet = true;
    const result = loadAppData({ today: TODAY, storage });
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors[0]).toContain('读取本机数据失败');
    }
  });

  it('没有可用 localStorage（例如 Node 环境）时返回 invalid 而不是崩溃', () => {
    const result = loadAppData({ today: TODAY });
    expect(result.status).toBe('invalid');
    const result2 = saveAppData(validData(), { today: TODAY });
    expect(result2.ok).toBe(false);
  });
});
