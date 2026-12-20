import type { DailyMetricPoint } from '../lib/insights';
import { MoodEnergyTrendCard } from './MoodEnergyTrendCard';
import { StudyTrendCard } from './StudyTrendCard';

interface TrendChartsProps {
  points: DailyMetricPoint[];
}

/** 近 30 天趋势：同一份派生日序列分别供给柱状图与双系列折线图。 */
export function TrendCharts({ points }: TrendChartsProps) {
  return (
    <div className="trend-grid">
      <StudyTrendCard points={points} />
      <MoodEnergyTrendCard points={points} />
    </div>
  );
}
