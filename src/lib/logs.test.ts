import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../constants';
import { formatLocalDate, parseLocalDate } from './date';
import {
  createEmptyDayLogDraft,
  dayLogToDraft,
  getLoggedWeekIndexes,
  isDayLogDraftEmpty,
  parseDayLogDraft,
  saveDayLog,
  summarizeNote,
} from './logs';
import type { DayLogDraft } from './logs';
import { getWeekZeroStart } from './life';
import { loadAppData, saveAppData } from './storage';
import type { StorageLike } from './storage';
import type { AppDataV1, DayLog } from './types';

const TODAY = new Date(2026, 11, 19);
const NOW = new Date('2026-12-19T08:00:00.000Z');
const ISO_NOW = NOW.toISOString();

const habits = [
  { id: 'habit-morning', name: '早起' },
  { id: 'habit-exercise', name: '运动' },
  { id: 'habit-reading', name: '阅读' },
];

function emptyDraft(): DayLogDraft {
  return createEmptyDayLogDraft(habits);
}

function makeData(logs: Record<string, DayLog> = {}): AppDataV1 {
  return {
    schemaVersion: 1,
    settings: {
      birthDate: '2004-03-15',
      lifeExpectancyYears: 85,
      habits: habits.map((habit) => ({ ...habit })),
      showFuture: true,
      onboarded: true,
    },
    logs,
  };
}

function save(
  data: AppDataV1,
  date: string,
  draft: DayLogDraft,
  today: Date = TODAY,
) {
  return saveDayLog(data, date, draft, { today, now: NOW });
}

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>();
  failOnSet = false;

  getItem(key: string): string | null {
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

describe('DayLog 草稿：空状态与回填', () => {
  it('空草稿只包含当前设置里的习惯 id，且全部未勾选、所有字段为初始空值', () => {
    const draft = emptyDraft();
    expect(draft).toEqual({
      mood: null,
      energy: null,
      sleepHours: '',
      studyMinutes: '',
      habits: {
        'habit-morning': false,
        'habit-exercise': false,
        'habit-reading': false,
      },
      note: '',
    });
    expect(isDayLogDraftEmpty(draft)).toBe(true);
  });

  it('已保存记录自动回填：数字保持可编辑文本，只回填当前习惯的勾选', () => {
    const log: DayLog = {
      date: '2026-12-18',
      mood: 4,
      energy: 2,
      sleepHours: 7.5,
      studyMinutes: 0,
      habits: {
        'habit-reading': true,
        'habit-morning': false,
        'habit-removed-long-ago': true,
      },
      note: '今天把拖了很久的一件小事做完了。',
      updatedAt: ISO_NOW,
    };
    expect(dayLogToDraft(log, habits)).toEqual({
      mood: 4,
      energy: 2,
      sleepHours: '7.5',
      studyMinutes: '0',
      habits: {
        'habit-morning': false,
        'habit-exercise': false,
        'habit-reading': true,
      },
      note: '今天把拖了很久的一件小事做完了。',
    });
  });

  it('没有记录时回填为空白草稿；历史遗留习惯不会出现在表单里', () => {
    expect(dayLogToDraft(undefined, habits)).toEqual(emptyDraft());
    const draft = dayLogToDraft(
      {
        date: '2026-12-18',
        habits: { 'habit-removed-long-ago': true },
        updatedAt: ISO_NOW,
      },
      habits,
    );
    expect(draft.habits).toEqual({
      'habit-morning': false,
      'habit-exercise': false,
      'habit-reading': false,
    });
  });

  it('纯空白笔记与空字符串数字不构成“填了一项”', () => {
    const draft = emptyDraft();
    draft.note = '   \n ';
    draft.sleepHours = '  ';
    expect(isDayLogDraftEmpty(draft)).toBe(true);
  });
});

describe('parseDayLogDraft：表单字段校验与规范化', () => {
  it('只填心情一项也能通过，且结果中不出现其他空字段', () => {
    const draft = emptyDraft();
    draft.mood = 3;
    const result = parseDayLogDraft(draft);
    expect(result.errors).toEqual({});
    expect(result.isEmpty).toBe(false);
    expect(result.values).toEqual({ mood: 3 });
    expect(Object.keys(result.values ?? {})).toEqual(['mood']);
  });

  it('完整合法输入：规范化数字、保留 true 习惯、去除笔记首尾空格', () => {
    const draft: DayLogDraft = {
      mood: 5,
      energy: 4,
      sleepHours: ' 7.5 ',
      studyMinutes: '0090',
      habits: {
        'habit-morning': true,
        'habit-exercise': false,
        'habit-reading': true,
      },
      note: '  今天读完了两章书。  ',
    };
    const result = parseDayLogDraft(draft);
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      mood: 5,
      energy: 4,
      sleepHours: 7.5,
      studyMinutes: 90,
      habits: { 'habit-morning': true, 'habit-reading': true },
      note: '今天读完了两章书。',
    });
  });

  it('心情/精力只接受 1–5 的整数；运行期非法值会被拦截', () => {
    const draft = emptyDraft();
    (draft as { mood: unknown }).mood = 6;
    (draft as { energy: unknown }).energy = 2.5;
    const result = parseDayLogDraft(draft);
    expect(result.values).toBeNull();
    expect(result.errors.mood).toBeTruthy();
    expect(result.errors.energy).toBeTruthy();
  });

  it.each(['0', '24', '0.5', '7.5', '23.5', '.5', '08', ' 6 '])(
    '睡眠时长 %j 合法',
    (raw) => {
      const draft = emptyDraft();
      draft.sleepHours = raw;
      const result = parseDayLogDraft(draft);
      expect(result.errors.sleepHours).toBeUndefined();
      expect(result.values?.sleepHours).toBe(Number(raw.trim()));
    },
  );

  it.each(['-0.5', '-1', '24.5', '7.3', '0.25', 'abc', '1e1', 'Infinity', '7.5.1', '七小时'])(
    '睡眠时长 %j 被拦截并给出中文提示',
    (raw) => {
      const draft = emptyDraft();
      draft.sleepHours = raw;
      const result = parseDayLogDraft(draft);
      expect(result.values).toBeNull();
      expect(result.errors.sleepHours).toBe(
        '睡眠时长请输入 0–24 之间、步长 0.5 的数字。',
      );
    },
  );

  it.each(['0', '1440', '30', '0090', ' 60 '])('学习时长 %j 合法', (raw) => {
    const draft = emptyDraft();
    draft.studyMinutes = raw;
    const result = parseDayLogDraft(draft);
    expect(result.errors.studyMinutes).toBeUndefined();
    expect(result.values?.studyMinutes).toBe(Number(raw.trim()));
  });

  it.each(['-1', '1441', '30.5', '1.0', 'abc', '1e2', '30分钟', '--5'])(
    '学习时长 %j 被拦截并给出中文提示',
    (raw) => {
      const draft = emptyDraft();
      draft.studyMinutes = raw;
      const result = parseDayLogDraft(draft);
      expect(result.values).toBeNull();
      expect(result.errors.studyMinutes).toBe(
        '学习时长请输入 0–1440 之间的整数分钟。',
      );
    },
  );

  it('笔记恰好 140 字通过，141 字被拦截；纯空白笔记视为空', () => {
    const atLimit = emptyDraft();
    atLimit.note = '记'.repeat(140);
    const ok = parseDayLogDraft(atLimit);
    expect(ok.errors).toEqual({});
    expect(ok.values?.note).toHaveLength(140);

    const overLimit = emptyDraft();
    overLimit.note = '记'.repeat(141);
    const bad = parseDayLogDraft(overLimit);
    expect(bad.values).toBeNull();
    expect(bad.errors.note).toContain('最多 140 字');

    const blank = emptyDraft();
    blank.note = ' \n ';
    const blankResult = parseDayLogDraft(blank);
    expect(blankResult.errors).toEqual({});
    expect(blankResult.values).toEqual({});
    expect(blankResult.isEmpty).toBe(true);
  });

  it('习惯值为非布尔时会报错，而不是悄悄写入', () => {
    const draft = emptyDraft();
    (draft as { habits: unknown }).habits = { 'habit-reading': 'yes' };
    const result = parseDayLogDraft(draft);
    expect(result.values).toBeNull();
    expect(result.errors.habits).toBeTruthy();
  });
});

describe('saveDayLog：新增 / 修改 / 取消字段 / 清空删除', () => {
  it('新增：只填一项即可保存，写入日期与更新时间，其余字段不出现、不含 undefined', () => {
    const data = makeData();
    const draft = emptyDraft();
    draft.mood = 4;
    const result = save(data, '2026-12-19', draft);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.action).toBe('created');
    expect(result.log).toEqual({
      date: '2026-12-19',
      mood: 4,
      updatedAt: ISO_NOW,
    });
    expect(result.data.logs['2026-12-19']).toEqual(result.log);
    // 不可变：原数据不被修改
    expect(data.logs).toEqual({});
    expect(JSON.stringify(result.log)).not.toContain('undefined');
    expect('habits' in (result.log ?? {})).toBe(false);
    expect('note' in (result.log ?? {})).toBe(false);
  });

  it('新增空的记录被拦住：至少记下一项才能保存', () => {
    const result = save(makeData(), '2026-12-19', emptyDraft());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.form).toBe('至少记下一项，再保存。');
    expect(result.error).toBe('至少记下一项，再保存。');
  });

  it('睡眠 0 与学习 0 是有效填写，不能当成空字段', () => {
    const draft = emptyDraft();
    draft.sleepHours = '0';
    draft.studyMinutes = '0';
    const result = save(makeData(), '2026-12-19', draft);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.log).toMatchObject({ sleepHours: 0, studyMinutes: 0 });
  });

  it('修改：已有记录回填后改动字段，旧字段被保留、更新时间刷新、其他日期不受影响', () => {
    const otherLog: DayLog = {
      date: '2026-12-18',
      mood: 2,
      updatedAt: '2026-12-18T09:00:00.000Z',
    };
    const data = makeData({ '2026-12-18': otherLog });
    const firstDraft = emptyDraft();
    firstDraft.mood = 4;
    firstDraft.note = '平静的一天';
    const created = save(data, '2026-12-19', firstDraft);
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const draft = dayLogToDraft(created.data.logs['2026-12-19'], habits);
    draft.energy = 5;
    draft.sleepHours = '8.5';
    draft.habits['habit-reading'] = true;
    const later = new Date('2026-12-19T10:30:00.000Z');
    const updated = saveDayLog(created.data, '2026-12-19', draft, {
      today: TODAY,
      now: later,
    });
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect(updated.action).toBe('updated');
    expect(updated.log).toEqual({
      date: '2026-12-19',
      mood: 4,
      energy: 5,
      sleepHours: 8.5,
      habits: { 'habit-reading': true },
      note: '平静的一天',
      updatedAt: later.toISOString(),
    });
    expect(updated.data.logs['2026-12-18']).toEqual(otherLog);
    expect(Object.keys(updated.data.logs)).toEqual(['2026-12-18', '2026-12-19']);
  });

  it('取消某个字段：再次点击取消心情、清空睡眠、取消勾选后保存，对应字段彻底从日志消失', () => {
    const existing: DayLog = {
      date: '2026-12-19',
      mood: 4,
      energy: 3,
      sleepHours: 7.5,
      studyMinutes: 60,
      habits: { 'habit-reading': true },
      note: '要保留的笔记',
      updatedAt: '2026-12-19T08:00:00.000Z',
    };
    const data = makeData({ '2026-12-19': existing });
    const draft = dayLogToDraft(existing, habits);
    draft.mood = null;
    draft.sleepHours = '';
    draft.habits['habit-reading'] = false;
    // 学习时长改成 0 仍是“填了 0”，不等同于清空
    draft.studyMinutes = '0';
    const result = save(data, '2026-12-19', draft);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.log).toEqual({
      date: '2026-12-19',
      energy: 3,
      studyMinutes: 0,
      note: '要保留的笔记',
      updatedAt: ISO_NOW,
    });
    expect(result.log && 'mood' in result.log).toBe(false);
    expect(result.log && 'sleepHours' in result.log).toBe(false);
    expect(result.log && 'habits' in result.log).toBe(false);
  });

  it('清空已有记录的所有字段后保存：删除该日键，不留下空对象或 undefined', () => {
    const data = makeData({
      '2026-12-18': { date: '2026-12-18', mood: 2, updatedAt: ISO_NOW },
      '2026-12-19': {
        date: '2026-12-19',
        mood: 4,
        sleepHours: 7,
        habits: { 'habit-reading': true },
        note: '今天',
        updatedAt: ISO_NOW,
      },
    });
    const draft = emptyDraft();
    draft.note = '   ';
    const result = save(data, '2026-12-19', draft);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.action).toBe('deleted');
    expect(result.log).toBeUndefined();
    expect('2026-12-19' in result.data.logs).toBe(false);
    expect(Object.keys(result.data.logs)).toEqual(['2026-12-18']);
    expect(JSON.stringify(result.data)).not.toContain('undefined');
  });

  it('最后一条记录被清空后 logs 是空对象，但整体数据依然合法', () => {
    const data = makeData({
      '2026-12-19': { date: '2026-12-19', mood: 4, updatedAt: ISO_NOW },
    });
    const result = save(data, '2026-12-19', emptyDraft());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.logs).toEqual({});
  });

  it('清空一个不存在的记录不会产生删除动作或写入空 log', () => {
    const data = makeData();
    const result = save(data, '2026-12-18', emptyDraft());
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.form).toBe('至少记下一项，再保存。');
    expect(data.logs).toEqual({});
  });

  it('取消勾选全部习惯后不留下空 habits 对象', () => {
    const data = makeData();
    const draft = emptyDraft();
    draft.habits['habit-morning'] = true;
    draft.habits['habit-reading'] = true;
    const created = save(data, '2026-12-19', draft);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const nextDraft = dayLogToDraft(created.data.logs['2026-12-19'], habits);
    nextDraft.habits['habit-morning'] = false;
    nextDraft.habits['habit-reading'] = false;
    nextDraft.energy = 2;
    const updated = save(created.data, '2026-12-19', nextDraft);
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    expect('habits' in (updated.log ?? {})).toBe(false);
    expect(updated.log?.energy).toBe(2);
  });

  it('编辑其他字段时保留历史遗留习惯的 true，但丢弃当前习惯的旧勾选与历史 false', () => {
    const existing: DayLog = {
      date: '2026-12-19',
      mood: 3,
      habits: {
        'habit-removed-long-ago': true,
        'habit-also-removed': false,
        'habit-reading': true,
      },
      updatedAt: ISO_NOW,
    };
    const data = makeData({ '2026-12-19': existing });
    const draft = dayLogToDraft(existing, habits);
    // 只改心情；habit-reading 在当前草稿里回填为 true，保持不变
    draft.mood = 5;
    const result = save(data, '2026-12-19', draft);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.log?.habits).toEqual({
      'habit-removed-long-ago': true,
      'habit-reading': true,
    });
  });

  it('非当前设置里的习惯 id 即使出现在草稿里也不会被新写入', () => {
    const data = makeData();
    const draft = emptyDraft();
    draft.mood = 3;
    draft.habits['habit-not-in-settings'] = true;
    const result = save(data, '2026-12-19', draft);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect('habits' in (result.log ?? {})).toBe(false);
  });

  it('未来日期不可写入：今天之后的日期被拒绝并给出中文提示', () => {
    const data = makeData();
    const draft = emptyDraft();
    draft.mood = 4;
    const result = save(data, '2026-12-20', draft);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe('未来的日子还不能记录，等它到来再写吧。');
    expect(data.logs).toEqual({});
  });

  it('今天可以记录；出生当天及以后可以补记，出生前与非法日期被拒绝', () => {
    const draft = emptyDraft();
    draft.mood = 4;
    expect(save(makeData(), '2026-12-19', draft).ok).toBe(true);
    expect(save(makeData(), '2004-03-15', draft).ok).toBe(true);
    const beforeBirth = save(makeData(), '2004-03-14', draft);
    expect(beforeBirth.ok).toBe(false);
    if (!beforeBirth.ok) expect(beforeBirth.error).toBe('出生前的日子还不能记录。');
    const invalid = save(makeData(), '2026-02-30', draft);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.error).toBe('日期无效，无法保存记录。');
  });

  it('字段校验失败时不改动原数据，并把字段错误原样交回表单', () => {
    const data = makeData({
      '2026-12-19': { date: '2026-12-19', mood: 2, updatedAt: ISO_NOW },
    });
    const draft = emptyDraft();
    draft.sleepHours = '7.3';
    draft.studyMinutes = '61.5';
    draft.note = '字'.repeat(141);
    const result = save(data, '2026-12-19', draft);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.sleepHours).toContain('步长 0.5');
    expect(result.errors.studyMinutes).toContain('整数分钟');
    expect(result.errors.note).toContain('最多 140 字');
    expect(result.error).toBe(result.errors.sleepHours);
    expect(data.logs['2026-12-19'].mood).toBe(2);
  });
});

describe('持久化读写往返：life-viz:v1 单 key', () => {
  it('新增 → 读取一致 → 修改 → 读取一致 → 清空 → 读取只剩其他日期', () => {
    const storage = new MemoryStorage();
    let data = makeData();
    expect(saveAppData(data, { today: TODAY, storage })).toEqual({ ok: true });

    // 新增今天
    const draft = emptyDraft();
    draft.mood = 4;
    draft.energy = 5;
    draft.sleepHours = '7.5';
    draft.studyMinutes = '120';
    draft.habits['habit-exercise'] = true;
    draft.note = '跑完步，心情很好。';
    const created = save(data, '2026-12-19', draft);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    data = created.data;
    expect(saveAppData(data, { today: TODAY, storage })).toEqual({ ok: true });
    expect([...storage.values.keys()]).toEqual([STORAGE_KEY]);
    const loadedAfterCreate = loadAppData({ today: TODAY, storage });
    expect(loadedAfterCreate).toEqual({ status: 'ok', data });

    // 补记过去一天
    const pastDraft = emptyDraft();
    pastDraft.note = '补记：昨天的晚风。';
    pastDraft.habits['habit-reading'] = true;
    const past = save(data, '2026-12-18', pastDraft);
    expect(past.ok).toBe(true);
    if (!past.ok) return;
    data = past.data;
    saveAppData(data, { today: TODAY, storage });
    const loadedAfterPast = loadAppData({ today: TODAY, storage });
    expect(loadedAfterPast).toEqual({ status: 'ok', data });

    // 修改今天：取消精力和学习，保留其他字段
    const editDraft = dayLogToDraft(data.logs['2026-12-19'], habits);
    editDraft.energy = null;
    editDraft.studyMinutes = '';
    const updated = save(data, '2026-12-19', editDraft);
    expect(updated.ok).toBe(true);
    if (!updated.ok) return;
    data = updated.data;
    saveAppData(data, { today: TODAY, storage });
    const loadedAfterUpdate = loadAppData({ today: TODAY, storage });
    expect(loadedAfterUpdate).toEqual({ status: 'ok', data });
    if (loadedAfterUpdate.status === 'ok') {
      const log = loadedAfterUpdate.data.logs['2026-12-19'];
      expect(log).toEqual({
        date: '2026-12-19',
        mood: 4,
        sleepHours: 7.5,
        habits: { 'habit-exercise': true },
        note: '跑完步，心情很好。',
        updatedAt: ISO_NOW,
      });
    }

    // 清空今天：删除键，过去一天仍在
    const cleared = save(data, '2026-12-19', emptyDraft());
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;
    data = cleared.data;
    saveAppData(data, { today: TODAY, storage });
    const loadedAfterClear = loadAppData({ today: TODAY, storage });
    expect(loadedAfterClear).toEqual({ status: 'ok', data });
    if (loadedAfterClear.status === 'ok') {
      expect('2026-12-19' in loadedAfterClear.data.logs).toBe(false);
      expect(Object.keys(loadedAfterClear.data.logs)).toEqual(['2026-12-18']);
      const raw = storage.values.get(STORAGE_KEY) ?? '';
      expect(raw).not.toContain('undefined');
    }
  });

  it('写入失败（配额不足）时原存储内容保持不变，不出现半截/空 log', () => {
    const storage = new MemoryStorage();
    const data = makeData();
    saveAppData(data, { today: TODAY, storage });
    const before = storage.values.get(STORAGE_KEY);

    const draft = emptyDraft();
    draft.mood = 3;
    const next = save(data, '2026-12-19', draft);
    expect(next.ok).toBe(true);
    if (!next.ok) return;
    storage.failOnSet = true;
    const result = saveAppData(next.data, { today: TODAY, storage });
    expect(result).toEqual({
      ok: false,
      error: '保存到本机失败：浏览器本地存储不可用或空间不足。',
    });
    expect(storage.values.get(STORAGE_KEY)).toBe(before);
  });
});

describe('周历记录标记与笔记摘要辅助函数', () => {
  it('把日志日期映射到所属周索引，周一/周日边界一致，超出格数的记录被忽略', () => {
    const weekZeroStart = getWeekZeroStart(parseLocalDate('2004-03-15')!);
    const logs: Record<string, DayLog> = {
      // 2026-12-14 是周一，2026-12-20 是周日：属于同一周
      '2026-12-14': { date: '2026-12-14', mood: 3, updatedAt: ISO_NOW },
      '2026-12-20': { date: '2026-12-20', note: '周日', updatedAt: ISO_NOW },
      // 2026-12-21 是下一周的周一
      '2026-12-21': { date: '2026-12-21', energy: 4, updatedAt: ISO_NOW },
    };
    const indexes = getLoggedWeekIndexes(logs, weekZeroStart, 85 * 52);
    const expectedMonday = getLoggedWeekIndexes(
      { '2026-12-14': logs['2026-12-14'] },
      weekZeroStart,
      85 * 52,
    );
    const expectedNext = getLoggedWeekIndexes(
      { '2026-12-21': logs['2026-12-21'] },
      weekZeroStart,
      85 * 52,
    );
    expect(indexes.size).toBe(2);
    expect([...expectedMonday][0] + 1).toBe([...expectedNext][0]);
    for (const index of expectedMonday) expect(indexes.has(index)).toBe(true);
    for (const index of expectedNext) expect(indexes.has(index)).toBe(true);
    // 总格数太小时超出范围的记录不会进入集合
    expect(getLoggedWeekIndexes(logs, weekZeroStart, 10).size).toBe(0);
  });

  it('笔记摘要压成一行并按字符截断，不把表情切成两半', () => {
    expect(summarizeNote('  今天\n去了公园  ')).toBe('今天 去了公园');
    expect(summarizeNote('一二三四五', 3)).toBe('一二三…');
    const emoji = '😊'.repeat(5);
    expect(summarizeNote(emoji, 2)).toBe('😊😊…');
  });

  it('本地日期工具与记录日期一致（避免时区偏移）', () => {
    expect(formatLocalDate(parseLocalDate('2026-12-19')!)).toBe('2026-12-19');
  });
});
