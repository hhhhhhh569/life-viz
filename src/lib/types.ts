/** 本地日历日："YYYY-MM-DD"，不是 UTC 时间戳。 */
export type ISODate = string;

/** 1 很低落 · 2 有点低 · 3 一般 · 4 不错 · 5 很好 */
export type MoodScore = 1 | 2 | 3 | 4 | 5;

/** 1 耗尽 · 2 有点累 · 3 一般 · 4 还不错 · 5 充沛 */
export type EnergyScore = 1 | 2 | 3 | 4 | 5;

export interface HabitDef {
  id: string;
  name: string;
}

export interface DayLog {
  date: ISODate;
  mood?: MoodScore;
  energy?: EnergyScore;
  sleepHours?: number;
  studyMinutes?: number;
  habits?: Record<string, boolean>;
  note?: string;
  updatedAt: string;
}

export interface Settings {
  birthDate: ISODate;
  lifeExpectancyYears: number;
  habits: HabitDef[];
  showFuture: boolean;
  onboarded: boolean;
}

export interface AppDataV1 {
  schemaVersion: 1;
  settings: Settings;
  logs: Record<ISODate, DayLog>;
}

/** M4 导出 JSON 的外层结构，提前放好类型，导入/导出实现时直接复用。 */
export interface ExportEnvelopeV1 {
  app: 'life-viz';
  schemaVersion: 1;
  exportedAt: string;
  data: AppDataV1;
}
