import { describe, expect, it } from 'vitest';
import { IMPORT_BACKUP_KEY, STORAGE_KEY } from '../constants';
import {
  createExportEnvelope,
  getExportFileName,
  parseImportText,
  validateImportEnvelope,
} from './backup';
import {
  clearAppData,
  loadAppData,
  readImportBackup,
  saveAppData,
  writeImportBackup,
} from './storage';
import type { StorageLike } from './storage';
import type { AppDataV1, ExportEnvelopeV1 } from './types';

const TODAY = new Date(2026, 11, 20);
const ISO_NOW = '2026-12-19T08:00:00.000Z';
const EXPORTED_AT = '2026-12-20T09:30:00.000Z';

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  failOnSet = false;
  failOnRemove = false;

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failOnSet) throw new Error('quota exceeded');
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    if (this.failOnRemove) throw new Error('removeItem blocked');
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

function envelopeFor(data: AppDataV1): string {
  return JSON.stringify(createExportEnvelope(data, new Date(EXPORTED_AT)));
}

describe('getExportFileName / createExportEnvelope', () => {
  it('导出文件名是 life-viz-backup-YYYYMMDD.json，按本地日期补零', () => {
    expect(getExportFileName(new Date(2026, 0, 2))).toBe(
      'life-viz-backup-20260102.json',
    );
    expect(getExportFileName(TODAY)).toBe('life-viz-backup-20261220.json');
  });

  it('导出信封结构为 { app, schemaVersion, exportedAt, data }，data 原样引用', () => {
    const data = validData();
    const envelope = createExportEnvelope(data, new Date(EXPORTED_AT));
    expect(envelope).toEqual<ExportEnvelopeV1>({
      app: 'life-viz',
      schemaVersion: 1,
      exportedAt: EXPORTED_AT,
      data,
    });
    expect(envelope.data).toBe(data);
  });
});

describe('parseImportText / validateImportEnvelope', () => {
  it('合法备份通过校验并还原出完整 data', () => {
    const data = validData();
    const result = parseImportText(envelopeFor(data), TODAY);
    expect(result).toEqual({ ok: true, data });
  });

  it('非 JSON 文本被拒绝并给出中文错误', () => {
    const result = parseImportText('{broken', TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toContain('不是有效的 JSON');
  });

  it('缺 data 字段被拒绝', () => {
    const result = parseImportText(
      JSON.stringify({ app: 'life-viz', schemaVersion: 1, exportedAt: EXPORTED_AT }),
      TODAY,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toContain('缺少数据内容');
  });

  it('app 字段不是 life-viz 被拒绝', () => {
    const data = validData();
    const raw = JSON.parse(envelopeFor(data));
    raw.app = 'other-app';
    const result = validateImportEnvelope(raw, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toContain('不是人生周历的备份文件');
  });

  it('schemaVersion 不是 1（错版本）被拒绝', () => {
    const data = validData();
    const raw = JSON.parse(envelopeFor(data));
    raw.schemaVersion = 2;
    const result = validateImportEnvelope(raw, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toContain('schemaVersion 必须为 1');
  });

  it('exportedAt 缺失或不是有效时间戳被拒绝', () => {
    const data = validData();
    const raw = JSON.parse(envelopeFor(data));
    delete raw.exportedAt;
    const missing = validateImportEnvelope(raw, TODAY);
    expect(missing.ok).toBe(false);

    raw.exportedAt = 'yesterday';
    const invalid = validateImportEnvelope(raw, TODAY);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.errors[0]).toContain('exportedAt');
  });

  it('记录日期晚于今天（未来日期）被拒绝', () => {
    const data = validData();
    data.logs['2026-12-21'] = {
      date: '2026-12-21',
      mood: 3,
      updatedAt: ISO_NOW,
    };
    const result = parseImportText(envelopeFor(data), TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join('\n')).toContain('不能晚于今天');
  });

  it('记录日期早于出生日期被拒绝（导入专属规则）', () => {
    const data = validData();
    data.logs['2004-03-14'] = {
      date: '2004-03-14',
      mood: 2,
      updatedAt: ISO_NOW,
    };
    const result = parseImportText(envelopeFor(data), TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]).toContain('早于出生日期');
  });

  it('出生当天的记录允许导入', () => {
    const data = validData();
    data.logs['2004-03-15'] = {
      date: '2004-03-15',
      mood: 1,
      updatedAt: ISO_NOW,
    };
    const result = parseImportText(envelopeFor(data), TODAY);
    expect(result.ok).toBe(true);
  });

  it.each([
    [
      '心情越界',
      (data: AppDataV1) => {
        (data.logs['2026-12-19'] as { mood: number }).mood = 9;
      },
    ],
    [
      '睡眠步长越界',
      (data: AppDataV1) => (data.logs['2026-12-19'].sleepHours = 7.3),
    ],
    [
      '学习分钟越界',
      (data: AppDataV1) => (data.logs['2026-12-19'].studyMinutes = 1441),
    ],
    [
      '缺 updatedAt',
      (data: AppDataV1) => {
        delete (data.logs['2026-12-19'] as unknown as { updatedAt?: string })
          .updatedAt;
      },
    ],
    [
      '预期寿命越界',
      (data: AppDataV1) => (data.settings.lifeExpectancyYears = 49),
    ],
    [
      '出生日期不是真实存在的日期',
      (data: AppDataV1) => (data.settings.birthDate = '2004-02-30'),
    ],
  ])('%s被拒绝且错误为中文', (_name, mutate) => {
    const data = validData();
    mutate(data);
    const result = parseImportText(envelopeFor(data), TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThan(0);
      for (const error of result.errors) expect(error).toContain('校验未通过');
    }
  });
});

describe('导入流程的备份键与原子替换', () => {
  it('writeImportBackup 写入独立的 life-viz:backup key，主 key 不动', () => {
    const storage = new MemoryStorage();
    const data = validData();
    expect(saveAppData(data, { today: TODAY, storage })).toEqual({ ok: true });

    expect(writeImportBackup(data, { today: TODAY, storage })).toEqual({
      ok: true,
    });
    expect([...storage.values.keys()].sort()).toEqual(
      [IMPORT_BACKUP_KEY, STORAGE_KEY].sort(),
    );
    expect(JSON.parse(storage.values.get(IMPORT_BACKUP_KEY)!)).toEqual(data);
    // 主 key 内容逐字节不变
    expect(loadAppData({ today: TODAY, storage })).toEqual({
      status: 'ok',
      data,
    });
  });

  it('readImportBackup 能原样还原备份的数据', () => {
    const storage = new MemoryStorage();
    const data = validData();
    writeImportBackup(data, { today: TODAY, storage });
    expect(readImportBackup({ today: TODAY, storage })).toEqual(data);
  });

  it('备份损坏或校验失败时 readImportBackup 返回 null，绝不当空数据用', () => {
    const storage = new MemoryStorage();
    storage.values.set(IMPORT_BACKUP_KEY, '{broken');
    expect(readImportBackup({ today: TODAY, storage })).toBeNull();

    storage.values.set(IMPORT_BACKUP_KEY, JSON.stringify({ schemaVersion: 2 }));
    expect(readImportBackup({ today: TODAY, storage })).toBeNull();

    storage.values.delete(IMPORT_BACKUP_KEY);
    expect(readImportBackup({ today: TODAY, storage })).toBeNull();
  });

  it('备份写入失败时返回中文错误；调用方放弃导入，主 key 不动', () => {
    const storage = new MemoryStorage();
    const data = validData();
    saveAppData(data, { today: TODAY, storage });
    const rawBefore = storage.values.get(STORAGE_KEY);

    storage.failOnSet = true;
    const backup = writeImportBackup(data, { today: TODAY, storage });
    expect(backup.ok).toBe(false);
    if (!backup.ok) expect(backup.error).toContain('备份失败');

    storage.failOnSet = false;
    expect(storage.values.get(STORAGE_KEY)).toBe(rawBefore);
  });

  it('导入失败不动原数据：校验失败的文件连备份键都不会写', () => {
    const storage = new MemoryStorage();
    const data = validData();
    saveAppData(data, { today: TODAY, storage });

    // 模拟真实流程：先校验，失败则直接中止（不写任何 key）
    const result = parseImportText('not-json', TODAY);
    expect(result.ok).toBe(false);
    expect([...storage.values.keys()]).toEqual([STORAGE_KEY]);
    expect(JSON.parse(storage.values.get(STORAGE_KEY)!)).toEqual(data);
  });

  it('即使替换主 key 时存储失败，原数据仍在且备份键可还原', () => {
    const storage = new MemoryStorage();
    const original = validData();
    saveAppData(original, { today: TODAY, storage });

    // 导入流程走到这里：备份已写入
    expect(writeImportBackup(original, { today: TODAY, storage })).toEqual({
      ok: true,
    });

    // saveAppData 的 setItem 原子失败 → 主 key 保持原数据
    const imported = validData();
    imported.settings.showFuture = false;
    storage.failOnSet = true;
    expect(saveAppData(imported, { today: TODAY, storage }).ok).toBe(false);
    storage.failOnSet = false;

    expect(JSON.parse(storage.values.get(STORAGE_KEY)!)).toEqual(original);
    expect(readImportBackup({ today: TODAY, storage })).toEqual(original);
  });
});

describe('clearAppData 清空行为', () => {
  it('删除主 key 与备份 key 两个 key，之后读取为 empty', () => {
    const storage = new MemoryStorage();
    const data = validData();
    saveAppData(data, { today: TODAY, storage });
    writeImportBackup(data, { today: TODAY, storage });

    expect(clearAppData({ today: TODAY, storage })).toEqual({ ok: true });
    expect([...storage.values.keys()]).toEqual([]);
    expect(loadAppData({ today: TODAY, storage })).toEqual({ status: 'empty' });
  });

  it('没有数据时清空也成功', () => {
    const storage = new MemoryStorage();
    expect(clearAppData({ today: TODAY, storage })).toEqual({ ok: true });
  });

  it('removeItem 失败时返回中文错误，旧数据保留', () => {
    const storage = new MemoryStorage();
    const data = validData();
    saveAppData(data, { today: TODAY, storage });
    storage.failOnRemove = true;

    const result = clearAppData({ today: TODAY, storage });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('清空失败');
    expect(loadAppData({ today: TODAY, storage })).toEqual({
      status: 'ok',
      data,
    });
  });
});
