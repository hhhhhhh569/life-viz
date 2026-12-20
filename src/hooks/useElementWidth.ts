import { useLayoutEffect, useRef, useState } from 'react';

/**
 * 量出容器的实际像素宽度，供原生 SVG 用“1:1 的 viewBox”绘制。
 * 这样手机上的坐标轴文字不会跟着整张图一起缩成看不清的小字。
 */
export function useElementWidth<T extends HTMLElement>(initialWidth = 640) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initialWidth);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const nextWidth = Math.round(element.getBoundingClientRect().width);
      if (nextWidth > 0) {
        setWidth((previous) => (previous === nextWidth ? previous : nextWidth));
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}
