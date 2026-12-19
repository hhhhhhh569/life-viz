import { useEffect } from 'react';

export interface ToastData {
  id: number;
  message: string;
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

/** 轻量提示：3.2 秒后自动淡出，不用弹窗打断操作。 */
export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;
  return (
    <div key={toast.id} className="toast" role="status" aria-live="polite">
      <span className="toast__dot" aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  );
}
