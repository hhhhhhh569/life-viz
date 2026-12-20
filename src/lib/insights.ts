import {
  addDays,
  daysBetween,
  formatLocalDate,
  parseLocalDate,
} from './date';
import { getCurrentWeekIndex } from './life';
import type {
  DayLog,
  EnergyScore,
  ISODate,
  MoodScore,
} from './types';

/**
 * 数据面板的全部统计口径（M3）。
 * 统一原则：缺失 ≠ 0；平均值只除以“有效样本”的天数；没有样本时返回 null，
 * 由界面显示“—”，绝不构造 0 或 NaN 来填补空白。
 */
export const HEATMAP_DAY_COUNT = 365;
export const TREND_DAY_COUNT = 30;
export const COMPARE_WINDOW_DAYS = 7;

export type HeatmapMetric = 'mood' | 'energy' | 'study';
export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;
export type EditBlockReason = 'before-birth' | 'future' | 'invalid';

export interface DailyMetricPoint {
  date: ISODate;
  /** 这一天是否存在任何 DayLog（只记了笔记或习惯也算“已记录”）。 */
  logged: boolean;
  mood: MoodScore | null;
  energy: EnergyScore | null;
  studyMinutes: number | null;
  sleepHours: number | null;
}

export interface HeatmapDay {
  date: ISODate;
  /** 当前指标的实际值；study 的 0 是有效值，缺失才是 null。 */
  value: number | null;
  /** null = 未记录；0–4 = 五档配色索引。 */
  level: HeatmapLevel | null;
  logged: boolean;
  editable: boolean;
  unavailableReason: EditBlockReason | null;
}

export interface HeatmapSeries {
  metric: HeatmapMetric;
  days: HeatmapDay[];
  /** 从周一开始排：第一列前面要留出多少个空位。 */
  leadingBlankDays: number;
  /** 含首尾空位所需的周列数。 */
  weekCount: number;
  rangeStart: ISODate;
  rangeEnd: ISODate;
  /** 窗口内存在任意记录的天数。 */
  loggedDays: number;
  /** 窗口内当前指标有有效值的天数（0 分钟也算）。 */
  valuedDays: number;
}

export interface DashboardStats {
  /** 与周历顶部一致：已经完整走过的周数。 */
  weeksWalked: number;
  /** 截至今天有任意一条记录的天数（重复覆盖不重复计数）。 */
  loggedDays: number;
  /** 从今天（或今天未记录时的昨天）往回连续记录的天数。 */
  streakDays: number;
  /** 连续记录实际算到哪一天；连续为 0 时为 null。 */
  streakEndsOn: 'today' | 'yesterday' | null;
  /** 最近 7 天（含今天）有心情记录的天数。 */
  recentMoodSampleDays: number;
  /** 最近 7 天心情平均值，四舍五入到 1 位小数；无有效样本为 null。 */
  recentMoodAverage: number | null;
}

export interface LinePoint {
  /** 在传入的 30 天序列中的下标，用于横轴定位。 */
  index: number;
  date: ISODate;
  value: number;
}

export interface StudyAxis {
  /** 纵轴顶部刻度，保证大于等于真实最大值。 */
  max: number;
  ticks: number[];
}

export interface ComparisonMetric {
  /** 近 7 天的值；该指标在窗口内没有任何有效样本时是 null。 */
  current: number | null;
  /** 前 7 天的值；无有效样本时是 null。 */
  previous: number | null;
  /** current − previous；任一边为 null 时也是 null。 */
  delta: number | null;
  /** 近 7 天里进入该指标统计的有效样本天数。 */
  currentSamples: number;
  /** 前 7 天里进入该指标统计的有效样本天数。 */
  previousSamples: number;
}

export interface PeriodComparison {
  currentStart: ISODate;
  currentEnd: ISODate;
  previousStart: ISODate;
  previousEnd: ISODate;
  studyTotal: ComparisonMetric;
  sleepAverage: ComparisonMetric;
  moodAverage: ComparisonMetric;
  /** 记录天数是一个计数：即使窗口为空，0 天也是有效结果。 */
  loggedDays: ComparisonMetric;
}

export interface HeatmapOptions {
  today: Date;
  birthDate: ISODate;
  metric: HeatmapMetric;
  days?: number;
}

function getOwnLog(
  logs: Record<ISODate, DayLog>,
  date: ISODate,
): DayLog | undefined {
  if (!Object.prototype.hasOwnProperty.call(logs, date)) return undefined;
  const log = logs[date];
  return log && typeof log === 'object' ? log : undefined;
}

/** 与 validateDayLog 一致的有效性守卫：存储被绕过时也绝不把脏值算进统计。 */
function validMood(value: unknown): MoodScore | null {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
    ? (value as MoodScore)
    : null;
}

function validEnergy(value: unknown): EnergyScore | null {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
    ? (value as EnergyScore)
    : null;
}

function validStudyMinutes(value: unknown): number | null {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 1440
    ? value
    : null;
}

function validSleepHours(value: unknown): number | null {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 24
  ) {
    return null;
  }
  return Math.abs(value * 2 - Math.round(value * 2)) < 1e-9 ? value : null;
}

/** 某一天是否可编辑：出生当天到今天之间（含两端）才可打开记录表单。 */
export function getDayEditability(
  dateISO: ISODate,
  birthDateISO: ISODate,
  today: Date,
): { editable: boolean; reason: EditBlockReason | null } {
  const date = parseLocalDate(dateISO);
  const birthDate = parseLocalDate(birthDateISO);
  if (!date || !birthDate) {
    return { editable: false, reason: 'invalid' };
  }
  if (daysBetween(birthDate, date) < 0) {
    return { editable: false, reason: 'before-birth' };
  }
  if (daysBetween(today, date) > 0) {
    return { editable: false, reason: 'future' };
  }
  return { editable: true, reason: null };
}

/** 从旧到新（首个元素最早、末尾是今天）生成最近 N 天的日序列。 */
export function getDailySeries(
  logs: Record<ISODate, DayLog>,
  today: Date,
  days: number,
): DailyMetricPoint[] {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError('days 必须是正整数。');
  }
  const start = addDays(today, -(days - 1));
  return Array.from({ length: days }, (_, index) => {
    const date = formatLocalDate(addDays(start, index));
    const log = getOwnLog(logs, date);
    return {
      date,
      logged: Boolean(log),
      mood: log ? validMood(log.mood) : null,
      energy: log ? validEnergy(log.energy) : null,
      studyMinutes: log ? validStudyMinutes(log.studyMinutes) : null,
      sleepHours: log ? validSleepHours(log.sleepHours) : null,
    };
  });
}

function collectValid(
  values: ReadonlyArray<number | null | undefined>,
): number[] {
  return values.filter(
    (value): value is number =>
      typeof value === 'number' && Number.isFinite(value),
  );
}

function averageOrNull(values: ReadonlyArray<number>): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function sumOrNull(values: ReadonlyArray<number>): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0);
}

/** 四舍五入到指定小数位；顺带把 -0 归一成 0，避免界面出现“-0”。 */
export function roundTo(value: number, digits: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  const rounded = Math.round((value + Math.sign(value) * Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundOne(value: number | null): number | null {
  return value === null ? null : roundTo(value, 1);
}

/** 统计卡片：已走过周数、已记录天数、连续记录、最近 7 天平均心情。 */
export function getDashboardStats(
  logs: Record<ISODate, DayLog>,
  birthDateISO: ISODate,
  today: Date,
): DashboardStats {
  const birthDate = parseLocalDate(birthDateISO);
  if (!birthDate) {
    throw new RangeError(`出生日期不合法：${birthDateISO}`);
  }

  let loggedDays = 0;
  for (const [dateKey, log] of Object.entries(logs)) {
    const date = parseLocalDate(dateKey);
    if (!log || !date) continue;
    // 未来日期不是合法记录；即使数据被外部改坏，也不让未来的条目影响今天的统计。
    if (daysBetween(today, date) <= 0) loggedDays += 1;
  }

  const todayKey = formatLocalDate(today);
  const todayLogged = Boolean(getOwnLog(logs, todayKey));
  let cursor = todayLogged ? today : addDays(today, -1);
  let streakDays = 0;
  while (getOwnLog(logs, formatLocalDate(cursor))) {
    streakDays += 1;
    cursor = addDays(cursor, -1);
  }
  const streakEndsOn: DashboardStats['streakEndsOn'] =
    streakDays === 0 ? null : todayLogged ? 'today' : 'yesterday';

  const recentWeek = getDailySeries(logs, today, COMPARE_WINDOW_DAYS);
  const recentMoods = recentWeek
    .map((point) => point.mood)
    .filter((mood): mood is MoodScore => mood !== null);

  return {
    weeksWalked: getCurrentWeekIndex(birthDate, today),
    loggedDays,
    streakDays,
    streakEndsOn,
    recentMoodSampleDays: recentMoods.length,
    recentMoodAverage: roundOne(averageOrNull(recentMoods)),
  };
}

/** 把当前指标的有效值分成五档；非法值或缺失一律返回 null。 */
export function getHeatmapLevel(
  metric: HeatmapMetric,
  value: number | null | undefined,
): HeatmapLevel | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }
  if (metric === 'mood' || metric === 'energy') {
    if (!Number.isInteger(value) || value < 1 || value > 5) return null;
    return (value - 1) as HeatmapLevel;
  }
  if (!Number.isInteger(value) || value < 0 || value > 1440) return null;
  if (value === 0) return 0;
  if (value <= 30) return 1;
  if (value <= 60) return 2;
  if (value <= 120) return 3;
  return 4;
}

function getHeatmapValue(log: DayLog | undefined, metric: HeatmapMetric): number | null {
  if (!log) return null;
  if (metric === 'mood') return validMood(log.mood);
  if (metric === 'energy') return validEnergy(log.energy);
  return validStudyMinutes(log.studyMinutes);
}

/**
 * 最近 N 天（默认 365，含今天）的热力图序列。
 * 每个元素对应真实的一天；没有记录或没有当前指标时 value/level 都是 null，
 * 不会把没有学习记录的日子塞成 0。
 */
export function getHeatmapSeries(
  logs: Record<ISODate, DayLog>,
  options: HeatmapOptions,
): HeatmapSeries {
  const { today, birthDate, metric, days = HEATMAP_DAY_COUNT } = options;
  const points = getDailySeries(logs, today, days);
  const heatmapDays: HeatmapDay[] = points.map((point) => {
    const log = getOwnLog(logs, point.date);
    const value = getHeatmapValue(log, metric);
    const editability = getDayEditability(point.date, birthDate, today);
    return {
      date: point.date,
      value,
      level: getHeatmapLevel(metric, value),
      logged: point.logged,
      editable: editability.editable,
      unavailableReason: editability.reason,
    };
  });

  const firstDate = parseLocalDate(points[0].date);
  // getDay() 周日是 0；换成周一=0、周日=6。
  const leadingBlankDays = firstDate ? (firstDate.getDay() + 6) % 7 : 0;
  return {
    metric,
    days: heatmapDays,
    leadingBlankDays,
    weekCount: Math.ceil((leadingBlankDays + heatmapDays.length) / 7),
    rangeStart: points[0].date,
    rangeEnd: points[points.length - 1].date,
    loggedDays: heatmapDays.filter((day) => day.logged).length,
    valuedDays: heatmapDays.filter((day) => day.level !== null).length,
  };
}

export type LineSeriesKey = 'mood' | 'energy';

/**
 * 把一条折线拆成连续段：遇到缺失/null 就断开，不跨越缺口连线。
 * 只有一个有效点的段仍会返回（界面画一个数据点，不画线）；
 * 全空或全部缺失时返回空数组。
 */
export function getLineSegments(
  points: ReadonlyArray<DailyMetricPoint>,
  key: LineSeriesKey,
): LinePoint[][] {
  const segments: LinePoint[][] = [];
  let current: LinePoint[] = [];
  points.forEach((point, index) => {
    const value = point[key];
    if (value === null || value === undefined) {
      if (current.length > 0) {
        segments.push(current);
        current = [];
      }
      return;
    }
    current.push({ index, date: point.date, value });
  });
  if (current.length > 0) segments.push(current);
  return segments;
}

const STUDY_STEPS = [15, 30, 60, 90, 120, 180, 240, 360, 480] as const;

/** 学习时长柱状图的纵轴：0 起步，三档等距刻度，使用安全整数。 */
export function getStudyAxis(maxValue: number): StudyAxis {
  const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 0;
  if (safeMax === 0) return { max: 60, ticks: [0, 30, 60] };
  let step: number | undefined = STUDY_STEPS.find((candidate) => candidate * 3 >= safeMax);
  if (step === undefined) {
    step = Math.ceil(safeMax / 3 / 15) * 15;
  }
  const max = step * 3;
  return { max, ticks: [0, step, step * 2, max] };
}

function makeComparison(
  current: number | null,
  previous: number | null,
  digits: number,
  currentSamples: number,
  previousSamples: number,
): ComparisonMetric {
  const delta =
    current === null || previous === null
      ? null
      : roundTo(current - previous, digits);
  return { current, previous, delta, currentSamples, previousSamples };
}

/**
 * 近 7 天（含今天）对比前 7 天：
 * - 总学习时长：只加有 studyMinutes 的有效样本，0 分钟是有效值；
 * - 平均睡眠/平均心情：只除以各自有有效值的天数，并四舍五入到 1 位小数；
 * - 记录天数：窗口内有任意记录的天数，0 是有效的计数结果；
 * - 前三项任一边无有效样本时，对应值为 null，差值也是 null（界面显示“—”）。
 */
export function getPeriodComparison(
  logs: Record<ISODate, DayLog>,
  today: Date,
): PeriodComparison {
  const points = getDailySeries(logs, today, COMPARE_WINDOW_DAYS * 2);
  const previousPoints = points.slice(0, COMPARE_WINDOW_DAYS);
  const currentPoints = points.slice(COMPARE_WINDOW_DAYS);

  const previousStudies = collectValid(previousPoints.map((p) => p.studyMinutes));
  const currentStudies = collectValid(currentPoints.map((p) => p.studyMinutes));
  const previousSleeps = collectValid(previousPoints.map((p) => p.sleepHours));
  const currentSleeps = collectValid(currentPoints.map((p) => p.sleepHours));
  const previousMoods = collectValid(previousPoints.map((p) => p.mood));
  const currentMoods = collectValid(currentPoints.map((p) => p.mood));

  const previousLogged = previousPoints.filter((p) => p.logged).length;
  const currentLogged = currentPoints.filter((p) => p.logged).length;

  return {
    currentStart: currentPoints[0].date,
    currentEnd: currentPoints[currentPoints.length - 1].date,
    previousStart: previousPoints[0].date,
    previousEnd: previousPoints[previousPoints.length - 1].date,
    studyTotal: makeComparison(
      sumOrNull(currentStudies),
      sumOrNull(previousStudies),
      0,
      currentStudies.length,
      previousStudies.length,
    ),
    sleepAverage: makeComparison(
      roundOne(averageOrNull(currentSleeps)),
      roundOne(averageOrNull(previousSleeps)),
      1,
      currentSleeps.length,
      previousSleeps.length,
    ),
    moodAverage: makeComparison(
      roundOne(averageOrNull(currentMoods)),
      roundOne(averageOrNull(previousMoods)),
      1,
      currentMoods.length,
      previousMoods.length,
    ),
    loggedDays: makeComparison(
      currentLogged,
      previousLogged,
      0,
      currentLogged,
      previousLogged,
    ),
  };
}
