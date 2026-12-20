import {
  HABIT_NAME_MAX_LENGTH,
  MAX_LIFE_EXPECTANCY,
  MIN_LIFE_EXPECTANCY,
  NOTE_MAX_LENGTH,
} from '../constants';
import {
  daysBetween,
  formatLocalDate,
  getCompletedAge,
  parseLocalDate,
} from './date';
import type { HabitDef, Settings } from './types';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export interface HabitDraft {
  id: string;
  name: string;
}

/** 表单里数字先保持字符串，提交时再转换，避免输入到一半就被 Number 吃掉。 */
export interface SettingsInput {
  birthDate: string;
  lifeExpectancyYears: string;
  habits: HabitDraft[];
  showFuture: boolean;
  onboarded: boolean;
}

export interface SettingsErrors {
  birthDate?: string;
  lifeExpectancyYears?: string;
  habits?: string;
}

export interface SettingsInputResult {
  errors: SettingsErrors;
  settings: Settings | null;
}

const ok = (): ValidationResult => ({ ok: true, errors: [] });

const fail = (...errors: string[]): ValidationResult => ({
  ok: false,
  errors,
});

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRecordOfBooleans(value: unknown): value is Record<string, boolean> {
  if (!isPlainObject(value)) return false;
  return Object.entries(value).every(
    ([key, flag]) => key.trim().length > 0 && typeof flag === 'boolean',
  );
}

/** 接受带时区的标准 ISO 时间戳，例如 new Date().toISOString() 的产物。 */
export function isValidTimestamp(value: string): boolean {
  const pattern =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
  if (!pattern.test(value)) return false;
  if (!parseLocalDate(value.slice(0, 10))) return false;
  return !Number.isNaN(Date.parse(value));
}

/**
 * 校验引导页/设置表单的原始输入并构造 Settings。
 * 错误按字段返回，界面可以直接显示在对应输入框旁边。
 */
export function validateSettingsInput(
  input: SettingsInput,
  today: Date,
): SettingsInputResult {
  const errors: SettingsErrors = {};

  const birthRaw = input.birthDate.trim();
  const birthDate = parseLocalDate(birthRaw);
  if (!birthRaw) {
    errors.birthDate = '请选择出生日期。';
  } else if (!birthDate) {
    errors.birthDate = '请输入真实存在的日期，例如 2007-09-01。';
  } else if (daysBetween(birthDate, today) < 0) {
    errors.birthDate = '出生日期不能晚于今天。';
  }

  const yearsRaw = input.lifeExpectancyYears.trim();
  let lifeExpectancyYears: number | null = null;
  if (!/^\d+$/.test(yearsRaw)) {
    errors.lifeExpectancyYears = `预期寿命请输入 ${MIN_LIFE_EXPECTANCY} 到 ${MAX_LIFE_EXPECTANCY} 之间的整数。`;
  } else {
    const years = Number(yearsRaw);
    if (years < MIN_LIFE_EXPECTANCY || years > MAX_LIFE_EXPECTANCY) {
      errors.lifeExpectancyYears = `预期寿命请输入 ${MIN_LIFE_EXPECTANCY} 到 ${MAX_LIFE_EXPECTANCY} 之间的整数。`;
    } else {
      lifeExpectancyYears = years;
    }
  }

  if (lifeExpectancyYears !== null && birthDate && !errors.birthDate) {
    const age = getCompletedAge(birthDate, today);
    if (lifeExpectancyYears <= age) {
      errors.lifeExpectancyYears = `预期寿命需要大于你已活满的年龄（${age} 岁）。`;
    }
  }

  const normalized = input.habits.map((habit) => ({
    id: habit.id.trim(),
    name: habit.name.trim(),
  }));
  const kept = normalized.filter((habit) => habit.name.length > 0);
  if (input.habits.length < 1 || input.habits.length > 3) {
    errors.habits = '请保留 1 到 3 个习惯。';
  } else if (kept.length === 0) {
    errors.habits = '至少保留一个习惯，留空的项目会被忽略。';
  } else if (kept.some((habit) => habit.name.length > HABIT_NAME_MAX_LENGTH)) {
    errors.habits = `每个习惯名称最多 ${HABIT_NAME_MAX_LENGTH} 个字符。`;
  } else if (kept.some((habit) => habit.id.length === 0)) {
    errors.habits = '习惯标识缺失，请刷新页面后重试。';
  } else if (new Set(kept.map((habit) => habit.id)).size !== kept.length) {
    errors.habits = '习惯标识重复，请刷新页面后重试。';
  }

  if (Object.keys(errors).length > 0 || !birthDate || lifeExpectancyYears === null) {
    return { errors, settings: null };
  }

  const habits: HabitDef[] = kept.map((habit) => ({
    id: habit.id,
    name: habit.name,
  }));

  return {
    errors,
    settings: {
      birthDate: formatLocalDate(birthDate),
      lifeExpectancyYears,
      habits,
      showFuture: input.showFuture,
      onboarded: input.onboarded,
    },
  };
}

/** 严格校验一个设置对象；用于本地存储读取与未来的 JSON 导入。 */
export function validateSettings(value: unknown, today: Date): ValidationResult {
  if (!isPlainObject(value)) {
    return fail('设置数据格式不正确。');
  }

  const errors: string[] = [];

  const birthDate =
    typeof value.birthDate === 'string' ? parseLocalDate(value.birthDate) : null;
  if (!birthDate) {
    errors.push('出生日期不是真实存在的日期（YYYY-MM-DD）。');
  } else if (daysBetween(birthDate, today) < 0) {
    errors.push('出生日期不能晚于今天。');
  }

  const years = value.lifeExpectancyYears;
  if (
    typeof years !== 'number' ||
    !Number.isInteger(years) ||
    years < MIN_LIFE_EXPECTANCY ||
    years > MAX_LIFE_EXPECTANCY
  ) {
    errors.push(
      `预期寿命必须是 ${MIN_LIFE_EXPECTANCY}–${MAX_LIFE_EXPECTANCY} 之间的整数。`,
    );
  } else if (birthDate && !errors.includes('出生日期不能晚于今天。')) {
    const age = getCompletedAge(birthDate, today);
    if (years <= age) {
      errors.push('预期寿命必须大于当前已活满的年龄。');
    }
  }

  const habits = value.habits;
  if (!Array.isArray(habits) || habits.length < 1 || habits.length > 3) {
    errors.push('习惯数量必须是 1–3 个。');
  } else {
    const ids = new Set<string>();
    habits.forEach((habit, index) => {
      if (!isPlainObject(habit)) {
        errors.push(`第 ${index + 1} 个习惯格式不正确。`);
        return;
      }
      if (
        typeof habit.id !== 'string' ||
        habit.id.length === 0 ||
        habit.id.length > 64 ||
        habit.id !== habit.id.trim()
      ) {
        errors.push(`第 ${index + 1} 个习惯的 id 不合法。`);
      } else if (ids.has(habit.id)) {
        errors.push(`习惯 id 重复：${habit.id}。`);
      } else {
        ids.add(habit.id);
      }
      if (
        typeof habit.name !== 'string' ||
        habit.name.length < 1 ||
        habit.name.length > HABIT_NAME_MAX_LENGTH ||
        habit.name !== habit.name.trim()
      ) {
        errors.push(
          `习惯名称需为 1–${HABIT_NAME_MAX_LENGTH} 个字符，且首尾不能有空格。`,
        );
      }
    });
  }

  if (typeof value.showFuture !== 'boolean') {
    errors.push('showFuture 必须是布尔值。');
  }
  if (typeof value.onboarded !== 'boolean') {
    errors.push('onboarded 必须是布尔值。');
  }

  return errors.length > 0 ? fail(...errors) : ok();
}

export interface DayLogValidationContext {
  /** 如果是 logs 里的一项，传入对象键，要求与 log.date 一致。 */
  dateKey?: string;
  today?: Date;
}

/** 严格校验一条 DayLog 的字段类型与范围（M2 保存与 M4 导入共用）。 */
export function validateDayLog(
  value: unknown,
  context: DayLogValidationContext = {},
): ValidationResult {
  if (!isPlainObject(value)) {
    return fail('单日记录格式不正确。');
  }

  const errors: string[] = [];
  const date = typeof value.date === 'string' ? parseLocalDate(value.date) : null;
  if (!date) {
    errors.push('日期不是真实存在的日期（YYYY-MM-DD）。');
  } else {
    if (context.dateKey !== undefined && value.date !== context.dateKey) {
      errors.push('记录日期与索引日期不一致。');
    }
    if (context.today && daysBetween(context.today, date) > 0) {
      errors.push('记录日期不能晚于今天。');
    }
  }

  if (value.mood !== undefined) {
    if (
      typeof value.mood !== 'number' ||
      !Number.isInteger(value.mood) ||
      value.mood < 1 ||
      value.mood > 5
    ) {
      errors.push('心情必须是 1–5 的整数。');
    }
  }

  if (value.energy !== undefined) {
    if (
      typeof value.energy !== 'number' ||
      !Number.isInteger(value.energy) ||
      value.energy < 1 ||
      value.energy > 5
    ) {
      errors.push('精力必须是 1–5 的整数。');
    }
  }

  if (value.sleepHours !== undefined) {
    const hours = value.sleepHours;
    if (
      typeof hours !== 'number' ||
      !Number.isFinite(hours) ||
      hours < 0 ||
      hours > 24 ||
      Math.abs(hours * 2 - Math.round(hours * 2)) > 1e-9
    ) {
      errors.push('睡眠时长需为 0–24 之间、步长 0.5 的数字。');
    }
  }

  if (value.studyMinutes !== undefined) {
    const minutes = value.studyMinutes;
    if (
      typeof minutes !== 'number' ||
      !Number.isInteger(minutes) ||
      minutes < 0 ||
      minutes > 1440
    ) {
      errors.push('学习时长必须是 0–1440 的整数分钟。');
    }
  }

  if (value.habits !== undefined && !isRecordOfBooleans(value.habits)) {
    errors.push('习惯打卡必须是以习惯 id 为键的布尔值对象。');
  }

  if (value.note !== undefined) {
    if (typeof value.note !== 'string' || value.note.length > NOTE_MAX_LENGTH) {
      errors.push(`备注必须是不超过 ${NOTE_MAX_LENGTH} 字的文本。`);
    }
  }

  if (typeof value.updatedAt !== 'string' || !isValidTimestamp(value.updatedAt)) {
    errors.push('updatedAt 必须是有效的 ISO 时间戳。');
  }

  return errors.length > 0 ? fail(...errors) : ok();
}

/** 严格校验整份 AppDataV1；任何一条错误都会使导入/读取失败。 */
export function validateAppData(value: unknown, today: Date): ValidationResult {
  if (!isPlainObject(value)) {
    return fail('数据格式不正确。');
  }

  const errors: string[] = [];
  if (value.schemaVersion !== 1) {
    errors.push('schemaVersion 必须为 1。');
  }

  const settingsResult = validateSettings(value.settings, today);
  errors.push(...settingsResult.errors);

  if (!isPlainObject(value.logs)) {
    errors.push('logs 必须是以日期为键的对象。');
  } else {
    for (const [dateKey, log] of Object.entries(value.logs)) {
      if (!parseLocalDate(dateKey)) {
        errors.push(`记录索引 ${dateKey} 不是真实存在的日期。`);
        continue;
      }
      const logResult = validateDayLog(log, { dateKey, today });
      if (!logResult.ok) {
        errors.push(...logResult.errors.map((error) => `记录 ${dateKey}：${error}`));
      }
    }
  }

  return errors.length > 0 ? fail(...errors) : ok();
}
