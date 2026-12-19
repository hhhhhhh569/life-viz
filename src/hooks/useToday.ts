import { useEffect, useState } from 'react';
import { formatLocalDate } from '../lib/date';

/** 取今天本地零点；不用 toISOString，避免跨时区或跨日时跑偏。 */
function localToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * 应用里的“今天”。每分钟、窗口重新可见或获得焦点时检查一次；
 * 只有日期真的变了才更新 state，避免无意义的整页重渲染。
 */
export function useToday(): Date {
  const [today, setToday] = useState<Date>(localToday);

  useEffect(() => {
    const refresh = () => {
      const next = localToday();
      setToday((previous) =>
        formatLocalDate(previous) === formatLocalDate(next) ? previous : next,
      );
    };

    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
