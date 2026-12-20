import { NOTE_MAX_LENGTH } from '../constants';
import {
  daysBetween,
  parseLocalDate,
  startOfWeek,
} from './date';
import type {
  AppDataV1,
  DayLog,
  EnergyScore,
  HabitDef,
  ISODate,
  MoodScore,
} from './types';
import { validateDayLog } from './validation';

/**
 * 每日记录的全部纯逻辑：草稿 ⇄ DayLog、字段校验、新增/修改/清空删除。
 * 表单里数字先保持字符串，提交时再转换，避免输入到一半就被 Number 吃掉。
 */
export interface DayLogDraft {
  mood: MoodScore | null;
  energy: EnergyScore | null;
  sleepHours: string;
  studyMinutes: string;
  /** 当前设置里的每个习惯 id 都在这里有一个布尔值；只有 true 表示勾选。 */
  habits: Record<string, boolean>;
  note: string;
}

export interface DayLogDraftErrors {
  mood?: string;
  energy?: string;
  sleepHours?: string;
  studyMinutes?: string;
  habits?: string;
  note?: string;
  /** 与具体字段无关的错误：至少记一项、未来日期、存储失败等。 */
  form?: string;
}

export interface DayLogValues {
  mood?: MoodScore;
  energy?: EnergyScore;
  sleepHours?: number;
  studyMinutes?: number;
  habits?: Record<string, boolean>;
  note?: string;
}

export interface DayLogDraftParseResult {
  errors: DayLogDraftErrors;
  /** 有字段错误时为 null；否则是已规范化、不含 undefined 的空字段值。 */
  values: DayLogValues | null;
  /** 所有栏目都空着（空字符串/纯空白笔记不算填写）。 */
  isEmpty: boolean;
}

const SLEEP_ERROR = '睡眠时长请输入 0–24 之间、步长 0.5 的数字。';
const STUDY_ERROR = '学习时长请输入 0–1440 之间的整数分钟。';

function isScore(value: unknown): value is 1 | 2 | 3 | 4 | 5 {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

function isRecordOfBooleans(value: unknown): value is Record<string, boolean> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.entries(value).every(
    ([key, flag]) => key.trim().length > 0 && typeof flag === 'boolean',
  );
}

/** 只接受普通十进制写法：拒绝 "1e2"、"Infinity"、"7.5.1" 这类输入。 */
const DECIMAL_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)$/;
const INTEGER_PATTERN = /^\d+$/;

export function createEmptyDayLogDraft(
  habits: ReadonlyArray<HabitDef>,
): DayLogDraft {
  const habitState: Record<string, boolean> = {};
  for (const habit of habits) {
    habitState[habit.id] = false;
  }
  return {
    mood: null,
    energy: null,
    sleepHours: '',
    studyMinutes: '',
    habits: habitState,
    note: '',
  };
}

/** 把已保存的日志回填成表单草稿；只回填当前设置里的习惯，历史遗留 id 不显示。 */
export function dayLogToDraft(
  log: DayLog | undefined,
  habits: ReadonlyArray<HabitDef>,
): DayLogDraft {
  if (!log) return createEmptyDayLogDraft(habits);
  return {
    mood: log.mood ?? null,
    energy: log.energy ?? null,
    sleepHours: log.sleepHours === undefined ? '' : String(log.sleepHours),
    studyMinutes: log.studyMinutes === undefined ? '' : String(log.studyMinutes),
    habits: Object.fromEntries(
      habits.map((habit) => [habit.id, log.habits?.[habit.id] === true]),
    ),
    note: log.note ?? '',
  };
}

/** 表单可以根据它给出“全部留空时会删除这一天”的温和提示。 */
export function isDayLogDraftEmpty(draft: DayLogDraft): boolean {
  const hasHabit = Object.values(draft.habits ?? {}).some((flag) => flag === true);
  return (
    draft.mood == null &&
    draft.energy == null &&
    draft.sleepHours.trim() === '' &&
    draft.studyMinutes.trim() === '' &&
    !hasHabit &&
    draft.note.trim() === ''
  );
}

/**
 * 校验草稿里的每个字段并转成 DayLog 的字段值（不含 date / updatedAt / 历史习惯合并）。
 * 各字段都选填；空字段不会以 undefined 或空对象的形式出现在结果里。
 */
export function parseDayLogDraft(draft: DayLogDraft): DayLogDraftParseResult {
  const errors: DayLogDraftErrors = {};

  const mood = draft.mood;
  if (mood !== null && mood !== undefined && !isScore(mood)) {
    errors.mood = '心情请选择 1–5 档之一。';
  }

  const energy = draft.energy;
  if (energy !== null && energy !== undefined && !isScore(energy)) {
    errors.energy = '精力请选择 1–5 档之一。';
  }

  const sleepRaw = draft.sleepHours.trim();
  let sleepHours: number | undefined;
  if (sleepRaw !== '') {
    const numeric = Number(sleepRaw);
    const isHalfStep = Math.abs(numeric * 2 - Math.round(numeric * 2)) < 1e-9;
    if (
      !DECIMAL_PATTERN.test(sleepRaw) ||
      !Number.isFinite(numeric) ||
      numeric < 0 ||
      numeric > 24 ||
      !isHalfStep
    ) {
      errors.sleepHours = SLEEP_ERROR;
    } else {
      sleepHours = numeric;
    }
  }

  const studyRaw = draft.studyMinutes.trim();
  let studyMinutes: number | undefined;
  if (studyRaw !== '') {
    const numeric = Number(studyRaw);
    if (!INTEGER_PATTERN.test(studyRaw) || numeric < 0 || numeric > 1440) {
      errors.studyMinutes = STUDY_ERROR;
    } else {
      studyMinutes = numeric;
    }
  }

  const checkedHabits: Record<string, boolean> = {};
  let hasCheckedHabit = false;
  if (draft.habits !== undefined && !isRecordOfBooleans(draft.habits)) {
    errors.habits = '习惯打卡数据不正确，请刷新页面后重试。';
  } else {
    for (const [habitId, checked] of Object.entries(draft.habits ?? {})) {
      if (checked === true) {
        checkedHabits[habitId] = true;
        hasCheckedHabit = true;
      }
    }
  }

  const rawNote = draft.note ?? '';
  let note: string | undefined;
  if (rawNote.length > NOTE_MAX_LENGTH) {
    errors.note = `一句话笔记最多 ${NOTE_MAX_LENGTH} 字，现在是 ${rawNote.length} 字。`;
  } else {
    const trimmed = rawNote.trim();
    if (trimmed !== '') note = trimmed;
  }

  const isEmpty =
    (mood === null || mood === undefined) &&
    (energy === null || energy === undefined) &&
    sleepRaw === '' &&
    studyRaw === '' &&
    !hasCheckedHabit &&
    rawNote.trim() === '';

  if (Object.keys(errors).length > 0) {
    return { errors, values: null, isEmpty };
  }

  const values: DayLogValues = {};
  if (isScore(mood)) values.mood = mood;
  if (isScore(energy)) values.energy = energy;
  if (sleepHours !== undefined) values.sleepHours = sleepHours;
  if (studyMinutes !== undefined) values.studyMinutes = studyMinutes;
  if (Object.keys(checkedHabits).length > 0) values.habits = checkedHabits;
  if (note !== undefined) values.note = note;

  return { errors: {}, values, isEmpty };
}

export interface SaveDayLogOptions {
  /** 注入“今天”，未来日期判断与持久化校验共用。 */
  today?: Date;
  /** 注入时间戳，便于单测断言 updatedAt。 */
  now?: Date;
}

export type DayLogSaveAction = 'created' | 'updated' | 'deleted';

export type DayLogSaveResult =
  | {
      ok: true;
      action: DayLogSaveAction;
      data: AppDataV1;
      /** 删除时没有 log；新增/修改时是最终写入对象。 */
      log?: DayLog;
    }
  | {
      ok: false;
      errors: DayLogDraftErrors;
      error: string;
    };

/** 表单交给上层提交后的结果：校验错误可能按字段返回，存储失败则落在 form。 */
export type DayLogSubmitResult =
  | { ok: true; action: DayLogSaveAction }
  | { ok: false; errors: DayLogDraftErrors; error: string };

function reject(
  errors: DayLogDraftErrors,
  fallback = '记录没有保存，请检查后再试。',
): DayLogSaveResult {
  const firstError =
    errors.mood ??
    errors.energy ??
    errors.sleepHours ??
    errors.studyMinutes ??
    errors.habits ??
    errors.note ??
    errors.form ??
    fallback;
  return { ok: false, errors, error: firstError };
}

/**
 * 把表单草稿写入一份新的 AppDataV1（不修改传入对象，也不直接碰 localStorage）：
 * - 没有任何已存在记录且草稿为空 → 拦住并提示至少填一项；
 * - 已有记录且草稿为空 → 删除该日 log，不留空对象；
 * - 其他情况 → 以新对象替换该日 log，清掉的字段直接不出现（不是 undefined）。
 * 历史遗留、已不在当前设置里的习惯 id 若原来为 true，会在编辑其他字段时保留；
 * 当前设置里的习惯则严格按这次表单的勾选结果写入。
 */
export function saveDayLog(
  data: AppDataV1,
  date: ISODate,
  draft: DayLogDraft,
  options: SaveDayLogOptions = {},
): DayLogSaveResult {
  const today = options.today ?? new Date();
  const now = options.now ?? new Date();

  const parsedDate = parseLocalDate(date);
  if (!parsedDate) {
    return reject({ form: '日期无效，无法保存记录。' });
  }
  if (daysBetween(today, parsedDate) > 0) {
    return reject({ form: '未来的日子还不能记录，等它到来再写吧。' });
  }
  const birthDate = parseLocalDate(data.settings.birthDate);
  if (birthDate && daysBetween(birthDate, parsedDate) < 0) {
    return reject({ form: '出生前的日子还不能记录。' });
  }

  const parsed = parseDayLogDraft(draft);
  if (Object.keys(parsed.errors).length > 0 || parsed.values === null) {
    return reject(parsed.errors);
  }

  const existing = data.logs[date];

  if (parsed.isEmpty) {
    if (!existing) {
      return reject({ form: '至少记下一项，再保存。' });
    }
    const nextLogs = { ...data.logs };
    delete nextLogs[date];
    return {
      ok: true,
      action: 'deleted',
      data: { ...data, logs: nextLogs },
    };
  }

  const values = parsed.values;
  const currentHabitIds = new Set(data.settings.habits.map((habit) => habit.id));
  const habits: Record<string, boolean> = {};
  for (const [habitId, checked] of Object.entries(existing?.habits ?? {})) {
    if (!currentHabitIds.has(habitId) && checked === true) {
      habits[habitId] = true;
    }
  }
  for (const [habitId, checked] of Object.entries(values.habits ?? {})) {
    if (currentHabitIds.has(habitId) && checked === true) {
      habits[habitId] = true;
    }
  }

  const log = { date } as DayLog;
  if (values.mood !== undefined) log.mood = values.mood;
  if (values.energy !== undefined) log.energy = values.energy;
  if (values.sleepHours !== undefined) log.sleepHours = values.sleepHours;
  if (values.studyMinutes !== undefined) log.studyMinutes = values.studyMinutes;
  if (Object.keys(habits).length > 0) log.habits = habits;
  if (values.note !== undefined) log.note = values.note;
  log.updatedAt = now.toISOString();

  // 最后的严格守卫：即使未来改动表单，也绝不把不合法或未来日期的记录写进数据。
  const check = validateDayLog(log, { dateKey: date, today });
  if (!check.ok) {
    return reject({ form: `记录校验未通过：${check.errors[0] ?? '未知错误'}` });
  }

  return {
    ok: true,
    action: existing ? 'updated' : 'created',
    data: { ...data, logs: { ...data.logs, [date]: log } },
    log,
  };
}

/** 把笔记压成抽屉里的一行摘要，按 Unicode 字符截断，不把表情切成两半。 */
export function summarizeNote(note: string, maxLength = 42): string {
  const compact = note.replace(/\s+/g, ' ').trim();
  const characters = Array.from(compact);
  if (characters.length <= maxLength) return characters.join('');
  return `${characters.slice(0, maxLength).join('')}…`;
}

/**
 * 周历用：把有记录的日期映射成周索引，供格子显示“这一周有记录”的小标记。
 * 超出当前周历格数或无法解析的键会被忽略（读取时已严格校验，这里只是兜底）。
 */
export function getLoggedWeekIndexes(
  logs: Record<ISODate, DayLog>,
  weekZeroStart: Date,
  totalWeeks: number,
): Set<number> {
  const indexes = new Set<number>();
  for (const dateKey of Object.keys(logs)) {
    const date = parseLocalDate(dateKey);
    if (!date) continue;
    const index = Math.round(
      daysBetween(weekZeroStart, startOfWeek(date)) / 7,
    );
    if (index >= 0 && index < totalWeeks) indexes.add(index);
  }
  return indexes;
}
