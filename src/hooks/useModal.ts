import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface UseModalOptions {
  /** 可选的初始焦点选择器；不传时沿用“第一个可聚焦控件”。 */
  initialFocusSelector?: string;
}

/**
 * 模态框的公共行为：锁滚动、焦点移入、Tab 循环、Esc 关闭、关闭后归还焦点。
 * 抽屉、设置对话框与面板的日期编辑共用这一套，避免三处各写一遍还漏掉边界。
 */
export function useModal<T extends HTMLElement>(
  onClose: () => void,
  options?: UseModalOptions,
) {
  const containerRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const initialFocusSelectorRef = useRef(options?.initialFocusSelector);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const activeElement = document.activeElement;
    // 数据面板的热力格是原生 SVG <rect>：它属于 SVGElement 而不是 HTMLElement，
    // 关闭编辑后同样要把焦点还给触发它的那一格。
    const previouslyFocused =
      activeElement instanceof HTMLElement || activeElement instanceof SVGElement
        ? activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const getFocusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) =>
          element.getAttribute('aria-hidden') !== 'true' &&
          element.getClientRects().length > 0,
      );

    const preferred = initialFocusSelectorRef.current
      ? container.querySelector<HTMLElement>(initialFocusSelectorRef.current)
      : null;
    const firstFocusable = getFocusable()[0] ?? container;
    const initialFocus =
      preferred && preferred.getClientRects().length > 0 ? preferred : firstFocusable;
    initialFocus.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const outside = !container.contains(active);

      if (event.shiftKey && (active === first || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  return containerRef;
}
