import { STORAGE_KEY } from '../constants';
import type { AppDataV1 } from './types';
import { validateAppData } from './validation';

/** 只依赖 getItem / setItem，单测可以轻松换成内存实现。 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface StorageOptions {
  today?: Date;
  storage?: StorageLike;
}

export type LoadResult =
  | { status: 'empty' }
  | { status: 'ok'; data: AppDataV1 }
  | { status: 'invalid'; errors: string[] };

export type SaveResult = { ok: true } | { ok: false; error: string };

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // 某些隐私设置会禁止访问 localStorage，由调用方收到友好的错误结果。
  }
  return null;
}

/**
 * 读取并严格校验。区分“从未初始化”与“数据损坏”：
 * 只看 key 是否存在，不能把损坏的数据当成首次使用而悄悄覆盖。
 */
export function loadAppData(options: StorageOptions = {}): LoadResult {
  const today = options.today ?? new Date();
  const storage = resolveStorage(options.storage);
  if (!storage) {
    return {
      status: 'invalid',
      errors: ['无法访问浏览器本地存储，请确认没有禁用站点数据。'],
    };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      status: 'invalid',
      errors: ['读取本机数据失败，请检查浏览器的站点存储权限。'],
    };
  }
  if (raw === null) return { status: 'empty' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      status: 'invalid',
      errors: ['本机保存的数据已损坏（不是有效的 JSON），无法读取。'],
    };
  }

  const validation = validateAppData(parsed, today);
  if (!validation.ok) {
    return { status: 'invalid', errors: validation.errors };
  }
  return { status: 'ok', data: parsed as AppDataV1 };
}

/**
 * 校验通过后一次 setItem 写入完整 JSON；失败时不抛异常，返回中文原因。
 * 调用方只有在 ok 时才更新 React 状态，避免“界面成功、存储失败”。
 */
export function saveAppData(
  data: AppDataV1,
  options: StorageOptions = {},
): SaveResult {
  const today = options.today ?? new Date();
  const validation = validateAppData(data, today);
  if (!validation.ok) {
    return { ok: false, error: `数据校验未通过：${validation.errors[0]}` };
  }

  const storage = resolveStorage(options.storage);
  if (!storage) {
    return {
      ok: false,
      error: '无法访问浏览器本地存储，请确认没有禁用站点数据。',
    };
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    return {
      ok: false,
      error: '保存到本机失败：浏览器本地存储不可用或空间不足。',
    };
  }
  return { ok: true };
}
