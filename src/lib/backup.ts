import { daysBetween, parseLocalDate } from './date';
import type { AppDataV1, ExportEnvelopeV1 } from './types';
import { isValidTimestamp, validateAppData } from './validation';

/**
 * M4 导入/导出的纯数据逻辑：导出信封、导出文件名与导入前的严格校验。
 * 内容校验完全复用 validateAppData（与 localStorage 读取同一套规则），
 * 这里只额外检查信封外层与“记录不早于出生日期”这两条导入专属规则。
 */

/** 导出文件名：life-viz-backup-YYYYMMDD.json，按本地日期。 */
export function getExportFileName(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `life-viz-backup-${year}${month}${day}.json`;
}

/** 组装导出 JSON 的外层信封；data 就是当前 settings + logs，原样引用。 */
export function createExportEnvelope(
  data: AppDataV1,
  exportedAt: Date,
): ExportEnvelopeV1 {
  return {
    app: 'life-viz',
    schemaVersion: 1,
    exportedAt: exportedAt.toISOString(),
    data,
  };
}

export type ImportPrepareResult =
  | { ok: true; data: AppDataV1 }
  | { ok: false; errors: string[] };

function fail(...errors: string[]): ImportPrepareResult {
  return { ok: false, errors };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 校验导入信封：外层字段 + 复用 validateAppData 校验内容 + 出生前日期。 */
export function validateImportEnvelope(
  value: unknown,
  today: Date,
): ImportPrepareResult {
  if (!isPlainObject(value)) {
    return fail('备份文件格式不正确：外层必须是 JSON 对象。');
  }
  if (value.app !== 'life-viz') {
    return fail('这不是人生周历的备份文件（app 字段不是 "life-viz"）。');
  }
  if (value.schemaVersion !== 1) {
    return fail('备份版本不受支持（schemaVersion 必须为 1），请更新应用后再试。');
  }
  if (
    typeof value.exportedAt !== 'string' ||
    !isValidTimestamp(value.exportedAt)
  ) {
    return fail('备份的导出时间（exportedAt）不是有效的 ISO 时间戳。');
  }
  if (!isPlainObject(value.data)) {
    return fail('备份缺少数据内容（data 字段）。');
  }

  const appData = value.data as unknown as AppDataV1;
  const validation = validateAppData(appData, today);
  if (!validation.ok) {
    return fail(...validation.errors.map((error) => `数据内容校验未通过：${error}`));
  }

  // 导入专属规则：记录不得早于出生日期（读取/保存路径由 saveDayLog 保证，
  // 但外部备份文件可能携带更早的日期，这里按导入要求拦截）。
  const birthDate = parseLocalDate(appData.settings.birthDate);
  if (birthDate) {
    for (const dateKey of Object.keys(appData.logs)) {
      const date = parseLocalDate(dateKey);
      if (date && daysBetween(birthDate, date) < 0) {
        return fail(`数据内容校验未通过：记录 ${dateKey} 早于出生日期。`);
      }
    }
  }

  return { ok: true, data: appData };
}

/** 解析用户选择的备份文件文本；JSON 解析失败也返回中文错误。 */
export function parseImportText(text: string, today: Date): ImportPrepareResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail('文件不是有效的 JSON，无法导入。请确认选择的是导出的备份文件。');
  }
  return validateImportEnvelope(parsed, today);
}
