import { ENERGY_OPTIONS, MOOD_OPTIONS } from '../constants';
import { formatNumber } from '../lib/format';
import type { EditBlockReason, HeatmapMetric } from '../lib/insights';

export const HEATMAP_METRIC_IDS: ReadonlyArray<HeatmapMetric> = [
  'mood',
  'study',
  'energy',
];

interface HeatmapMeta {
  label: string;
  /** 六项：未记录 + 由低到高的五个色档。 */
  legend: string[];
  emptyText: string;
}

export const HEATMAP_META: Record<HeatmapMetric, HeatmapMeta> = {
  mood: {
    label: '心情',
    legend: ['未记录', ...MOOD_OPTIONS.map((option) => `${option.value} ${option.label}`)],
    emptyText: '最近一年还没有心情记录。等你在某一天选下一档心情，这里会亮起对应的颜色。',
  },
  study: {
    label: '学习时长',
    legend: ['未记录', '0 分钟', '1–30 分钟', '31–60 分钟', '61–120 分钟', '>120 分钟'],
    emptyText: '最近一年还没有学习时长的记录。等你记下第一笔，这里会亮起第一格。',
  },
  energy: {
    label: '精力',
    legend: ['未记录', ...ENERGY_OPTIONS.map((option) => `${option.value} ${option.label}`)],
    emptyText: '最近一年还没有精力记录。等你在某一天选下一档精力，这里会亮起对应的颜色。',
  },
};

/** 把当前格子的实际值说成人话：例如“学习时长 0 分钟”“心情 4（不错）”。 */
export function describeHeatmapValue(
  metric: HeatmapMetric,
  value: number | null,
): string {
  if (value === null) return '未记录';
  if (metric === 'study') return `学习时长 ${formatNumber(value)} 分钟`;
  const options = metric === 'mood' ? MOOD_OPTIONS : ENERGY_OPTIONS;
  const option = options.find((item) => item.value === value);
  const label = metric === 'mood' ? '心情' : '精力';
  return option ? `${label} ${value}（${option.label}）` : `${label} ${value}`;
}

export function describeBlockReason(reason: EditBlockReason | null): string {
  if (reason === 'before-birth') return '早于出生日期，不可编辑';
  if (reason === 'future') return '这一天还没到来，不可编辑';
  return '日期无效，不可编辑';
}
