import { getSvgPath } from "figma-squircle";
import { type CSSProperties, useEffect, useRef, useState } from "react";

const NO_SHAPE: { path: string | null; style: CSSProperties } = { path: null, style: {} };

/**
 * Clips an element to a squircle. The radius is the element's own resolved border radius, so a
 * `rounded-*` token class is the only place a corner size is declared.
 */
export function useSquircle<T extends HTMLElement = HTMLElement>(cornerSmoothing = 1) {
  const ref = useRef<T | null>(null);
  const [shape, setShape] = useState(NO_SHAPE);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const { offsetWidth: width, offsetHeight: height } = element;
      if (width <= 0 || height <= 0) return;
      const cornerRadius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
      const path = getSvgPath({ width, height, cornerRadius, cornerSmoothing });
      setShape({ path, style: { clipPath: `path('${path}')`, WebkitClipPath: `path('${path}')` } });
    };

    update();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    }
  }, [cornerSmoothing]);

  // `path` is the measured outline in the element's own pixels, for drawing an edge a clip would cut.
  return { ref, style: shape.style, path: shape.path };
}
