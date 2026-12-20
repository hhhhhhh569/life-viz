import { describe, expect, it } from 'vitest';
import { addDays, formatLocalDate, parseLocalDate } from './date';
import {
  getDailySeries,
  getDashboardStats,
  getDayEditability,
  getHeatmapLevel,
  getHeatmapSeries,
  getLineSegments,
  getPeriodComparison,
  getStudyAxis,
  roundTo,
} from './insights';
import type { DayLog, ISODate } from './types';

const BIRTH = '2004-03-15';
const TODAY = new Date(2026, 11, 20); // 周日

function makeLog(
  date: ISODate,
  fields: Omit<Partial<DayLog>, 'date' | 'updatedAt'> = {},
): DayLog {
  return { date, ...fields, updatedAt: '2026-03-01T00:00:00.000Z' };
}

function dateAt(today: Date, offsetDays: number): ISODate {
  return formatLocalDate(addDays(today, offsetDays));
}

function addLog(
  logs: Record<ISODate, DayLog>,
  today: Date,
  offsetDays: number,
  fields: Omit<Partial<DayLog>, 'date' | 'updatedAt'> = {},
): ISODate {
  const date = dateAt(today, offsetDays);
  logs[date] = makeLog(date, fields);
  return date;
}

describe('getDailySeries：最近 N 天的基础日序列', () => {
  it('30 天按从旧到新排列，包含起止两端且不产生日期空洞', () => {
    const series = getDailySeries({}, TODAY, 30);
    expect(series).toHaveLength(30);
    expect(series[0].date).toBe('2026-11-21');
    expect(series[29].date).toBe('2026-12-20');
    expect(series.map((point) => point.date)).toEqual(
      Array.from({ length: 30 }, (_, index) => dateAt(TODAY, index - 29)),
    );
  });

  it('跨月（含平年 2 月）时本地日期连续：2026-03-01 往前 30 天从 01-31 开始', () => {
    const marchFirst = new Date(2026, 2, 1);
    const series = getDailySeries({}, marchFirst, 30);
    expect(series).toHaveLength(30);
    expect(series[0].date).toBe('2026-01-31');
    expect(series[28].date).toBe('2026-02-28');
    expect(series[29].date).toBe('2026-03-01');
    // 平年不会出现 2 月 29 日
    expect(series.some((point) => point.date === '2026-02-29')).toBe(false);
  });

  it('跨年时日期也从旧到新连续，不回到上一年或跳到下一天', () => {
    const newYear = new Date(2027, 0, 2);
    const series = getDailySeries({}, newYear, 5);
    expect(series.map((point) => point.date)).toEqual([
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it('全空时每天 logged=false 且所有指标为 null，而不是 0', () => {
    const series = getDailySeries({}, TODAY, 5);
    for (const point of series) {
      expect(point.logged).toBe(false);
      expect(point.mood).toBeNull();
      expect(point.energy).toBeNull();
      expect(point.studyMinutes).toBeNull();
      expect(point.sleepHours).toBeNull();
    }
  });

  it('只有一天数据时其余天保持 null；学习 0 分钟与睡眠 0 小时是有效值', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -2, { studyMinutes: 0, sleepHours: 0 });
    addLog(logs, TODAY, -4, { note: '只写了句子' });
    const series = getDailySeries(logs, TODAY, 5);
    expect(series.map((point) => point.logged)).toEqual([
      true,
      false,
      true,
      false,
      false,
    ]);
    expect(series[2].studyMinutes).toBe(0);
    expect(series[2].sleepHours).toBe(0);
    expect(series[2].mood).toBeNull();
    expect(series[0].mood).toBeNull();
    expect(series[0].studyMinutes).toBeNull();
    expect(series[4].mood).toBeNull();
    expect(series[4].studyMinutes).toBeNull();
  });

  it('脏值不参与统计，也不会产生 NaN / Infinity（纯函数最后一道守卫）', () => {
    const logs: Record<ISODate, DayLog> = {};
    const dirty = {
      mood: 9,
      energy: Number.NaN,
      studyMinutes: Number.POSITIVE_INFINITY,
      sleepHours: Number.NaN,
    } as unknown as Omit<Partial<DayLog>, 'date' | 'updatedAt'>;
    addLog(logs, TODAY, 0, dirty);
    const point = getDailySeries(logs, TODAY, 1)[0];
    expect(point.mood).toBeNull();
    expect(point.energy).toBeNull();
    expect(point.studyMinutes).toBeNull();
    expect(point.sleepHours).toBeNull();
    expect(point.logged).toBe(true);
  });

  it('days 必须是正整数，否则抛出 RangeError（避免空序列参与路径计算）', () => {
    expect(() => getDailySeries({}, TODAY, 0)).toThrow(RangeError);
    expect(() => getDailySeries({}, TODAY, 1.5)).toThrow(RangeError);
  });
});

describe('getDashboardStats：统计卡片口径', () => {
  it('全空：周数沿用周历口径，其余为 0 或 —（null），平均心情没有样本时不算 0', () => {
    const stats = getDashboardStats({}, BIRTH, TODAY);
    expect(stats.weeksWalked).toBe(1187);
    expect(stats.loggedDays).toBe(0);
    expect(stats.streakDays).toBe(0);
    expect(stats.streakEndsOn).toBeNull();
    expect(stats.recentMoodSampleDays).toBe(0);
    expect(stats.recentMoodAverage).toBeNull();
  });

  it('只有今天一天：记录天数 +1、连续 1 天算到今天、平均心情就是这一天的值', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 4 });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.loggedDays).toBe(1);
    expect(stats.streakDays).toBe(1);
    expect(stats.streakEndsOn).toBe('today');
    expect(stats.recentMoodSampleDays).toBe(1);
    expect(stats.recentMoodAverage).toBe(4);
  });

  it('今天已记录：从今天往回数，遇到第一个断点停止', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { note: '今天' });
    addLog(logs, TODAY, -1, { mood: 3 });
    addLog(logs, TODAY, -2, { energy: 4 });
    // -3 缺失，是断点
    addLog(logs, TODAY, -4, { mood: 5 });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.streakDays).toBe(3);
    expect(stats.streakEndsOn).toBe('today');
    expect(stats.loggedDays).toBe(4);
  });

  it('今天未记录但昨天有：连续天数算到昨天，不因今天尚未落笔而归零', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -1, { note: '昨天' });
    addLog(logs, TODAY, -2, { studyMinutes: 0 });
    // -3 缺失，是断点
    addLog(logs, TODAY, -4, { sleepHours: 7 });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.streakDays).toBe(2);
    expect(stats.streakEndsOn).toBe('yesterday');
  });

  it('今天和昨天都没有记录：连续为 0，即使更早以前有记录也不算连续', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -2, { mood: 5 });
    addLog(logs, TODAY, -3, { mood: 4 });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.streakDays).toBe(0);
    expect(stats.streakEndsOn).toBeNull();
    expect(stats.loggedDays).toBe(2);
  });

  it('今天已记录但昨天断点：只算今天 1 天', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { note: '重新开始' });
    addLog(logs, TODAY, -2, { note: '前天' });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.streakDays).toBe(1);
    expect(stats.streakEndsOn).toBe('today');
  });

  it('连续记录跨月时不中断：2 月 27 日、28 日到 3 月 1 日算连续 3 天', () => {
    const marchFirst = new Date(2026, 2, 1);
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, marchFirst, 0, { note: '三月第一天' });
    addLog(logs, marchFirst, -1, { note: '二月二十八' });
    addLog(logs, marchFirst, -2, { note: '二月二十七' });
    const stats = getDashboardStats(logs, BIRTH, marchFirst);
    expect(stats.streakDays).toBe(3);
    expect(stats.streakEndsOn).toBe('today');
  });

  it('最近 7 天平均心情只除以有心情记录的天：其他记录与 7 天外的数据都不进分母', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 5 });
    addLog(logs, TODAY, -1, { mood: 4 });
    addLog(logs, TODAY, -2, { note: '只有笔记，没有心情' });
    addLog(logs, TODAY, -3, { studyMinutes: 90 });
    addLog(logs, TODAY, -4, { energy: 2 });
    addLog(logs, TODAY, -5, { mood: 4, sleepHours: 7 });
    // -6 缺失；-7 正好在 7 天窗口之外，不应拉低平均值
    addLog(logs, TODAY, -7, { mood: 1 });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.recentMoodSampleDays).toBe(3);
    expect(stats.recentMoodAverage).toBe(roundTo(13 / 3, 1));
    expect(stats.recentMoodAverage).toBe(4.3);
    // 已记录天数是全部历史：包含 7 天外的 -7，共 7 天。
    expect(stats.loggedDays).toBe(7);
  });

  it('已记录天数按有任意内容的 DayLog 计数：只记笔记/习惯也算；无效键与未来键被忽略', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { note: '一句话' });
    addLog(logs, TODAY, -1, { habits: { 'habit-reading': true } });
    addLog(logs, TODAY, -2, { studyMinutes: 0 });
    logs['not-a-date'] = makeLog('not-a-date');
    addLog(logs, TODAY, 1, { mood: 5 });
    const stats = getDashboardStats(logs, BIRTH, TODAY);
    expect(stats.loggedDays).toBe(3);
    expect(stats.recentMoodSampleDays).toBe(0);
    expect(stats.recentMoodAverage).toBeNull();
  });
});

describe('getDayEditability：可编辑日期边界', () => {
  it('出生当天与今天都可以编辑；出生前一天与明天不可编辑', () => {
    expect(getDayEditability(BIRTH, BIRTH, TODAY)).toEqual({
      editable: true,
      reason: null,
    });
    expect(getDayEditability(dateAt(TODAY, 0), BIRTH, TODAY)).toEqual({
      editable: true,
      reason: null,
    });

    const newbornBirth = dateAt(TODAY, -2);
    expect(getDayEditability(dateAt(TODAY, -3), newbornBirth, TODAY)).toEqual({
      editable: false,
      reason: 'before-birth',
    });
    expect(getDayEditability(dateAt(TODAY, 1), BIRTH, TODAY)).toEqual({
      editable: false,
      reason: 'future',
    });
    expect(getDayEditability(dateAt(TODAY, -1), newbornBirth, TODAY).editable).toBe(true);
  });

  it('不存在的日期不可编辑', () => {
    expect(getDayEditability('2026-02-30', BIRTH, TODAY)).toEqual({
      editable: false,
      reason: 'invalid',
    });
  });
});

describe('getHeatmapLevel 与 getHeatmapSeries：年度像素图', () => {
  it('最近 365 天含今天：无论今天是周几，都恰好 365 格、53 列', () => {
    const series = getHeatmapSeries({}, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'mood',
    });
    expect(series.days).toHaveLength(365);
    expect(series.weekCount).toBe(53);
    expect(series.rangeEnd).toBe(dateAt(TODAY, 0));
    expect(series.rangeStart).toBe(dateAt(TODAY, -364));
    // 2026-12-20 是周日：第一列（周一开始）上方留 6 个空位，它在最底行。
    expect(series.leadingBlankDays).toBe(6);

    const saturday = new Date(2026, 11, 19);
    const saturdaySeries = getHeatmapSeries({}, {
      today: saturday,
      birthDate: BIRTH,
      metric: 'mood',
    });
    expect(saturdaySeries.leadingBlankDays).toBe(5);
    expect(saturdaySeries.weekCount).toBe(53);
    const start = parseLocalDate(saturdaySeries.rangeStart);
    expect(start?.getDay()).toBe(6); // 起始日是周六
    // 起始日周六落在第 6 行（周一=0），两天后周一回到最顶行。
    const secondDay = parseLocalDate(saturdaySeries.rangeStart);
    expect((saturdaySeries.leadingBlankDays + 0) % 7).toBe(5);
    expect(secondDay?.getDate()).toBe(20);
    expect(parseLocalDate(saturdaySeries.days[2].date)?.getDay()).toBe(1);
  });

  it('全空：365 格全部未记录（value=null、level=null），不会把缺失当成 0', () => {
    for (const metric of ['mood', 'energy', 'study'] as const) {
      const series = getHeatmapSeries({}, {
        today: TODAY,
        birthDate: BIRTH,
        metric,
      });
      expect(series.loggedDays).toBe(0);
      expect(series.valuedDays).toBe(0);
      expect(series.days).toHaveLength(365);
      expect(series.days.every((day) => day.value === null && day.level === null)).toBe(true);
      expect(series.days.every((day) => day.editable)).toBe(true);
    }
  });

  it('只有一天数据：只有那一格被点亮，其余仍是未记录', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 3 });
    const series = getHeatmapSeries(logs, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'mood',
    });
    expect(series.loggedDays).toBe(1);
    expect(series.valuedDays).toBe(1);
    expect(series.days.filter((day) => day.level !== null)).toHaveLength(1);
    const todayCell = series.days[364];
    expect(todayCell.date).toBe(dateAt(TODAY, 0));
    expect(todayCell).toMatchObject({ value: 3, level: 2, logged: true });
  });

  it.each([
    [1, 0],
    [2, 1],
    [3, 2],
    [4, 3],
    [5, 4],
  ])('心情 %i 分 → 第 %i 档（1→5 对应 0–4 档）', (score, level) => {
    expect(getHeatmapLevel('mood', score)).toBe(level);
  });

  it.each([
    [1, 0],
    [2, 1],
    [3, 2],
    [4, 3],
    [5, 4],
  ])('精力 %i 分 → 第 %i 档（低到高五档）', (score, level) => {
    expect(getHeatmapLevel('energy', score)).toBe(level);
  });

  it('学习时长五个分档边界：0→档0，1–30→档1，31–60→档2，61–120→档3，>120→档4', () => {
    const cases: Array<[number, number]> = [
      [0, 0],
      [1, 1],
      [30, 1],
      [31, 2],
      [60, 2],
      [61, 3],
      [120, 3],
      [121, 4],
      [1440, 4],
    ];
    for (const [minutes, level] of cases) {
      expect(getHeatmapLevel('study', minutes)).toBe(level);
    }
  });

  it('非法值或缺失不进入任何档位', () => {
    expect(getHeatmapLevel('mood', null)).toBeNull();
    expect(getHeatmapLevel('energy', undefined)).toBeNull();
    expect(getHeatmapLevel('study', Number.NaN)).toBeNull();
    expect(getHeatmapLevel('mood', 0)).toBeNull();
    expect(getHeatmapLevel('energy', 6)).toBeNull();
    expect(getHeatmapLevel('study', -1)).toBeNull();
    expect(getHeatmapLevel('study', 2.5)).toBeNull();
    expect(getHeatmapLevel('study', 1441)).toBeNull();
  });

  it('学习 0 分钟与未记录严格区分：0 是第 0 档有效值，缺失是 null；只写笔记也算已记录但不算有效样本', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { studyMinutes: 0 });
    addLog(logs, TODAY, -1, { note: '没写学习时长' });
    const series = getHeatmapSeries(logs, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'study',
    });
    expect(series.days[364]).toMatchObject({ value: 0, level: 0, logged: true });
    expect(series.days[363]).toMatchObject({ value: null, level: null, logged: true });
    expect(series.days[362]).toMatchObject({ value: null, level: null, logged: false });
    expect(series.valuedDays).toBe(1);
    expect(series.loggedDays).toBe(2);
  });

  it('同一天只有心情没有精力时，切到精力图这一天仍是未记录，绝不补 0', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 5 });
    const energySeries = getHeatmapSeries(logs, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'energy',
    });
    expect(energySeries.loggedDays).toBe(1);
    expect(energySeries.valuedDays).toBe(0);
    expect(energySeries.days[364].value).toBeNull();
    expect(energySeries.days[364].level).toBeNull();
  });

  it('真实记录逐格按指标取值：心情 1–5 与精力各自映射，互不串值', () => {
    const logs: Record<ISODate, DayLog> = {};
    for (let score = 1; score <= 5; score += 1) {
      addLog(logs, TODAY, -(score - 1), {
        mood: score as 1 | 2 | 3 | 4 | 5,
        energy: (6 - score) as 1 | 2 | 3 | 4 | 5,
      });
    }
    const moodSeries = getHeatmapSeries(logs, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'mood',
    });
    const energySeries = getHeatmapSeries(logs, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'energy',
    });
    for (let score = 1; score <= 5; score += 1) {
      expect(moodSeries.days[365 - score].level).toBe(score - 1);
      expect(energySeries.days[365 - score].level).toBe(5 - score);
    }
  });

  it('窗口外的旧记录不进入最近 365 天统计', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -364, { mood: 3 });
    addLog(logs, TODAY, -365, { mood: 5 });
    addLog(logs, TODAY, -500, { mood: 1 });
    const series = getHeatmapSeries(logs, {
      today: TODAY,
      birthDate: BIRTH,
      metric: 'mood',
    });
    expect(series.loggedDays).toBe(1);
    expect(series.valuedDays).toBe(1);
    expect(series.days[0].value).toBe(3);
  });

  it('早于出生日的格子保留但不能编辑，出生当天到今天可编辑（含出生于今天的新生儿）', () => {
    const birth = dateAt(TODAY, -2);
    const series = getHeatmapSeries({}, {
      today: TODAY,
      birthDate: birth,
      metric: 'mood',
    });
    for (const day of series.days) {
      if (day.date < birth) {
        expect(day.editable).toBe(false);
        expect(day.unavailableReason).toBe('before-birth');
      } else {
        expect(day.editable).toBe(true);
        expect(day.unavailableReason).toBeNull();
      }
    }
    expect(series.days[361].date).toBe(dateAt(TODAY, -3));
    expect(series.days[361].editable).toBe(false);
    expect(series.days[362].date).toBe(birth);
    expect(series.days[362].editable).toBe(true);
  });
});

describe('getLineSegments：折线遇缺失断开', () => {
  it('全空时两条系列都没有分段，不产生基线或 0 值点', () => {
    const points = getDailySeries({}, TODAY, 5);
    expect(getLineSegments(points, 'mood')).toEqual([]);
    expect(getLineSegments(points, 'energy')).toEqual([]);
  });

  it('只有一天数据时返回一个单点段（界面只画点，不强行连线）', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -2, { mood: 4 });
    const points = getDailySeries(logs, TODAY, 5);
    const segments = getLineSegments(points, 'mood');
    expect(segments).toHaveLength(1);
    expect(segments[0]).toHaveLength(1);
    expect(segments[0][0]).toMatchObject({ index: 2, value: 4 });
    expect(getLineSegments(points, 'energy')).toEqual([]);
  });

  it('缺失处断开：有值—有值—缺失—有值—有值 得到两段而不是跨缺口相连', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -4, { mood: 4, energy: 2, studyMinutes: 0 });
    addLog(logs, TODAY, -3, { mood: 3 });
    // -2 整天缺失
    addLog(logs, TODAY, -1, { mood: 5, energy: 4 });
    addLog(logs, TODAY, 0, { mood: 4, energy: 4 });
    const points = getDailySeries(logs, TODAY, 5);

    const moodSegments = getLineSegments(points, 'mood');
    expect(moodSegments.map((segment) => segment.map((p) => [p.index, p.value]))).toEqual([
      [
        [0, 4],
        [1, 3],
      ],
      [
        [3, 5],
        [4, 4],
      ],
    ]);

    // 精力在 index 1、2 都缺失：只剩前面的单点段和后面的两连段。
    const energySegments = getLineSegments(points, 'energy');
    expect(energySegments.map((segment) => segment.map((p) => [p.index, p.value]))).toEqual([
      [[0, 2]],
      [
        [3, 4],
        [4, 4],
      ],
    ]);
  });

  it('两条系列各自按自己的缺失断开：精力连续时不会因为心情缺失而断开', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -2, { mood: 4, energy: 2 });
    addLog(logs, TODAY, -1, { energy: 3 });
    addLog(logs, TODAY, 0, { mood: 5 });
    const points = getDailySeries(logs, TODAY, 3);
    const moodSegments = getLineSegments(points, 'mood');
    expect(moodSegments.map((segment) => segment.map((p) => p.index))).toEqual([[0], [2]]);
    const energySegments = getLineSegments(points, 'energy');
    expect(energySegments.map((segment) => segment.map((p) => p.index))).toEqual([[0, 1]]);
  });

  it('开头/结尾缺失不会造出多余的点，连续的完整三天只形成一段', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -3, { mood: 2 });
    addLog(logs, TODAY, -2, { mood: 3 });
    addLog(logs, TODAY, -1, { mood: 5 });
    const points = getDailySeries(logs, TODAY, 6);
    const segments = getLineSegments(points, 'mood');
    expect(segments).toHaveLength(1);
    expect(segments[0].map((p) => [p.index, p.value])).toEqual([
      [2, 2],
      [3, 3],
      [4, 5],
    ]);
  });
});

describe('getStudyAxis：学习柱状图纵轴刻度', () => {
  it('全空、全为 0、非法或非有限输入都给出安全有限的默认刻度', () => {
    expect(getStudyAxis(0)).toEqual({ max: 60, ticks: [0, 30, 60] });
    expect(getStudyAxis(-20)).toEqual({ max: 60, ticks: [0, 30, 60] });
    expect(getStudyAxis(Number.NaN)).toEqual({ max: 60, ticks: [0, 30, 60] });
    expect(getStudyAxis(Number.POSITIVE_INFINITY)).toEqual({
      max: 60,
      ticks: [0, 30, 60],
    });
  });

  it('按最大学习时长选择不超过三倍步长的顶部刻度，顶部一定覆盖真实最大值', () => {
    expect(getStudyAxis(1)).toEqual({ max: 45, ticks: [0, 15, 30, 45] });
    expect(getStudyAxis(45)).toEqual({ max: 45, ticks: [0, 15, 30, 45] });
    expect(getStudyAxis(60)).toEqual({ max: 90, ticks: [0, 30, 60, 90] });
    expect(getStudyAxis(121)).toEqual({ max: 180, ticks: [0, 60, 120, 180] });
    expect(getStudyAxis(1440)).toEqual({ max: 1440, ticks: [0, 480, 960, 1440] });
  });

  it('任意非负输入都返回有限、严格递增的整数刻度，最大值不越界', () => {
    for (const maxValue of [0, 0.4, 5, 16, 59, 90, 300, 500, 999, 1440, 3000]) {
      const axis = getStudyAxis(maxValue);
      expect(axis.ticks).toEqual([...new Set(axis.ticks)]); // 无重复
      expect(axis.ticks).toEqual([...axis.ticks].sort((a, b) => a - b));
      expect(axis.ticks[0]).toBe(0);
      expect(axis.ticks[axis.ticks.length - 1]).toBe(axis.max);
      expect(axis.max).toBeGreaterThanOrEqual(maxValue);
      expect(axis.ticks.every((tick) => Number.isInteger(tick) && Number.isFinite(tick))).toBe(
        true,
      );
    }
  });
});

describe('getPeriodComparison：近 7 天对比前 7 天', () => {
  it('跨月且双方全空：三个测量指标及其差值均为 null（—），记录天数是有效的 0 → 0', () => {
    const marchFirst = new Date(2026, 2, 1);
    const result = getPeriodComparison({}, marchFirst);
    expect(result.currentStart).toBe('2026-02-23');
    expect(result.currentEnd).toBe('2026-03-01');
    expect(result.previousStart).toBe('2026-02-16');
    expect(result.previousEnd).toBe('2026-02-22');

    for (const metric of [result.studyTotal, result.sleepAverage, result.moodAverage]) {
      expect(metric).toEqual({
        current: null,
        previous: null,
        delta: null,
        currentSamples: 0,
        previousSamples: 0,
      });
    }
    expect(result.loggedDays).toEqual({
      current: 0,
      previous: 0,
      delta: 0,
      currentSamples: 0,
      previousSamples: 0,
    });
  });

  it('只有今天一天数据：近 7 天有值、前 7 天无样本，三项差值均为 —；记录天数 1 比 0', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { studyMinutes: 60, mood: 4, sleepHours: 7.5 });
    const result = getPeriodComparison(logs, TODAY);

    expect(result.studyTotal).toEqual({
      current: 60,
      previous: null,
      delta: null,
      currentSamples: 1,
      previousSamples: 0,
    });
    expect(result.sleepAverage).toEqual({
      current: 7.5,
      previous: null,
      delta: null,
      currentSamples: 1,
      previousSamples: 0,
    });
    expect(result.moodAverage).toEqual({
      current: 4,
      previous: null,
      delta: null,
      currentSamples: 1,
      previousSamples: 0,
    });
    expect(result.loggedDays).toEqual({
      current: 1,
      previous: 0,
      delta: 1,
      currentSamples: 1,
      previousSamples: 0,
    });
  });

  it('双方都有样本：总和只加有效值、平均只除以各自有效天数；窗口外记录不参与', () => {
    const marchFirst = new Date(2026, 2, 1);
    const logs: Record<ISODate, DayLog> = {};

    // 近 7 天：2026-02-23 ~ 2026-03-01
    addLog(logs, marchFirst, 0, { mood: 5, studyMinutes: 60, sleepHours: 8 });
    addLog(logs, marchFirst, -1, { mood: 4, studyMinutes: 30, sleepHours: 7 });
    addLog(logs, marchFirst, -2, { note: '只有笔记，不进任何指标的分母' });
    addLog(logs, marchFirst, -3, { energy: 5 });

    // 前 7 天：2026-02-16 ~ 2026-02-22
    addLog(logs, marchFirst, -7, { mood: 3, studyMinutes: 45, sleepHours: 6.5 });
    addLog(logs, marchFirst, -8, { studyMinutes: 0, sleepHours: 8 });
    addLog(logs, marchFirst, -9, { note: '只有笔记' });

    // 窗口之外：-14 恰好早于前 7 天，-15 更早；不应影响结果。
    addLog(logs, marchFirst, -14, { mood: 1, studyMinutes: 1440, sleepHours: 1 });
    addLog(logs, marchFirst, -15, { mood: 1, studyMinutes: 1440, sleepHours: 24 });
    // 未来日期也不参与。
    addLog(logs, marchFirst, 1, { mood: 1, studyMinutes: 1440, sleepHours: 24 });

    const result = getPeriodComparison(logs, marchFirst);
    expect(result.studyTotal).toEqual({
      current: 90,
      previous: 45,
      delta: 45,
      currentSamples: 2,
      previousSamples: 2,
    });
    // 睡眠：近期 (8+7)/2=7.5；前期 (6.5+8)/2=7.25 → 显示 7.3；差值按展示精度 0.2。
    expect(result.sleepAverage).toEqual({
      current: 7.5,
      previous: 7.3,
      delta: 0.2,
      currentSamples: 2,
      previousSamples: 2,
    });
    // 心情：近期 (5+4)/2=4.5；前期只有 3，分母是 1 而不是 7。
    expect(result.moodAverage).toEqual({
      current: 4.5,
      previous: 3,
      delta: 1.5,
      currentSamples: 2,
      previousSamples: 1,
    });
    expect(result.loggedDays).toEqual({
      current: 4,
      previous: 3,
      delta: 1,
      currentSamples: 4,
      previousSamples: 3,
    });
  });

  it('学习 0 分钟是有效样本：近 7 天总时长显示 0，但前 7 天未记录学习时差值仍是 —', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { studyMinutes: 0 });
    addLog(logs, TODAY, -1, { note: '只记了笔记' });
    addLog(logs, TODAY, -7, { note: '前 7 天只记了笔记' });
    const result = getPeriodComparison(logs, TODAY);
    expect(result.studyTotal).toEqual({
      current: 0,
      previous: null,
      delta: null,
      currentSamples: 1,
      previousSamples: 0,
    });
    expect(result.loggedDays.current).toBe(2);
    expect(result.loggedDays.previous).toBe(1);
    expect(result.loggedDays.delta).toBe(1);
  });

  it('两边都记录了 0 分钟学习：总时长是 0 对 0，差值为 0（不是 —）', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { studyMinutes: 0 });
    addLog(logs, TODAY, -7, { studyMinutes: 0 });
    const result = getPeriodComparison(logs, TODAY);
    expect(result.studyTotal).toEqual({
      current: 0,
      previous: 0,
      delta: 0,
      currentSamples: 1,
      previousSamples: 1,
    });
  });

  it('各指标独立判断样本：一边只有心情、另一边只有睡眠时，睡眠/心情差值都为 —，学习两边都无样本', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 5 });
    addLog(logs, TODAY, -7, { sleepHours: 8 });
    const result = getPeriodComparison(logs, TODAY);
    expect(result.studyTotal).toMatchObject({ current: null, previous: null, delta: null });
    expect(result.sleepAverage).toMatchObject({
      current: null,
      previous: 8,
      delta: null,
      currentSamples: 0,
      previousSamples: 1,
    });
    expect(result.moodAverage).toMatchObject({
      current: 5,
      previous: null,
      delta: null,
      currentSamples: 1,
      previousSamples: 0,
    });
    expect(result.loggedDays).toEqual({
      current: 1,
      previous: 1,
      delta: 0,
      currentSamples: 1,
      previousSamples: 1,
    });
  });

  it('只有前 7 天有记录：当前侧为 —，记录天数 0 → 1（差值 -1）', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, -7, { studyMinutes: 25, mood: 4, sleepHours: 7 });
    const result = getPeriodComparison(logs, TODAY);
    expect(result.studyTotal).toMatchObject({ current: null, previous: 25, delta: null });
    expect(result.sleepAverage).toMatchObject({ current: null, previous: 7, delta: null });
    expect(result.moodAverage).toMatchObject({ current: null, previous: 4, delta: null });
    expect(result.loggedDays).toEqual({
      current: 0,
      previous: 1,
      delta: -1,
      currentSamples: 0,
      previousSamples: 1,
    });
  });

  it('负向变化保留有符号差值并四舍五入到 1 位；不会产生 -0', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 3, sleepHours: 6.5 });
    addLog(logs, TODAY, -7, { mood: 5, sleepHours: 7.5 });
    addLog(logs, TODAY, -8, { mood: 4 });
    addLog(logs, TODAY, -9, { mood: 4 });
    const result = getPeriodComparison(logs, TODAY);
    // 前期平均心情 = (5+4+4)/3 = 4.333… → 4.3；当前 3 → 差 -1.3。
    expect(result.moodAverage).toMatchObject({
      current: 3,
      previous: 4.3,
      delta: -1.3,
      currentSamples: 1,
      previousSamples: 3,
    });
    expect(result.sleepAverage).toMatchObject({ current: 6.5, previous: 7.5, delta: -1 });
    expect(Object.is(result.loggedDays.delta, -0)).toBe(false);
  });

  it('相等时差值为 0（不是 -0，也不是 null）', () => {
    const logs: Record<ISODate, DayLog> = {};
    addLog(logs, TODAY, 0, { mood: 4, sleepHours: 7, studyMinutes: 60 });
    addLog(logs, TODAY, -7, { mood: 4, sleepHours: 7, studyMinutes: 60 });
    const result = getPeriodComparison(logs, TODAY);
    expect(result.studyTotal.delta).toBe(0);
    expect(result.sleepAverage.delta).toBe(0);
    expect(result.moodAverage.delta).toBe(0);
    expect(result.loggedDays.delta).toBe(0);
    expect(Object.is(result.sleepAverage.delta, -0)).toBe(false);
  });
});
