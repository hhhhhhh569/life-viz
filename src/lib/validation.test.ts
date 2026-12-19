import { describe, expect, it } from 'vitest';
import type { AppDataV1, DayLog, Settings } from './types';
import {
  validateAppData,
  validateDayLog,
  validateSettings,
  validateSettingsInput,
} from './validation';
import type { SettingsInput } from './validation';

const TODAY = new Date(2026, 11, 19);
const ISO_NOW = '2026-12-19T08:00:00.000Z';

const habits = [
  { id: 'habit-morning', name: '早起' },
  { id: 'habit-exercise', name: '运动' },
  { id: 'habit-reading', name: '阅读' },
];

const validSettings: Settings = {
  birthDate: '2004-03-15',
  lifeExpectancyYears: 85,
  habits,
  showFuture: true,
  onboarded: true,
};

const validInput = (): SettingsInput => ({
  birthDate: '2004-03-15',
  lifeExpectancyYears: '85',
  habits: habits.map((habit) => ({ ...habit })),
  showFuture: true,
  onboarded: true,
});

const validLog = (): DayLog => ({
  date: '2026-12-19',
  mood: 4,
  energy: 3,
  sleepHours: 7.5,
  studyMinutes: 90,
  habits: { 'habit-reading': true, 'habit-removed-long-ago': false },
  note: '今天把拖了很久的一件小事做完了。',
  updatedAt: ISO_NOW,
});

const validData = (): AppDataV1 => ({
  schemaVersion: 1,
  settings: { ...validSettings, habits: habits.map((habit) => ({ ...habit })) },
  logs: { '2026-12-19': validLog() },
});

describe('validateSettingsInput：表单校验', () => {
  it('接受完整合法输入，去除习惯名称首尾空格并丢掉留空项', () => {
    const result = validateSettingsInput(
      {
        ...validInput(),
        habits: [
          { id: 'habit-morning', name: '  早起  ' },
          { id: 'habit-exercise', name: '   ' },
          { id: 'habit-reading', name: '阅读' },
        ],
      },
      TODAY,
    );
    expect(result.errors).toEqual({});
    expect(result.settings).toEqual({
      birthDate: '2004-03-15',
      lifeExpectancyYears: 85,
      habits: [
        { id: 'habit-morning', name: '早起' },
        { id: 'habit-reading', name: '阅读' },
      ],
      showFuture: true,
      onboarded: true,
    });
  });

  it('只填一项习惯也能通过，且保留原来的稳定 id', () => {
    const result = validateSettingsInput(
      {
        ...validInput(),
        habits: [
          { id: 'habit-morning', name: '背单词' },
          { id: 'habit-exercise', name: '' },
          { id: 'habit-reading', name: '' },
        ],
      },
      TODAY,
    );
    expect(result.errors).toEqual({});
    expect(result.settings?.habits).toEqual([
      { id: 'habit-morning', name: '背单词' },
    ]);
  });

  it.each([
    ['1970-01-01', 56],
    ['1970-12-20', 55],
  ])('预期寿命必须严格大于已活满年龄：生日 %s，今天 %s 岁', (birthDate, age) => {
    const result = validateSettingsInput(
      {
        ...validInput(),
        birthDate,
        lifeExpectancyYears: String(age),
      },
      TODAY,
    );
    expect(result.settings).toBeNull();
    expect(result.errors.lifeExpectancyYears).toBe(
      `预期寿命需要大于你已活满的年龄（${age} 岁）。`,
    );

    const oneMore = validateSettingsInput(
      {
        ...validInput(),
        birthDate,
        lifeExpectancyYears: String(age + 1),
      },
      TODAY,
    );
    expect(oneMore.errors.lifeExpectancyYears).toBeUndefined();
    expect(oneMore.settings?.lifeExpectancyYears).toBe(age + 1);
  });

  it('出生日期必填、必须真实存在、不得晚于今天', () => {
    const blank = validateSettingsInput({ ...validInput(), birthDate: '' }, TODAY);
    expect(blank.errors.birthDate).toBe('请选择出生日期。');

    const fake = validateSettingsInput(
      { ...validInput(), birthDate: '2007-02-30' },
      TODAY,
    );
    expect(fake.errors.birthDate).toBe('请输入真实存在的日期，例如 2007-09-01。');

    const future = validateSettingsInput(
      { ...validInput(), birthDate: '2026-12-20' },
      TODAY,
    );
    expect(future.errors.birthDate).toBe('出生日期不能晚于今天。');

    const todayIsFine = validateSettingsInput(
      { ...validInput(), birthDate: '2026-12-19' },
      TODAY,
    );
    expect(todayIsFine.errors).toEqual({});
    expect(todayIsFine.settings?.birthDate).toBe('2026-12-19');
  });

  it.each(['', 'abc', '49', '121', '85.5', '-85', '85岁'])(
    '预期寿命输入 %j 被拦截并提示 50–120 的整数',
    (raw) => {
      const result = validateSettingsInput(
        { ...validInput(), lifeExpectancyYears: raw },
        TODAY,
      );
      expect(result.settings).toBeNull();
      expect(result.errors.lifeExpectancyYears).toBe(
        '预期寿命请输入 50 到 120 之间的整数。',
      );
    },
  );

  it.each([
    ['50', 50],
    ['85', 85],
    ['120', 120],
  ])('预期寿命边界 %s 可以通过', (raw, expected) => {
    const result = validateSettingsInput(
      { ...validInput(), lifeExpectancyYears: raw },
      TODAY,
    );
    expect(result.errors).toEqual({});
    expect(result.settings?.lifeExpectancyYears).toBe(expected);
  });

  it('习惯至少保留一个、最多三个、名称最长 20 字', () => {
    const allBlank = validateSettingsInput(
      {
        ...validInput(),
        habits: [
          { id: 'a', name: ' ' },
          { id: 'b', name: '' },
          { id: 'c', name: '' },
        ],
      },
      TODAY,
    );
    expect(allBlank.errors.habits).toBe('至少保留一个习惯，留空的项目会被忽略。');

    const tooLong = validateSettingsInput(
      {
        ...validInput(),
        habits: [{ id: 'a', name: '一'.repeat(21) }, { id: 'b', name: '' }],
      },
      TODAY,
    );
    expect(tooLong.errors.habits).toBe('每个习惯名称最多 20 个字符。');

    const justRight = validateSettingsInput(
      {
        ...validInput(),
        habits: [{ id: 'a', name: '一'.repeat(20) }, { id: 'b', name: '' }],
      },
      TODAY,
    );
    expect(justRight.errors).toEqual({});
    expect(justRight.settings?.habits[0].name).toHaveLength(20);

    const tooMany = validateSettingsInput(
      {
        ...validInput(),
        habits: Array.from({ length: 4 }, (_, index) => ({
          id: `habit-${index}`,
          name: '阅读',
        })),
      },
      TODAY,
    );
    expect(tooMany.errors.habits).toBe('请保留 1 到 3 个习惯。');
  });

  it('重复的习惯 id 会被拦住；允许不同 id 使用相同名称', () => {
    const duplicate = validateSettingsInput(
      {
        ...validInput(),
        habits: [
          { id: 'same', name: '阅读' },
          { id: 'same', name: '运动' },
        ],
      },
      TODAY,
    );
    expect(duplicate.errors.habits).toBe('习惯标识重复，请刷新页面后重试。');

    const sameName = validateSettingsInput(
      {
        ...validInput(),
        habits: [
          { id: 'a', name: '阅读' },
          { id: 'b', name: '阅读' },
        ],
      },
      TODAY,
    );
    expect(sameName.errors).toEqual({});
    expect(sameName.settings?.habits.map((habit) => habit.id)).toEqual(['a', 'b']);
  });

  it('改习惯名字时 id 保持不变；showFuture 与 onboarded 原样保留', () => {
    const result = validateSettingsInput(
      {
        ...validInput(),
        showFuture: false,
        onboarded: false,
        habits: [
          { id: 'habit-morning', name: '早点睡' },
          { id: 'habit-exercise', name: '散步' },
          { id: 'habit-reading', name: '读书' },
        ],
      },
      TODAY,
    );
    expect(result.settings?.habits.map((habit) => habit.id)).toEqual([
      'habit-morning',
      'habit-exercise',
      'habit-reading',
    ]);
    expect(result.settings?.habits.map((habit) => habit.name)).toEqual([
      '早点睡',
      '散步',
      '读书',
    ]);
    expect(result.settings?.showFuture).toBe(false);
    expect(result.settings?.onboarded).toBe(false);
  });
});

describe('validateSettings：持久化数据的严格校验', () => {
  it('接受合法设置', () => {
    expect(validateSettings(validSettings, TODAY)).toEqual({ ok: true, errors: [] });
  });

  it('拒绝非对象、非法出生日期、未来出生日期', () => {
    expect(validateSettings(null, TODAY).ok).toBe(false);
    expect(validateSettings([], TODAY).ok).toBe(false);
    expect(
      validateSettings({ ...validSettings, birthDate: '2007-02-29' }, TODAY).errors,
    ).toContain('出生日期不是真实存在的日期（YYYY-MM-DD）。');
    expect(
      validateSettings({ ...validSettings, birthDate: '2026-12-20' }, TODAY).errors,
    ).toContain('出生日期不能晚于今天。');
  });

  it('拒绝不在范围、不是整数或不够大的预期寿命', () => {
    for (const years of [49, 121, 84.5, '85', Number.NaN]) {
      const result = validateSettings(
        { ...validSettings, lifeExpectancyYears: years },
        TODAY,
      );
      expect(result.ok).toBe(false);
      expect(result.errors).toContain('预期寿命必须是 50–120 之间的整数。');
    }

    const tooSmall = validateSettings(
      { ...validSettings, birthDate: '1970-01-01', lifeExpectancyYears: 56 },
      TODAY,
    );
    expect(tooSmall.ok).toBe(false);
    expect(tooSmall.errors).toContain('预期寿命必须大于当前已活满的年龄。');

    const justRight = validateSettings(
      { ...validSettings, birthDate: '1970-01-01', lifeExpectancyYears: 57 },
      TODAY,
    );
    expect(justRight.ok).toBe(true);
  });

  it('拒绝数量不对、id 重复或名称不合法的习惯', () => {
    const badHabitCases = [
      { habits: [], message: '习惯数量必须是 1–3 个。' },
      {
        habits: Array.from({ length: 4 }, (_, index) => ({
          id: `h${index}`,
          name: '阅读',
        })),
        message: '习惯数量必须是 1–3 个。',
      },
      {
        habits: [
          { id: 'same', name: '早起' },
          { id: 'same', name: '运动' },
        ],
        message: '习惯 id 重复：same。',
      },
      { habits: [{ id: '', name: '早起' }], message: '第 1 个习惯的 id 不合法。' },
      {
        habits: [{ id: 'a', name: ' 早起' }],
        message: '习惯名称需为 1–20 个字符，且首尾不能有空格。',
      },
      {
        habits: [{ id: 'a', name: '读'.repeat(21) }],
        message: '习惯名称需为 1–20 个字符，且首尾不能有空格。',
      },
      { habits: [{ id: 'a', name: '' }], message: '习惯名称需为 1–20 个字符，且首尾不能有空格。' },
    ];
    for (const { habits: badHabits, message } of badHabitCases) {
      const result = validateSettings(
        { ...validSettings, habits: badHabits },
        TODAY,
      );
      expect(result.ok).toBe(false);
      expect(result.errors).toContain(message);
    }
  });

  it('拒绝非布尔的 showFuture 与 onboarded', () => {
    const bad = validateSettings(
      { ...validSettings, showFuture: 'yes', onboarded: 1 },
      TODAY,
    );
    expect(bad.errors).toEqual(
      expect.arrayContaining(['showFuture 必须是布尔值。', 'onboarded 必须是布尔值。']),
    );
  });
});

describe('validateDayLog：每日记录字段范围', () => {
  const check = (patch: Record<string, unknown>) =>
    validateDayLog({ ...validLog(), ...patch });

  it('接受全部字段合法的记录，也接受只填一项的记录', () => {
    expect(validateDayLog(validLog(), { dateKey: '2026-12-19', today: TODAY })).toEqual({
      ok: true,
      errors: [],
    });
    expect(
      validateDayLog({ date: '2026-12-18', mood: 2, updatedAt: ISO_NOW }, { today: TODAY }).ok,
    ).toBe(true);
    expect(
      validateDayLog({ date: '2026-12-18', studyMinutes: 0, updatedAt: ISO_NOW }, { today: TODAY }).ok,
    ).toBe(true);
  });

  it('接受 0.5 步长与各字段边界值', () => {
    for (const sleepHours of [0, 0.5, 7, 23.5, 24]) {
      expect(check({ sleepHours }).ok).toBe(true);
    }
    for (const studyMinutes of [0, 1, 1440]) {
      expect(check({ studyMinutes }).ok).toBe(true);
    }
    for (const mood of [1, 2, 3, 4, 5]) {
      expect(check({ mood, energy: mood }).ok).toBe(true);
    }
    expect(check({ note: '字'.repeat(140) }).ok).toBe(true);
    expect(check({ habits: {} }).ok).toBe(true);
    expect(check({ updatedAt: '2026-12-19T23:59:59+08:00' }).ok).toBe(true);
  });

  it.each([
    [{ mood: 0 }, '心情必须是 1–5 的整数。'],
    [{ mood: 6 }, '心情必须是 1–5 的整数。'],
    [{ mood: 3.5 }, '心情必须是 1–5 的整数。'],
    [{ mood: '3' }, '心情必须是 1–5 的整数。'],
    [{ energy: 0 }, '精力必须是 1–5 的整数。'],
    [{ energy: 6 }, '精力必须是 1–5 的整数。'],
    [{ energy: 2.5 }, '精力必须是 1–5 的整数。'],
    [{ sleepHours: -0.5 }, '睡眠时长需为 0–24 之间、步长 0.5 的数字。'],
    [{ sleepHours: 24.5 }, '睡眠时长需为 0–24 之间、步长 0.5 的数字。'],
    [{ sleepHours: 7.3 }, '睡眠时长需为 0–24 之间、步长 0.5 的数字。'],
    [{ sleepHours: Number.NaN }, '睡眠时长需为 0–24 之间、步长 0.5 的数字。'],
    [{ sleepHours: Number.POSITIVE_INFINITY }, '睡眠时长需为 0–24 之间、步长 0.5 的数字。'],
    [{ sleepHours: '7.5' }, '睡眠时长需为 0–24 之间、步长 0.5 的数字。'],
    [{ studyMinutes: -1 }, '学习时长必须是 0–1440 的整数分钟。'],
    [{ studyMinutes: 1441 }, '学习时长必须是 0–1440 的整数分钟。'],
    [{ studyMinutes: 12.5 }, '学习时长必须是 0–1440 的整数分钟。'],
    [{ studyMinutes: '90' }, '学习时长必须是 0–1440 的整数分钟。'],
    [{ habits: [] }, '习惯打卡必须是以习惯 id 为键的布尔值对象。'],
    [{ habits: { '': true } }, '习惯打卡必须是以习惯 id 为键的布尔值对象。'],
    [{ habits: { 'habit-reading': 'yes' } }, '习惯打卡必须是以习惯 id 为键的布尔值对象。'],
    [{ habits: null }, '习惯打卡必须是以习惯 id 为键的布尔值对象。'],
    [{ note: '字'.repeat(141) }, '备注必须是不超过 140 字的文本。'],
    [{ note: 123 }, '备注必须是不超过 140 字的文本。'],
    [{ updatedAt: '2026-12-19' }, 'updatedAt 必须是有效的 ISO 时间戳。'],
    [{ updatedAt: '2026-02-30T08:00:00Z' }, 'updatedAt 必须是有效的 ISO 时间戳。'],
    [{ updatedAt: 'not a date' }, 'updatedAt 必须是有效的 ISO 时间戳。'],
    [{ updatedAt: 123 }, 'updatedAt 必须是有效的 ISO 时间戳。'],
  ])('拒绝非法字段 %j', (patch, message) => {
    const result = check(patch);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain(message);
  });

  it('拒绝非法日期、日期不一致与未来日期', () => {
    expect(check({ date: '2026-02-30' }).errors).toContain(
      '日期不是真实存在的日期（YYYY-MM-DD）。',
    );
    expect(
      validateDayLog(validLog(), { dateKey: '2026-12-18' }).errors,
    ).toContain('记录日期与索引日期不一致。');
    expect(
      validateDayLog({ ...validLog(), date: '2026-12-20' }, { today: TODAY }).errors,
    ).toContain('记录日期不能晚于今天。');
  });
});

describe('validateAppData：整份数据与 schemaVersion', () => {
  it('接受合法的完整数据', () => {
    expect(validateAppData(validData(), TODAY)).toEqual({ ok: true, errors: [] });
  });

  it('拒绝非对象、错误 schemaVersion、非对象 logs', () => {
    expect(validateAppData(null, TODAY).errors).toContain('数据格式不正确。');
    expect(validateAppData({ ...validData(), schemaVersion: 2 }, TODAY).errors).toContain(
      'schemaVersion 必须为 1。',
    );
    expect(validateAppData({ ...validData(), logs: [] }, TODAY).errors).toContain(
      'logs 必须是以日期为键的对象。',
    );
  });

  it('拒绝非法 logs 键、键与 date 不一致、未来记录，并带日期上下文', () => {
    const data = validData();
    const badKey = validateAppData(
      { ...data, logs: { ...data.logs, '2026-02-30': { ...validLog(), date: '2026-02-30' } } },
      TODAY,
    );
    expect(badKey.ok).toBe(false);
    expect(badKey.errors).toContain('记录索引 2026-02-30 不是真实存在的日期。');

    const mismatch = validateAppData(
      { ...data, logs: { ...data.logs, '2026-12-18': validLog() } },
      TODAY,
    );
    expect(mismatch.errors).toContain('记录 2026-12-18：记录日期与索引日期不一致。');

    const futureLog: DayLog = { ...validLog(), date: '2026-12-20' };
    const future = validateAppData(
      { ...data, logs: { ...data.logs, '2026-12-20': futureLog } },
      TODAY,
    );
    expect(future.errors).toContain('记录 2026-12-20：记录日期不能晚于今天。');
  });

  it('汇总设置与多条记录的错误', () => {
    const data = validData();
    const result = validateAppData(
      {
        ...data,
        settings: { ...data.settings, lifeExpectancyYears: 130 },
        logs: {
          ...data.logs,
          '2026-12-19': { ...validLog(), mood: 9, sleepHours: 7.3 },
        },
      },
      TODAY,
    );
    expect(result.ok).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        '预期寿命必须是 50–120 之间的整数。',
        '记录 2026-12-19：心情必须是 1–5 的整数。',
        '记录 2026-12-19：睡眠时长需为 0–24 之间、步长 0.5 的数字。',
      ]),
    );
  });
});
